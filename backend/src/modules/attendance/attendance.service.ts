import httpStatus from "http-status";
import { Prisma, type attendance_status } from "../../../generated/prisma/client.js";
import { notification_type } from "../../../generated/prisma/enums.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import type { CourseActor } from "../course/course.service.js";
import { NotificationService } from "../notification/notification.service.js";
import type {
	CreateAttendanceSessionInput,
	ListAttendanceSessionsQueryInput,
	UpdateAttendanceRecordInput,
} from "./attendance.validation.js";

const calcAttendanceRate = (
	present: number,
	late: number,
	total: number,
): number => {
	if (total <= 0) {
		return 0;
	}
	return Math.round(((present + late) / total) * 1000) / 10;
};

const verifyCourseInstructorAccess = async (
	courseId: string,
	user: CourseActor,
	allowAdmin: boolean,
) => {
	const course = await prisma.course.findUnique({
		where: { id: courseId },
		select: {
			id: true,
			instructorId: true,
		},
	});

	if (!course) {
		throw new AppError(httpStatus.NOT_FOUND, "Course not found");
	}

	const isOwner = course.instructorId === user.id;
	const isAllowed = allowAdmin ? isOwner || user.role === "ADMIN" : isOwner;

	if (!isAllowed) {
		throw new AppError(
			httpStatus.FORBIDDEN,
			"You do not have permission to access attendance for this course",
		);
	}

	return course;
};

const createAttendanceSession = async (
	courseId: string,
	user: CourseActor,
	payload: CreateAttendanceSessionInput,
) => {
	await verifyCourseInstructorAccess(courseId, user, false);

	if (payload.lessonId) {
		const lesson = await prisma.lesson.findFirst({
			where: {
				id: payload.lessonId,
				module: { courseId },
			},
			select: { id: true },
		});

		if (!lesson) {
			throw new AppError(
				httpStatus.BAD_REQUEST,
				"Lesson does not belong to this course",
			);
		}
	}

	const activeEnrollments = await prisma.enrollment.findMany({
		where: {
			courseId,
			status: { in: ["ACTIVE", "COMPLETED"] },
		},
		select: { studentId: true },
	});

	const enrolledStudentIds = new Set(
		activeEnrollments.map((e) => e.studentId),
	);

	const inputRecords = payload.records ?? [];
	const badStudentIds = inputRecords
		.map((r) => r.studentId)
		.filter((id) => !enrolledStudentIds.has(id));

	if (badStudentIds.length > 0) {
		throw new AppError(
			httpStatus.BAD_REQUEST,
			`Students do not have an active or completed enrollment in this course: ${badStudentIds.join(", ")}`,
		);
	}

	const statusByStudentId = new Map<string, attendance_status>(
		inputRecords.map((r) => [r.studentId, r.status]),
	);

	const rosterRecords = [...enrolledStudentIds].map((studentId) => ({
		studentId,
		status: statusByStudentId.get(studentId) ?? ("ABSENT" as const),
	}));

	const createdSession = await prisma.$transaction(async (tx) => {
		const session = await tx.attendanceSession.create({
			data: {
				courseId,
				instructorId: user.id,
				sessionDate: new Date(payload.sessionDate),
				...(payload.lessonId !== undefined && { lessonId: payload.lessonId }),
				...(payload.title !== undefined && { title: payload.title }),
			},
		});

		if (rosterRecords.length > 0) {
			await tx.attendanceRecord.createMany({
				data: rosterRecords.map((r) => ({
					attendanceSessionId: session.id,
					studentId: r.studentId,
					status: r.status,
				})),
			});
		}

		return tx.attendanceSession.findUnique({
			where: { id: session.id },
			include: {
				lesson: {
					select: { id: true, title: true },
				},
				records: {
					include: {
						student: {
							select: { id: true, name: true, email: true, image: true },
						},
					},
					orderBy: {
						student: { name: "asc" },
					},
				},
			},
		});
	});

	if (rosterRecords.length > 0) {
		void Promise.allSettled(
			rosterRecords.map((r) =>
				NotificationService.createNotification({
					userId: r.studentId,
					title: "Attendance Updated",
					message: `Your attendance was marked as ${r.status}.`,
					type: notification_type.COURSE,
					socketEvent: "attendance:updated",
					socketData: { courseId, status: r.status, sessionId: createdSession?.id },
				}),
			),
		);
	}

	return createdSession;
};

