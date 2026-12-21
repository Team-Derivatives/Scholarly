import httpStatus from "http-status";
import { Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../app/lib/prisma.js";
import { AppError } from "../../app/utils/AppError.js";
import type { CourseActor } from "../course/course.service.js";
import { getProgressForCourses } from "../enrollment/enrollment.service.js";
import type { UpdateLessonProgressInput } from "./progress.validation.js";

const toPercentage = (completed: number, total: number): number => {
	if (total <= 0) {
		return 0;
	}
	return Math.round((completed / total) * 10000) / 100;
};

const getCoursePlayer = async (courseId: string, user: CourseActor) => {
	const course = await prisma.course.findUnique({
		where: { id: courseId },
		select: {
			id: true,
			title: true,
			slug: true,
			instructorId: true,
		},
	});

	if (!course) {
		throw new AppError(httpStatus.NOT_FOUND, "Course not found");
	}

	const isOwnerOrAdmin =
		user.role === "ADMIN" || course.instructorId === user.id;

	if (!isOwnerOrAdmin) {
		const enrollment = await prisma.enrollment.findFirst({
			where: {
				studentId: user.id,
				courseId,
				status: { in: ["ACTIVE", "COMPLETED"] },
			},
			select: { id: true },
		});

		if (!enrollment) {
			throw new AppError(
				httpStatus.FORBIDDEN,
				"You must be enrolled in this course to access the course player",
			);
		}
	}

	const [modules, progressSummaryMap] = await Promise.all([
		prisma.module.findMany({
			where: { courseId },
			orderBy: { orderIndex: "asc" },
			select: {
				id: true,
				title: true,
				description: true,
				orderIndex: true,
				lessons: {
					where: { isPublished: true },
					orderBy: { orderIndex: "asc" },
					select: {
						id: true,
						title: true,
						duration: true,
						orderIndex: true,
						isPreview: true,
					},
				},
			},
		}),
		getProgressForCourses(user.id, [courseId]),
	]);

	const lessonIds = modules.flatMap((mod) => mod.lessons.map((l) => l.id));

	const progressRows =
		lessonIds.length > 0
			? await prisma.lessonProgress.findMany({
					where: {
						studentId: user.id,
						lessonId: { in: lessonIds },
					},
					select: {
						lessonId: true,
						isCompleted: true,
						progressPercentage: true,
						lastWatchedAt: true,
						completedAt: true,
					},
				})
			: [];

	const progressByLessonId = new Map(
		progressRows.map((row) => [
			row.lessonId,
			{
				isCompleted: row.isCompleted,
				progressPercentage: Number(row.progressPercentage),
				lastWatchedAt: row.lastWatchedAt,
				completedAt: row.completedAt,
			},
		]),
	);

	let latestWatchedLessonId: string | null = null;
	let latestWatchedTime = -1;
	let firstIncompleteLessonId: string | null = null;

	const enrichedModules = modules.map((mod) => ({
		...mod,
		lessons: mod.lessons.map((lesson) => {
			const progress = progressByLessonId.get(lesson.id) ?? null;

			if (progress?.lastWatchedAt) {
				const watchedTime = progress.lastWatchedAt.getTime();
				if (watchedTime > latestWatchedTime) {
					latestWatchedTime = watchedTime;
					latestWatchedLessonId = lesson.id;
				}
			}

			if (!progress?.isCompleted && firstIncompleteLessonId === null) {
				firstIncompleteLessonId = lesson.id;
			}

			return {
				...lesson,
				progress,
			};
		}),
	}));

	const summary = progressSummaryMap.get(courseId) ?? {
		totalLessons: 0,
		completedLessons: 0,
		progressPercentage: 0,
	};

	return {
		course: {
			id: course.id,
			title: course.title,
			slug: course.slug,
		},
		modules: enrichedModules,
		summary: {
			totalLessons: summary.totalLessons,
			completedLessons: summary.completedLessons,
			progressPercentage: summary.progressPercentage,
			resumeLessonId: latestWatchedLessonId ?? firstIncompleteLessonId ?? null,
		},
	};
};

const updateLessonProgress = async (
	lessonId: string,
	studentId: string,
	payload: UpdateLessonProgressInput,
) => {
	const lesson = await prisma.lesson.findUnique({
		where: { id: lessonId },
		select: {
			id: true,
			isPublished: true,
			module: {
				select: { courseId: true },
			},
		},
	});

	if (!lesson || !lesson.isPublished) {
		throw new AppError(httpStatus.NOT_FOUND, "Lesson not found");
	}

	const courseId = lesson.module.courseId;

	const enrollment = await prisma.enrollment.findFirst({
		where: {
			studentId,
			courseId,
			status: { in: ["ACTIVE", "COMPLETED"] },
		},
		select: {
			id: true,
			status: true,
		},
	});

	if (!enrollment) {
		throw new AppError(
			httpStatus.FORBIDDEN,
			"You must be enrolled in this course to update lesson progress",
		);
	}

	return prisma.$transaction(async (tx) => {
		const existing = await tx.lessonProgress.findUnique({
			where: {
				studentId_lessonId: { studentId, lessonId },
			},
		});

		const now = new Date();
		let nextCompleted: boolean;
		let nextPercentage: number;
		let nextCompletedAt: Date | null;

		if (payload.isCompleted === false) {
			nextCompleted = false;
			nextPercentage = payload.progressPercentage;
			nextCompletedAt = null;
		} else if (
			payload.isCompleted === true ||
			payload.progressPercentage === 100
		) {
			nextCompleted = true;
			nextPercentage = 100;
			nextCompletedAt = existing?.completedAt ?? now;
		} else if (existing?.isCompleted) {
			nextCompleted = true;
			nextPercentage = 100;
			nextCompletedAt = existing.completedAt ?? now;
		} else {
			nextCompleted = false;
			nextPercentage = payload.progressPercentage;
			nextCompletedAt = null;
		}

		const updatedProgress = await tx.lessonProgress.upsert({
			where: {
				studentId_lessonId: { studentId, lessonId },
			},
			create: {
				studentId,
				lessonId,
				isCompleted: nextCompleted,
				progressPercentage: new Prisma.Decimal(nextPercentage),
				lastWatchedAt: now,
				completedAt: nextCompletedAt,
			},
			update: {
				isCompleted: nextCompleted,
				progressPercentage: new Prisma.Decimal(nextPercentage),
				lastWatchedAt: now,
				completedAt: nextCompletedAt,
			},
		});

		const [totalLessons, completedLessons] = await Promise.all([
			tx.lesson.count({
				where: {
					isPublished: true,
					module: { courseId },
				},
			}),
			tx.lessonProgress.count({
				where: {
					studentId,
					isCompleted: true,
					lesson: {
						isPublished: true,
						module: { courseId },
					},
				},
			}),
		]);

		const allCompleted = totalLessons > 0 && completedLessons === totalLessons;
		let courseCompleted = enrollment.status === "COMPLETED";

		if (enrollment.status === "ACTIVE" && allCompleted) {
			await tx.enrollment.update({
				where: { id: enrollment.id },
				data: {
					status: "COMPLETED",
					completedAt: now,
				},
			});
			courseCompleted = true;
		} else if (enrollment.status === "COMPLETED" && !allCompleted) {
			await tx.enrollment.update({
				where: { id: enrollment.id },
				data: {
					status: "ACTIVE",
					completedAt: null,
				},
			});
			courseCompleted = false;
		}

		return {
			...updatedProgress,
			totalLessons,
			completedLessons,
			progressPercentage: toPercentage(completedLessons, totalLessons),
			courseCompleted,
		};
	});
};

export const ProgressService = {
	getCoursePlayer,
	updateLessonProgress,
};
