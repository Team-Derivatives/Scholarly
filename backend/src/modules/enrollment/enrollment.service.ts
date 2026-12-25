import httpStatus from "http-status";
import { Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { invalidateCourseListCache } from "../course/course.cache.js";
import {
	type CourseActor,
	verifyCourseOwnership,
} from "../course/course.service.js";
import type {
	CourseEnrollmentsQueryInput,
	MyEnrollmentsQueryInput,
	UpdateEnrollmentStatusInput,
} from "./enrollment.validation.js";

export type CourseProgressSummary = {
	completedLessons: number;
	totalLessons: number;
	progressPercentage: number;
};

const toPercentage = (completed: number, total: number): number => {
	if (total <= 0) {
		return 0;
	}
	return Math.round((completed / total) * 10000) / 100;
};

export type StudentCoursePair = {
	studentId: string;
	courseId: string;
};

const toPairKey = (studentId: string, courseId: string): string =>
	`${studentId}:${courseId}`;

export const getPaidEnrollmentKeys = async (
	pairs: StudentCoursePair[],
): Promise<Set<string>> => {
	const result = new Set<string>();
	if (pairs.length === 0) {
		return result;
	}

	const uniqueMap = new Map<string, StudentCoursePair>();
	for (const pair of pairs) {
		uniqueMap.set(toPairKey(pair.studentId, pair.courseId), pair);
	}

	const uniquePairs = [...uniqueMap.values()];
	const studentIds = uniquePairs.map((p) => p.studentId);
	const courseIds = uniquePairs.map((p) => p.courseId);

	const paidRows = await prisma.$queryRaw<{ studentId: string; courseId: string }[]>`
		SELECT DISTINCT
			o."studentId" AS "studentId",
			oi."courseId" AS "courseId"
		FROM "order_items" oi
		INNER JOIN "orders" o ON o.id = oi."orderId"
		INNER JOIN UNNEST(${studentIds}::uuid[], ${courseIds}::uuid[]) AS pairs("studentId", "courseId")
			ON o."studentId" = pairs."studentId"
			AND oi."courseId" = pairs."courseId"
		WHERE o.status = 'PAID'::order_status
	`;

	for (const row of paidRows) {
		result.add(toPairKey(row.studentId, row.courseId));
	}

	return result;
};

export const getProgressForCourses = async (
	studentId: string,
	courseIds: string[],
): Promise<Map<string, CourseProgressSummary>> => {
	const result = new Map<string, CourseProgressSummary>();

	if (courseIds.length === 0) {
		return result;
	}

	const uniqueCourseIds = [...new Set(courseIds)];

	const [totalRows, completedRows] = await Promise.all([
		prisma.$queryRaw<{ courseId: string; totalLessons: number }[]>`
			SELECT
				m."courseId" AS "courseId",
				COUNT(l.id)::int AS "totalLessons"
			FROM "modules" m
			INNER JOIN "lessons" l ON l."moduleId" = m.id
			WHERE m."courseId" = ANY(${uniqueCourseIds}::uuid[])
				AND l."isPublished" = true
			GROUP BY m."courseId"
		`,
		prisma.$queryRaw<{ courseId: string; completedLessons: number }[]>`
			SELECT
				m."courseId" AS "courseId",
				COUNT(DISTINCT lp."lessonId")::int AS "completedLessons"
			FROM "lesson_progress" lp
			INNER JOIN "lessons" l ON l.id = lp."lessonId"
			INNER JOIN "modules" m ON m.id = l."moduleId"
			WHERE lp."studentId" = ${studentId}::uuid
				AND lp."isCompleted" = true
				AND l."isPublished" = true
				AND m."courseId" = ANY(${uniqueCourseIds}::uuid[])
			GROUP BY m."courseId"
		`,
	]);

	const totalMap = new Map<string, number>();
	for (const row of totalRows) {
		totalMap.set(row.courseId, Number(row.totalLessons));
	}

	const completedMap = new Map<string, number>();
	for (const row of completedRows) {
		completedMap.set(row.courseId, Number(row.completedLessons));
	}

	for (const courseId of uniqueCourseIds) {
		const totalLessons = totalMap.get(courseId) ?? 0;
		const completedLessons = completedMap.get(courseId) ?? 0;
		result.set(courseId, {
			completedLessons,
			totalLessons,
			progressPercentage: toPercentage(completedLessons, totalLessons),
		});
	}

	return result;
};

const getProgressForCourseStudents = async (
	courseId: string,
	studentIds: string[],
): Promise<Map<string, CourseProgressSummary>> => {
	const result = new Map<string, CourseProgressSummary>();

	if (studentIds.length === 0) {
		return result;
	}

	const uniqueStudentIds = [...new Set(studentIds)];

	const [totalLessons, completedRows] = await Promise.all([
		prisma.lesson.count({
			where: {
				isPublished: true,
				module: { courseId },
			},
		}),
		prisma.$queryRaw<{ studentId: string; completedLessons: number }[]>`
			SELECT
				lp."studentId" AS "studentId",
				COUNT(DISTINCT lp."lessonId")::int AS "completedLessons"
			FROM "lesson_progress" lp
			INNER JOIN "lessons" l ON l.id = lp."lessonId"
			INNER JOIN "modules" m ON m.id = l."moduleId"
			WHERE m."courseId" = ${courseId}::uuid
				AND l."isPublished" = true
				AND lp."isCompleted" = true
				AND lp."studentId" = ANY(${uniqueStudentIds}::uuid[])
			GROUP BY lp."studentId"
		`,
	]);

	const completedMap = new Map<string, number>();
	for (const row of completedRows) {
		completedMap.set(row.studentId, Number(row.completedLessons));
	}

	for (const studentId of uniqueStudentIds) {
		const completedLessons = completedMap.get(studentId) ?? 0;
		result.set(studentId, {
			completedLessons,
			totalLessons,
			progressPercentage: toPercentage(completedLessons, totalLessons),
		});
	}

	return result;
};

const enrollFree = async (studentId: string, courseId: string) => {
	const course = await prisma.course.findUnique({
		where: { id: courseId },
		select: {
			id: true,
			price: true,
			status: true,
		},
	});

	if (!course) {
		throw new AppError(httpStatus.NOT_FOUND, "Course not found");
	}

	if (course.status !== "PUBLISHED" || Number(course.price) !== 0) {
		throw new AppError(httpStatus.BAD_REQUEST, "Course is not free");
	}

	const existing = await prisma.enrollment.findUnique({
		where: {
			studentId_courseId: { studentId, courseId },
		},
	});

	if (existing) {
		if (existing.status === "ACTIVE" || existing.status === "COMPLETED") {
			throw new AppError(
				httpStatus.CONFLICT,
				"You are already enrolled in this course",
			);
		}

		const reactivated = await prisma.enrollment.update({
			where: { id: existing.id },
			data: {
				status: "ACTIVE",
				completedAt: null,
			},
		});

		await invalidateCourseListCache();
		return reactivated;
	}

	try {
		const created = await prisma.enrollment.create({
			data: {
				studentId,
				courseId,
				status: "ACTIVE",
			},
		});

		await invalidateCourseListCache();
		return created;
	} catch (error) {
		if (
			error instanceof Prisma.PrismaClientKnownRequestError &&
			error.code === "P2002"
		) {
			throw new AppError(
				httpStatus.CONFLICT,
				"You are already enrolled in this course",
			);
		}
		throw error;
	}
};

const getMyEnrollments = async (
	studentId: string,
	query: MyEnrollmentsQueryInput,
) => {
	const enrollments = await prisma.enrollment.findMany({
		where: {
			studentId,
			...(query.status && { status: query.status }),
		},
		orderBy: { enrolledAt: "desc" },
		include: {
			course: {
				select: {
					id: true,
					title: true,
					slug: true,
					thumbnail: true,
					price: true,
					instructor: {
						select: { id: true, name: true },
					},
				},
			},
		},
	});

	const [progressMap, paidKeys] = await Promise.all([
		getProgressForCourses(
			studentId,
			enrollments.map((e) => e.courseId),
		),
		getPaidEnrollmentKeys(
			enrollments.map((e) => ({
				studentId: e.studentId,
				courseId: e.courseId,
			})),
		),
	]);

	return enrollments.map((enrollment) => ({
		...enrollment,
		isPaid: paidKeys.has(toPairKey(enrollment.studentId, enrollment.courseId)),
		progress: progressMap.get(enrollment.courseId) ?? {
			completedLessons: 0,
			totalLessons: 0,
			progressPercentage: 0,
		},
	}));
};

const getCourseEnrollments = async (
	courseId: string,
	user: CourseActor,
	query: CourseEnrollmentsQueryInput,
) => {
	await verifyCourseOwnership(courseId, user);

	const { status, search, page, limit } = query;

	const where: Prisma.EnrollmentWhereInput = {
		courseId,
		...(status && { status }),
		...(search && {
			student: {
				OR: [
					{ name: { contains: search, mode: "insensitive" } },
					{ email: { contains: search, mode: "insensitive" } },
				],
			},
		}),
	};

	const skip = (page - 1) * limit;

	const [enrollments, total] = await Promise.all([
		prisma.enrollment.findMany({
			where,
			orderBy: { enrolledAt: "desc" },
			skip,
			take: limit,
			select: {
				id: true,
				status: true,
				enrolledAt: true,
				completedAt: true,
				studentId: true,
				student: {
					select: {
						id: true,
						name: true,
						email: true,
						image: true,
					},
				},
			},
		}),
		prisma.enrollment.count({ where }),
	]);

	const [progressMap, paidKeys] = await Promise.all([
		getProgressForCourseStudents(
			courseId,
			enrollments.map((e) => e.studentId),
		),
		getPaidEnrollmentKeys(
			enrollments.map((e) => ({
				studentId: e.studentId,
				courseId,
			})),
		),
	]);

	const data = enrollments.map(({ studentId, ...rest }) => ({
		...rest,
		isPaid: paidKeys.has(toPairKey(studentId, courseId)),
		progress: progressMap.get(studentId) ?? {
			completedLessons: 0,
			totalLessons: 0,
			progressPercentage: 0,
		},
	}));

	return {
		data,
		meta: {
			page,
			limit,
			total,
			totalPages: Math.ceil(total / limit),
		},
	};
};

const updateEnrollmentStatus = async (
	enrollmentId: string,
	user: CourseActor,
	payload: UpdateEnrollmentStatusInput,
) => {
	const existing = await prisma.enrollment.findUnique({
		where: { id: enrollmentId },
		select: { id: true, courseId: true, studentId: true },
	});

	if (!existing) {
		throw new AppError(httpStatus.NOT_FOUND, "Enrollment not found");
	}

	await verifyCourseOwnership(existing.courseId, user);

	let isPaid = false;
	if (payload.status === "CANCELLED") {
		const paidKeys = await getPaidEnrollmentKeys([
			{ studentId: existing.studentId, courseId: existing.courseId },
		]);
		isPaid = paidKeys.has(toPairKey(existing.studentId, existing.courseId));

		if (isPaid && user.role !== "ADMIN") {
			throw new AppError(
				httpStatus.BAD_REQUEST,
				"Paid enrollments can only be cancelled through an admin refund",
			);
		}
	}

	const updated = await prisma.enrollment.update({
		where: { id: enrollmentId },
		data: {
			status: payload.status,
			completedAt: payload.status === "COMPLETED" ? new Date() : null,
		},
	});

	await invalidateCourseListCache();
	return {
		enrollment: updated,
		message:
			payload.status === "CANCELLED" && isPaid
				? "Enrollment status updated to CANCELLED (note: payment was not refunded)"
				: "Enrollment status updated successfully",
	};
};

const cancelEnrollment = async (enrollmentId: string, user: CourseActor) => {
	const existing = await prisma.enrollment.findUnique({
		where: { id: enrollmentId },
	});

	if (!existing) {
		throw new AppError(httpStatus.NOT_FOUND, "Enrollment not found");
	}

	if (user.role !== "ADMIN" && existing.studentId !== user.id) {
		throw new AppError(
			httpStatus.FORBIDDEN,
			"You do not have permission to cancel this enrollment",
		);
	}

	if (existing.status === "CANCELLED") {
		return {
			enrollment: existing,
			message: "Enrollment cancelled successfully",
		};
	}

	const paidKeys = await getPaidEnrollmentKeys([
		{ studentId: existing.studentId, courseId: existing.courseId },
	]);
	const isPaid = paidKeys.has(toPairKey(existing.studentId, existing.courseId));

	if (isPaid && user.role !== "ADMIN") {
		throw new AppError(
			httpStatus.BAD_REQUEST,
			"Paid enrollments can only be cancelled through an admin refund",
		);
	}

	const cancelled = await prisma.enrollment.update({
		where: { id: enrollmentId },
		data: {
			status: "CANCELLED",
		},
	});

	await invalidateCourseListCache();
	return {
		enrollment: cancelled,
		message: isPaid
			? "Enrollment cancelled successfully (note: payment was not refunded)"
			: "Enrollment cancelled successfully",
	};
};

export const EnrollmentService = {
	enrollFree,
	getMyEnrollments,
	getCourseEnrollments,
	updateEnrollmentStatus,
	cancelEnrollment,
};
