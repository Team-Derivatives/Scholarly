import { z } from "zod";

const attendanceStatusEnum = z.enum(["PRESENT", "ABSENT", "LATE"], {
	message: "status must be PRESENT, ABSENT, or LATE",
});

export const courseIdParamSchema = z.object({
	courseId: z.uuid("Invalid course ID"),
});

export const sessionIdParamSchema = z.object({
	sessionId: z.uuid("Invalid session ID"),
});

export const recordIdParamSchema = z.object({
	recordId: z.uuid("Invalid record ID"),
});

const isoDateOrDatetimeSchema = z
	.string()
	.trim()
	.min(1, "sessionDate is required")
	.refine((val) => !Number.isNaN(Date.parse(val)), {
		message: "sessionDate must be a valid ISO date or datetime",
	});

const optionalQueryDateSchema = z.preprocess(
	(val) => (val === "" ? undefined : val),
	z
		.string()
		.trim()
		.refine((val) => !Number.isNaN(Date.parse(val)), {
			message: "Date filter must be a valid ISO date or datetime",
		})
		.optional(),
);

export const createAttendanceSessionSchema = z.object({
	lessonId: z.uuid("Invalid lesson ID").optional(),
	title: z
		.string()
		.trim()
		.max(255, "Title cannot exceed 255 characters")
		.optional(),
	sessionDate: isoDateOrDatetimeSchema,
	records: z
		.array(
			z.object({
				studentId: z.uuid("Invalid student ID"),
				status: attendanceStatusEnum,
			}),
		)
		.optional()
		.refine(
			(records) =>
				!records ||
				new Set(records.map((r) => r.studentId)).size === records.length,
			{
				message: "records must not contain duplicate studentId values",
			},
		),
});

export const listAttendanceSessionsQuerySchema = z.object({
	from: optionalQueryDateSchema,
	to: optionalQueryDateSchema,
	lessonId: z.preprocess(
		(val) => (val === "" ? undefined : val),
		z.uuid("Invalid lesson ID").optional(),
	),
	page: z.preprocess(
		(val) => (val === "" ? undefined : val),
		z.coerce
			.number({ message: "page must be a valid number" })
			.int("page must be an integer")
			.min(1, "page must be at least 1")
			.default(1),
	),
	limit: z.preprocess(
		(val) => (val === "" ? undefined : val),
		z.coerce
			.number({ message: "limit must be a valid number" })
			.int("limit must be an integer")
			.min(1, "limit must be at least 1")
			.max(100, "limit cannot exceed 100")
			.default(20),
	),
});

export const updateAttendanceRecordSchema = z.object({
	status: attendanceStatusEnum,
});

export type CreateAttendanceSessionInput = z.infer<
	typeof createAttendanceSessionSchema
>;
export type ListAttendanceSessionsQueryInput = z.infer<
	typeof listAttendanceSessionsQuerySchema
>;
export type UpdateAttendanceRecordInput = z.infer<
	typeof updateAttendanceRecordSchema
>;
