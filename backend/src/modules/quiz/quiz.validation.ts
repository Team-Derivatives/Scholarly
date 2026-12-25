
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
// Quiz Validation
// ===============================

export const quizIdParamSchema = z.object({
	quizId: z.uuid("Invalid quiz ID"),
});

export const lessonIdParamSchema = z.object({
	lessonId: z.uuid("Invalid lesson ID"),
});

export const listQuizzesQuerySchema = z.object({
	page: paginationPageSchema,
	limit: paginationLimitSchema,
});

export const createQuizSchema = z.object({
	lessonId: z.uuid("Invalid lesson ID"),
	title: z.string().trim().min(3).max(255),
	description: z.string().trim().optional(),
	totalMarks: z.number().finite().positive().optional(),
	passingMarks: z.number().finite().min(0).optional(),
	timeLimit: z.number().int().positive().optional(),
}).refine(
	(data) =>
		data.totalMarks === undefined ||
		data.passingMarks === undefined ||
		data.passingMarks <= data.totalMarks,
	{
		message: "Passing marks cannot exceed total marks",
		path: ["passingMarks"],
	},
);

export const updateQuizSchema = z.object({
	title: z.string().trim().min(3).max(255).optional(),
	description: z.string().trim().nullable().optional(),
	totalMarks: z.number().finite().positive().nullable().optional(),
	passingMarks: z.number().finite().min(0).nullable().optional(),
	timeLimit: z.number().int().positive().nullable().optional(),
}).refine(
	(data) => Object.values(data).some((value) => value !== undefined),
	{ message: "At least one field must be provided" },
);

// ===============================
// Question Validation
// ===============================

export const questionIdParamSchema = z.object({
	questionId: z.uuid("Invalid question ID"),
});

export const createQuestionSchema = z.object({
	questionText: z.string().trim().min(1),
	questionType: z.enum([
		"MCQ",
		"TRUE_FALSE",
		"SHORT_ANSWER",
		"LONG_ANSWER",
	]),
	marks: z.number().finite().positive(),
	orderIndex: z.number().int().optional(),
	options: z.array(
		z.object({
			optionText: z.string().trim().min(1),
			isCorrect: z.boolean().default(false),
		}),
	).optional(),
}).superRefine((data, ctx) => {
	const options = data.options ?? [];
	const correctCount = options.filter(
		(option) => option.isCorrect,
	).length;

	if (data.questionType === "MCQ") {
		if (options.length < 2) {
			ctx.addIssue({
				code: "custom",
				path: ["options"],
				message: "MCQ must have at least 2 options",
			});
		}

		if (correctCount !== 1) {
			ctx.addIssue({
				code: "custom",
				path: ["options"],
				message: "MCQ must have exactly one correct option",
			});
		}
	}

	if (data.questionType === "TRUE_FALSE") {
		if (options.length !== 2 || correctCount !== 1) {
			ctx.addIssue({
				code: "custom",
				path: ["options"],
				message:
					"TRUE_FALSE must have 2 options and exactly one correct option",
			});
		}
	}

	if (
		(data.questionType === "SHORT_ANSWER" ||
			data.questionType === "LONG_ANSWER") &&
		options.length > 0
	) {
		ctx.addIssue({
			code: "custom",
			path: ["options"],
			message: "Text questions cannot have options",
		});
	}
});

export const updateQuestionSchema = z.object({
	questionText: z.string().trim().min(1).optional(),
	questionType: z.enum([
		"MCQ",
		"TRUE_FALSE",
		"SHORT_ANSWER",
		"LONG_ANSWER",
	]).optional(),
	marks: z.number().finite().positive().optional(),
	orderIndex: z.number().int().nullable().optional(),
}).refine(
	(data) => Object.values(data).some((value) => value !== undefined),
	{ message: "At least one field must be provided" },
);

// ===============================
// Question Option Validation
// ===============================

export const optionIdParamSchema = z.object({
	optionId: z.uuid("Invalid option ID"),
});

export const createQuestionOptionSchema = z.object({
	optionText: z.string().trim().min(1),
	isCorrect: z.boolean().default(false),
});

export const updateQuestionOptionSchema = z.object({
	optionText: z.string().trim().min(1).optional(),
	isCorrect: z.boolean().optional(),
}).refine(
	(data) => Object.values(data).some((value) => value !== undefined),
	{ message: "At least one field must be provided" },
);

// ===============================
// Type Exports
// ===============================

export type CreateQuizInput = z.infer<typeof createQuizSchema>;
export type UpdateQuizInput = z.infer<typeof updateQuizSchema>;
export type ListQuizzesQueryInput = z.infer<
	typeof listQuizzesQuerySchema
>;

export type CreateQuestionInput = z.infer<
	typeof createQuestionSchema
>;
export type UpdateQuestionInput = z.infer<
	typeof updateQuestionSchema
>;

export type CreateQuestionOptionInput = z.infer<
	typeof createQuestionOptionSchema
>;
export type UpdateQuestionOptionInput = z.infer<
	typeof updateQuestionOptionSchema
>;


// ===============================
// Quiz Attempt Validation
// ===============================

export const attemptIdParamSchema = z.object({
	attemptId: z.uuid("Invalid attempt ID"),
});

export const startQuizAttemptSchema = z.object({
	quizId: z.uuid("Invalid quiz ID"),
});

export const submitQuizAttemptSchema = z.object({
	answers: z.array(
		z.object({
			questionId: z.uuid("Invalid question ID"),
			selectedOptionId: z.uuid("Invalid option ID").optional(),
			answerText: z.string().trim().optional(),
		}).refine(
			(data) =>
				data.selectedOptionId !== undefined ||
				(data.answerText !== undefined &&
					data.answerText.length > 0),
			{
				message: "Either selectedOptionId or answerText is required",
			},
		),
	).min(1, "At least one answer is required"),
});

export type StartQuizAttemptInput = z.infer<
	typeof startQuizAttemptSchema
>;

export type SubmitQuizAttemptInput = z.infer<
	typeof submitQuizAttemptSchema
>;
