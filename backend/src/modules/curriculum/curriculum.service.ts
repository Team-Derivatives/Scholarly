import httpStatus from "http-status";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { upsertLessonEmbedding } from "../chat/chat.indexer.js";
import { invalidateCourseListCache } from "../course/course.cache.js";
import {
	type CourseActor,
	verifyCourseOwnership,
} from "../course/course.service.js";
import type {
	CreateLessonInput,
	CreateModuleInput,
	ReorderLessonsInput,
	ReorderModulesInput,
	UpdateLessonInput,
	UpdateModuleInput,
} from "./curriculum.validation.js";

const createModule = async (
	courseId: string,
	user: CourseActor,
	payload: CreateModuleInput,
) => {
	await verifyCourseOwnership(courseId, user);

	let orderIndex = payload.orderIndex;
	if (orderIndex === undefined) {
		const maxResult = await prisma.module.aggregate({
			where: { courseId },
			_max: { orderIndex: true },
		});
		orderIndex = (maxResult._max.orderIndex ?? 0) + 1;
	}

	return prisma.module.create({
		data: {
			courseId,
			title: payload.title,
			orderIndex,
			...(payload.description !== undefined && {
				description: payload.description,
			}),
		},
	});
};

const listCourseModules = async (courseId: string, user?: CourseActor) => {
	const course = await prisma.course.findUnique({
		where: { id: courseId },
		select: {
			id: true,
			instructorId: true,
			status: true,
		},
	});

	if (!course) {
		throw new AppError(httpStatus.NOT_FOUND, "Course not found");
	}

	const isOwnerOrAdmin =
		Boolean(user) &&
		(user?.role === "ADMIN" || course.instructorId === user?.id);

	if (isOwnerOrAdmin) {
		return prisma.module.findMany({
			where: { courseId },
			orderBy: { orderIndex: "asc" },
			include: {
				lessons: {
					orderBy: { orderIndex: "asc" },
				},
			},
		});
	}

	if (course.status !== "PUBLISHED") {
		throw new AppError(httpStatus.NOT_FOUND, "Course not found");
	}

	const publicModules = await prisma.module.findMany({
		where: { courseId },
		orderBy: { orderIndex: "asc" },
		select: {
			id: true,
			courseId: true,
			title: true,
			description: true,
			orderIndex: true,
			createdAt: true,
			lessons: {
				where: { isPublished: true },
				orderBy: { orderIndex: "asc" },
				select: {
					id: true,
					title: true,
					duration: true,
					orderIndex: true,
					isPreview: true,
					videoUrl: true,
				},
			},
		},
	});

	return publicModules.map((mod) => ({
		...mod,
		lessons: mod.lessons.map(({ videoUrl, ...rest }) =>
			rest.isPreview ? { ...rest, videoUrl } : rest,
		),
	}));
};

const updateModule = async (
	moduleId: string,
	user: CourseActor,
	payload: UpdateModuleInput,
) => {
	const existing = await prisma.module.findUnique({
		where: { id: moduleId },
		select: { id: true, courseId: true },
	});

	if (!existing) {
		throw new AppError(httpStatus.NOT_FOUND, "Module not found");
	}

	await verifyCourseOwnership(existing.courseId, user);

	return prisma.module.update({
		where: { id: moduleId },
		data: {
			...(payload.title !== undefined && { title: payload.title }),
			...(payload.description !== undefined && {
				description: payload.description,
			}),
			...(payload.orderIndex !== undefined && {
				orderIndex: payload.orderIndex,
			}),
		},
	});
};

