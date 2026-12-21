import { z } from "zod";

export const courseIdParamSchema = z.object({
	courseId: z.uuid("Invalid course ID"),
});

export const moduleIdParamSchema = z.object({
	moduleId: z.uuid("Invalid module ID"),
});

export const lessonIdParamSchema = z.object({
	lessonId: z.uuid("Invalid lesson ID"),
});

export const createModuleSchema = z.object({
	title: z
		.string()
		.trim()
		.min(2, "Module title must be at least 2 characters")
		.max(200, "Module title cannot exceed 200 characters"),
	description: z.string().trim().optional(),
	orderIndex: z
		.number({ message: "orderIndex must be an integer" })
		.int("orderIndex must be an integer")
		.min(0, "orderIndex must be non-negative")
		.optional(),
});

export const updateModuleSchema = z
	.object({
		title: z
			.string()
			.trim()
			.min(2, "Module title must be at least 2 characters")
			.max(200, "Module title cannot exceed 200 characters")
			.optional(),
		description: z.string().trim().nullable().optional(),
		orderIndex: z
			.number({ message: "orderIndex must be an integer" })
			.int("orderIndex must be an integer")
			.min(0, "orderIndex must be non-negative")
			.optional(),
	})
	.refine(
		(data) =>
			data.title !== undefined ||
			data.description !== undefined ||
			data.orderIndex !== undefined,
		{
			message:
				"At least one field (title, description, or orderIndex) must be provided",
		},
	);

export const reorderModulesSchema = z.object({
	items: z
		.array(
			z.object({
				id: z.uuid("Invalid module ID"),
				orderIndex: z
					.number({ message: "orderIndex must be an integer" })
					.int("orderIndex must be an integer")
					.min(0, "orderIndex must be non-negative"),
			}),
		)
		.min(1, "items must contain at least one module")
		.refine(
			(items) => new Set(items.map((item) => item.id)).size === items.length,
			{
				message: "items must not contain duplicate module IDs",
			},
		),
});

export const createLessonSchema = z.object({
	title: z
		.string()
		.trim()
		.min(2, "Lesson title must be at least 2 characters")
		.max(200, "Lesson title cannot exceed 200 characters"),
	content: z.string().trim().optional(),
	videoUrl: z
		.url("videoUrl must be a valid URL")
		.max(500, "videoUrl cannot exceed 500 characters")
		.optional(),
	// Lesson duration in seconds
	duration: z
		.number({ message: "duration must be an integer" })
		.int("duration must be an integer")
		.min(0, "duration must be non-negative")
		.optional(),
	orderIndex: z
		.number({ message: "orderIndex must be an integer" })
		.int("orderIndex must be an integer")
		.min(0, "orderIndex must be non-negative")
		.optional(),
	isPublished: z.boolean().optional(),
	isPreview: z.boolean().optional().default(false),
});

export const updateLessonSchema = z
	.object({
		title: z
			.string()
			.trim()
			.min(2, "Lesson title must be at least 2 characters")
			.max(200, "Lesson title cannot exceed 200 characters")
			.optional(),
		content: z.string().trim().nullable().optional(),
		videoUrl: z
			.url("videoUrl must be a valid URL")
			.max(500, "videoUrl cannot exceed 500 characters")
			.nullable()
			.optional(),
		// Lesson duration in seconds
		duration: z
			.number({ message: "duration must be an integer" })
			.int("duration must be an integer")
			.min(0, "duration must be non-negative")
			.nullable()
			.optional(),
		isPublished: z.boolean().optional(),
		isPreview: z.boolean().optional(),
	})
	.refine(
		(data) =>
			data.title !== undefined ||
			data.content !== undefined ||
			data.videoUrl !== undefined ||
			data.duration !== undefined ||
			data.isPublished !== undefined ||
			data.isPreview !== undefined,
		{
			message:
				"At least one field (title, content, videoUrl, duration, isPublished, or isPreview) must be provided",
		},
	);

export const reorderLessonsSchema = z.object({
	items: z
		.array(
			z.object({
				id: z.uuid("Invalid lesson ID"),
				orderIndex: z
					.number({ message: "orderIndex must be an integer" })
					.int("orderIndex must be an integer")
					.min(0, "orderIndex must be non-negative"),
			}),
		)
		.min(1, "items must contain at least one lesson")
		.refine(
			(items) => new Set(items.map((item) => item.id)).size === items.length,
			{
				message: "items must not contain duplicate lesson IDs",
			},
		),
});

export type CreateModuleInput = z.infer<typeof createModuleSchema>;
export type UpdateModuleInput = z.infer<typeof updateModuleSchema>;
export type ReorderModulesInput = z.infer<typeof reorderModulesSchema>;
export type CreateLessonInput = z.infer<typeof createLessonSchema>;
export type UpdateLessonInput = z.infer<typeof updateLessonSchema>;
export type ReorderLessonsInput = z.infer<typeof reorderLessonsSchema>;