const listCourseAttendanceSessions = async (
	courseId: string,
	user: CourseActor,
	query: ListAttendanceSessionsQueryInput,
) => {
	await verifyCourseInstructorAccess(courseId, user, true);

	const { from, to, lessonId, page, limit } = query;

	const where: Prisma.AttendanceSessionWhereInput = {
		courseId,
		...(lessonId && { lessonId }),
		...((from || to) && {
			sessionDate: {
				...(from && { gte: new Date(from) }),
				...(to && { lte: new Date(to) }),
			},
		}),
	};

	const skip = (page - 1) * limit;

	const [sessions, total] = await Promise.all([
		prisma.attendanceSession.findMany({
			where,
			orderBy: { sessionDate: "desc" },
			skip,
			take: limit,
			include: {
				lesson: {
					select: { id: true, title: true },
				},
			},
		}),
		prisma.attendanceSession.count({ where }),
	]);

	const sessionIds = sessions.map((s) => s.id);
	const sessionCountsMap = new Map<
		string,
		{ present: number; late: number; absent: number; total: number }
	>();

	if (sessionIds.length > 0) {
		const sessionCountRows = await prisma.$queryRaw<
			{
				sessionId: string;
				present: number;
				late: number;
				absent: number;
				total: number;
			}[]
		>`
			SELECT
				ar."attendanceSessionId" AS "sessionId",
				COUNT(*) FILTER (WHERE ar.status = 'PRESENT'::attendance_status)::int AS "present",
				COUNT(*) FILTER (WHERE ar.status = 'LATE'::attendance_status)::int AS "late",
				COUNT(*) FILTER (WHERE ar.status = 'ABSENT'::attendance_status)::int AS "absent",
				COUNT(*)::int AS "total"
			FROM "attendance_records" ar
			WHERE ar."attendanceSessionId" = ANY(${sessionIds}::uuid[])
			GROUP BY ar."attendanceSessionId"
		`;

		for (const row of sessionCountRows) {
			sessionCountsMap.set(row.sessionId, {
				present: Number(row.present),
				late: Number(row.late),
				absent: Number(row.absent),
				total: Number(row.total),
			});
		}
	}

	const enrichedSessions = sessions.map((session) => ({
		...session,
		counts: sessionCountsMap.get(session.id) ?? {
			present: 0,
			late: 0,
			absent: 0,
			total: 0,
		},
	}));

	const summaryConditions: Prisma.Sql[] = [
		Prisma.sql`s."courseId" = ${courseId}::uuid`,
	];
	if (lessonId) {
		summaryConditions.push(Prisma.sql`s."lessonId" = ${lessonId}::uuid`);
	}
	if (from) {
		summaryConditions.push(
			Prisma.sql`s."sessionDate" >= ${new Date(from)}`,
		);
	}
	if (to) {
		summaryConditions.push(Prisma.sql`s."sessionDate" <= ${new Date(to)}`);
	}

	const summaryWhereSql = Prisma.join(summaryConditions, " AND ");

	const studentSummaryRows = await prisma.$queryRaw<
		{
			studentId: string;
			name: string;
			image: string | null;
			present: number;
			late: number;
			absent: number;
			total: number;
		}[]
	>`
		SELECT
			u.id AS "studentId",
			u.name AS "name",
			u.image AS "image",
			COUNT(*) FILTER (WHERE ar.status = 'PRESENT'::attendance_status)::int AS "present",
			COUNT(*) FILTER (WHERE ar.status = 'LATE'::attendance_status)::int AS "late",
			COUNT(*) FILTER (WHERE ar.status = 'ABSENT'::attendance_status)::int AS "absent",
			COUNT(*)::int AS "total"
		FROM "attendance_records" ar
		INNER JOIN "attendance_sessions" s ON s.id = ar."attendanceSessionId"
		INNER JOIN "users" u ON u.id = ar."studentId"
		WHERE ${summaryWhereSql}
		GROUP BY u.id, u.name, u.image
		ORDER BY u.name ASC
	`;

	const studentSummary = studentSummaryRows.map((row) => {
		const present = Number(row.present);
		const late = Number(row.late);
		const absent = Number(row.absent);
		const totalRecords = Number(row.total);
		return {
			student: {
				id: row.studentId,
				name: row.name,
				image: row.image,
			},
			present,
			late,
			absent,
			total: totalRecords,
			attendanceRate: calcAttendanceRate(present, late, totalRecords),
		};
	});

	return {
		data: {
			sessions: enrichedSessions,
			studentSummary,
		},
		meta: {
			page,
			limit,
			total,
			totalPages: Math.ceil(total / limit),
		},
	};
};