const reorderModules = async (
	courseId: string,
	user: CourseActor,
	payload: ReorderModulesInput,
) => {
	await verifyCourseOwnership(courseId, user);

	const ids = payload.items.map((item) => item.id);
	const existingModules = await prisma.module.findMany({
		where: {
			courseId,
			id: { in: ids },
		},
		select: { id: true },
	});

	if (existingModules.length !== ids.length) {
		throw new AppError(
			httpStatus.BAD_REQUEST,
			"One or more module IDs do not belong to this course",
		);
	}

	await prisma.$transaction(
		payload.items.map((item) =>
			prisma.module.update({
				where: { id: item.id },
				data: { orderIndex: item.orderIndex },
			}),
		),
	);

	return prisma.module.findMany({
		where: { courseId },
		orderBy: { orderIndex: "asc" },
	});
};

const deleteModule = async (moduleId: string, user: CourseActor) => {
	const existing = await prisma.module.findUnique({
		where: { id: moduleId },
		select: { id: true, courseId: true },
	});

	if (!existing) {
		throw new AppError(httpStatus.NOT_FOUND, "Module not found");
	}

	await verifyCourseOwnership(existing.courseId, user);

	const deleted = await prisma.module.delete({
		where: { id: moduleId },
	});

	await invalidateCourseListCache();

	return deleted;
};

const verifyLessonReadAccess = async (lessonId: string, user: CourseActor) => {
	const lesson = await prisma.lesson.findUnique({
		where: { id: lessonId },
		include: {
			module: {
				select: {
					courseId: true,
					course: {
						select: {
							instructorId: true,
							status: true,
						},
					},
				},
			},
		},
	});

	if (!lesson) {
		throw new AppError(httpStatus.NOT_FOUND, "Lesson not found");
	}

	const isOwnerOrAdmin =
		user.role === "ADMIN" || lesson.module.course.instructorId === user.id;

	if (!isOwnerOrAdmin) {
		if (!lesson.isPublished) {
			throw new AppError(
				httpStatus.FORBIDDEN,
				"You do not have permission to access this lesson",
			);
		}

		const isFreePreview =
			lesson.isPreview && lesson.module.course.status === "PUBLISHED";

		if (!isFreePreview) {
			const enrollment = await prisma.enrollment.findFirst({
				where: {
					studentId: user.id,
					courseId: lesson.module.courseId,
					status: { in: ["ACTIVE", "COMPLETED"] },
				},
				select: { id: true },
			});

			if (!enrollment) {
				throw new AppError(
					httpStatus.FORBIDDEN,
					"You must be enrolled in this course to access this lesson",
				);
			}
		}
	}

	return lesson;
};

const createLesson = async (
	moduleId: string,
	user: CourseActor,
	payload: CreateLessonInput,
) => {
	const mod = await prisma.module.findUnique({
		where: { id: moduleId },
		select: { id: true, courseId: true },
	});

	if (!mod) {
		throw new AppError(httpStatus.NOT_FOUND, "Module not found");
	}

	await verifyCourseOwnership(mod.courseId, user);

	let orderIndex = payload.orderIndex;
	if (orderIndex === undefined) {
		const maxResult = await prisma.lesson.aggregate({
			where: { moduleId },
			_max: { orderIndex: true },
		});
		orderIndex = (maxResult._max.orderIndex ?? 0) + 1;
	}

	const created = await prisma.lesson.create({
		data: {
			moduleId,
			title: payload.title,
			orderIndex,
			...(payload.content !== undefined && { content: payload.content }),
			...(payload.videoUrl !== undefined && { videoUrl: payload.videoUrl }),
			...(payload.duration !== undefined && { duration: payload.duration }),
			...(payload.isPublished !== undefined && {
				isPublished: payload.isPublished,
			}),
			isPreview: payload.isPreview ?? false,
		},
	});

	await invalidateCourseListCache();
	void upsertLessonEmbedding(created.id).catch((err) =>
		console.warn("Lesson indexing skipped:", err instanceof Error ? err.message : err),
	);

	return created;
};

const getLessonById = async (lessonId: string, user: CourseActor) => {
	const lesson = await verifyLessonReadAccess(lessonId, user);

	const latestSummary = await prisma.lessonSummary.findFirst({
		where: { lessonId },
		orderBy: { createdAt: "desc" },
	});

	const { module: _module, ...lessonData } = lesson;

	return {
		...lessonData,
		summary: latestSummary ?? null,
	};
};

