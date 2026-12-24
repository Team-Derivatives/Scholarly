import { z } from "zod";

const enrollmentStatusEnum = z.enum([
	"PENDING",
	"ACTIVE",
	"COMPLETED",
	"CANCELLED",
]);

export const freeEnrollSchema = z.object({
	courseId: z.uuid("Invalid course ID"),
});

export const myEnrollmentsQuerySchema = z.object({
	status: z.preprocess(
		(val) => (val === "" ? undefined : val),
		enrollmentStatusEnum.optional(),
	),
});

export const courseIdParamSchema = z.object({
	courseId: z.uuid("Invalid course ID"),
});

export const enrollmentIdParamSchema = z.object({
	enrollmentId: z.uuid("Invalid enrollment ID"),
});

export const courseEnrollmentsQuerySchema = z.object({
	status: z.preprocess(
		(val) => (val === "" ? undefined : val),
		enrollmentStatusEnum.optional(),
	),
	search: z.string().trim().optional(),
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
			.max(50, "limit cannot exceed 50")
			.default(20),
	),
});

export const updateEnrollmentStatusSchema = z.object({
	status: z.enum(["ACTIVE", "COMPLETED", "CANCELLED"], {
		message: "Status must be ACTIVE, COMPLETED, or CANCELLED",
	}),
});

export type FreeEnrollInput = z.infer<typeof freeEnrollSchema>;
export type MyEnrollmentsQueryInput = z.infer<typeof myEnrollmentsQuerySchema>;
export type CourseEnrollmentsQueryInput = z.infer<
	typeof courseEnrollmentsQuerySchema
>;
export type UpdateEnrollmentStatusInput = z.infer<
	typeof updateEnrollmentStatusSchema
>;