const getAttendanceSessionById = async (
	sessionId: string,
	user: CourseActor,
) => {
	const session = await prisma.attendanceSession.findUnique({
		where: { id: sessionId },
		include: {
			lesson: {
				select: { id: true, title: true },
			},
			records: {
				include: {
					student: {
						select: { id: true, name: true, email: true, image: true },
					},
				},
				orderBy: {
					student: { name: "asc" },
				},
			},
		},
	});

	if (!session) {
		throw new AppError(httpStatus.NOT_FOUND, "Attendance session not found");
	}

	await verifyCourseInstructorAccess(session.courseId, user, true);

	return session;
};

const getMyCourseAttendance = async (courseId: string, studentId: string) => {
	const course = await prisma.course.findUnique({
		where: { id: courseId },
		select: { id: true },
	});

	if (!course) {
		throw new AppError(httpStatus.NOT_FOUND, "Course not found");
	}

	const enrollment = await prisma.enrollment.findFirst({
		where: {
			studentId,
			courseId,
			status: { in: ["ACTIVE", "COMPLETED"] },
		},
		select: { id: true },
	});

	if (!enrollment) {
		throw new AppError(
			httpStatus.FORBIDDEN,
			"You must be enrolled in this course to view attendance",
		);
	}

	const records = await prisma.attendanceRecord.findMany({
		where: {
			studentId,
			attendanceSession: { courseId },
		},
		orderBy: {
			attendanceSession: { sessionDate: "desc" },
		},
		select: {
			id: true,
			status: true,
			markedAt: true,
			attendanceSession: {
				select: {
					id: true,
					title: true,
					sessionDate: true,
					lesson: {
						select: { id: true, title: true },
					},
				},
			},
		},
	});

	let present = 0;
	let late = 0;
	let absent = 0;

	const formattedRecords = records.map((r) => {
		if (r.status === "PRESENT") present += 1;
		else if (r.status === "LATE") late += 1;
		else absent += 1;

		return {
			id: r.id,
			status: r.status,
			markedAt: r.markedAt,
			session: r.attendanceSession,
		};
	});

	const total = formattedRecords.length;

	return {
		records: formattedRecords,
		summary: {
			present,
			late,
			absent,
			total,
			attendanceRate: calcAttendanceRate(present, late, total),
		},
	};
};

const updateAttendanceRecord = async (
	recordId: string,
	user: CourseActor,
	payload: UpdateAttendanceRecordInput,
) => {
	const existing = await prisma.attendanceRecord.findUnique({
		where: { id: recordId },
		select: {
			id: true,
			attendanceSession: {
				select: { courseId: true },
			},
		},
	});

	if (!existing) {
		throw new AppError(httpStatus.NOT_FOUND, "Attendance record not found");
	}

	await verifyCourseInstructorAccess(
		existing.attendanceSession.courseId,
		user,
		false,
	);

	const updated = await prisma.attendanceRecord.update({
		where: { id: recordId },
		data: {
			status: payload.status,
			markedAt: new Date(),
		},
		include: {
			student: {
				select: { id: true, name: true, email: true, image: true },
			},
		},
	});

	void NotificationService.createNotification({
		userId: updated.studentId,
		title: "Attendance Updated",
		message: `Your attendance was marked as ${payload.status}.`,
		type: notification_type.COURSE,
		socketEvent: "attendance:updated",
		socketData: {
			courseId: existing.attendanceSession.courseId,
			status: payload.status,
			recordId,
		},
	}).catch((err) =>
		console.warn("Attendance: notification emit skipped:", err instanceof Error ? err.message : err),
	);

	return updated;
};

const deleteAttendanceSession = async (
	sessionId: string,
	user: CourseActor,
) => {
	const existing = await prisma.attendanceSession.findUnique({
		where: { id: sessionId },
		select: { id: true, courseId: true },
	});

	if (!existing) {
		throw new AppError(httpStatus.NOT_FOUND, "Attendance session not found");
	}

	await verifyCourseInstructorAccess(existing.courseId, user, false);

	return prisma.attendanceSession.delete({
		where: { id: sessionId },
	});
};

export const AttendanceService = {
	createAttendanceSession,
	listCourseAttendanceSessions,
	getAttendanceSessionById,
	getMyCourseAttendance,
	updateAttendanceRecord,
	deleteAttendanceSession,
};
