import { z } from "zod";

// ===============================
// Pagination Validation
// ===============================

const paginationPageSchema = z.preprocess(
	(val) => (val === "" ? undefined : val),
	z.coerce.number().int().min(1).default(1),
);

const paginationLimitSchema = z.preprocess(
	(val) => (val === "" ? undefined : val),
	z.coerce.number().int().min(1).max(50).default(10),
);

// ===============================
// Grading Queue Query
// ===============================

export const gradingQueueQuerySchema = z.object({
	page: paginationPageSchema,
	limit: paginationLimitSchema,
});

export const gradeIdParamSchema = z.object({
	gradeId: z.uuid("Invalid grade ID"),
});

export const submissionIdParamSchema = z.object({
	submissionId: z.uuid("Invalid submission ID"),
});

export const attemptIdParamSchema = z.object({
	attemptId: z.uuid("Invalid quiz attempt ID"),
});

// ===============================
// Grade Assignment Submission
// ===============================

export const gradeSubmissionSchema = z.object({
	marksObtained: z.coerce.number().min(0),
	feedback: z.string().trim().max(5000).optional(),
});

// ===============================
// Grade Quiz Answer
// ===============================

export const gradeQuizAnswerSchema = z.object({
	marksAwarded: z.coerce.number().min(0),
	feedback: z.string().trim().max(5000).optional(),
});

// ===============================
// Publish Grade
// ===============================

export const publishGradeSchema = z.object({
	isPublished: z.boolean(),
});

// ===============================
// Types
// ===============================

export type GradingQueueQueryInput = z.infer<
	typeof gradingQueueQuerySchema
>;

export type GradeSubmissionInput = z.infer<
	typeof gradeSubmissionSchema
>;

export type GradeQuizAnswerInput = z.infer<
	typeof gradeQuizAnswerSchema
>;

export type PublishGradeInput = z.infer<
	typeof publishGradeSchema
>;