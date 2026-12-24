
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
// Assignment Validation
// ===============================

export const assignmentIdParamSchema = z.object({
	assignmentId: z.uuid("Invalid assignment ID"),
});

export const lessonIdParamSchema = z.object({
	lessonId: z.uuid("Invalid lesson ID"),
});

export const submissionIdParamSchema = z.object({
	submissionId: z.uuid("Invalid submission ID"),
});

export const listAssignmentsQuerySchema = z.object({
	page: paginationPageSchema,
	limit: paginationLimitSchema,
});

export const createAssignmentSchema = z.object({
	lessonId: z.uuid("Invalid lesson ID"),
	title: z.string().trim().min(3).max(255),
	description: z.string().trim().optional(),
	totalMarks: z.number().finite().positive().optional(),
	deadline: z.coerce.date().optional(),
});

export const updateAssignmentSchema = z.object({
	title: z.string().trim().min(3).max(255).optional(),
	description: z.string().trim().nullable().optional(),
	totalMarks: z.number().finite().positive().nullable().optional(),
	deadline: z.coerce.date().nullable().optional(),
}).refine(
	(data) => Object.values(data).some(
		(value) => value !== undefined,
	),
	{ message: "At least one field must be provided" },
);

// ===============================
// Assignment Submission Validation
// ===============================

export const createSubmissionSchema = z.object({
	submissionText: z.string().trim().optional(),
	fileUrl: z.string().trim().url().max(500).optional(),
}).refine(
	(data) =>
		Boolean(data.submissionText) || Boolean(data.fileUrl),
	{
		message: "Submission text or file URL is required",
	},
);

export const updateSubmissionSchema = z.object({
	submissionText: z.string().trim().optional(),
	fileUrl: z.string().trim().url().max(500).optional(),
}).refine(
	(data) => Object.values(data).some(
		(value) => value !== undefined,
	),
	{ message: "At least one field must be provided" },
);

// ===============================
// Type Exports
// ===============================

export type CreateAssignmentInput = z.infer<
	typeof createAssignmentSchema
>;

export type UpdateAssignmentInput = z.infer<
	typeof updateAssignmentSchema
>;

export type ListAssignmentsQueryInput = z.infer<
	typeof listAssignmentsQuerySchema
>;

export type CreateSubmissionInput = z.infer<
	typeof createSubmissionSchema
>;

export type UpdateSubmissionInput = z.infer<
	typeof updateSubmissionSchema
>;