const updateLesson = async (
	lessonId: string,
	user: CourseActor,
	payload: UpdateLessonInput,
) => {
	const existing = await prisma.lesson.findUnique({
		where: { id: lessonId },
		select: {
			id: true,
			module: {
				select: { courseId: true },
			},
		},
	});

	if (!existing) {
		throw new AppError(httpStatus.NOT_FOUND, "Lesson not found");
	}

	await verifyCourseOwnership(existing.module.courseId, user);

	const updated = await prisma.lesson.update({
		where: { id: lessonId },
		data: {
			...(payload.title !== undefined && { title: payload.title }),
			...(payload.content !== undefined && { content: payload.content }),
			...(payload.videoUrl !== undefined && { videoUrl: payload.videoUrl }),
			...(payload.duration !== undefined && { duration: payload.duration }),
			...(payload.isPublished !== undefined && {
				isPublished: payload.isPublished,
			}),
			...(payload.isPreview !== undefined && {
				isPreview: payload.isPreview,
			}),
		},
	});

	await invalidateCourseListCache();
	void upsertLessonEmbedding(updated.id).catch((err) =>
		console.warn("Lesson indexing skipped:", err instanceof Error ? err.message : err),
	);

	return updated;
};

const reorderLessons = async (
	moduleId: string,
	user: CourseActor,
	payload: ReorderLessonsInput,
) => {
	const mod = await prisma.module.findUnique({
		where: { id: moduleId },
		select: { id: true, courseId: true },
	});

	if (!mod) {
		throw new AppError(httpStatus.NOT_FOUND, "Module not found");
	}

	await verifyCourseOwnership(mod.courseId, user);

	const ids = payload.items.map((item) => item.id);
	const existingLessons = await prisma.lesson.findMany({
		where: {
			moduleId,
			id: { in: ids },
		},
		select: { id: true },
	});

	if (existingLessons.length !== ids.length) {
		throw new AppError(
			httpStatus.BAD_REQUEST,
			"One or more lesson IDs do not belong to this module",
		);
	}

	await prisma.$transaction(
		payload.items.map((item) =>
			prisma.lesson.update({
				where: { id: item.id },
				data: { orderIndex: item.orderIndex },
			}),
		),
	);

	return prisma.lesson.findMany({
		where: { moduleId },
		orderBy: { orderIndex: "asc" },
	});
};

const deleteLesson = async (lessonId: string, user: CourseActor) => {
	const existing = await prisma.lesson.findUnique({
		where: { id: lessonId },
		select: {
			id: true,
			module: {
				select: { courseId: true },
			},
		},
	});

	if (!existing) {
		throw new AppError(httpStatus.NOT_FOUND, "Lesson not found");
	}

	await verifyCourseOwnership(existing.module.courseId, user);

	const deleted = await prisma.lesson.delete({
		where: { id: lessonId },
	});

	await invalidateCourseListCache();
	void upsertLessonEmbedding(deleted.id).catch((err) =>
		console.warn("Lesson indexing skipped:", err instanceof Error ? err.message : err),
	);

	return deleted;
};

const getLessonSummary = async (lessonId: string, user: CourseActor) => {
	await verifyLessonReadAccess(lessonId, user);

	const summary = await prisma.lessonSummary.findFirst({
		where: { lessonId },
		orderBy: { createdAt: "desc" },
	});

	if (!summary) {
		throw new AppError(httpStatus.NOT_FOUND, "Lesson summary not found");
	}

	return summary;
};

export const CurriculumService = {
	createModule,
	listCourseModules,
	updateModule,
	reorderModules,
	deleteModule,
	createLesson,
	getLessonById,
	updateLesson,
	reorderLessons,
	deleteLesson,
	getLessonSummary,
};
