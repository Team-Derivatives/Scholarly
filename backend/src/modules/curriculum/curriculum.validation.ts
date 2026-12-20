import { z } from "zod";

export const courseIdParamSchema = z.object({
	courseId: z.uuid("Invalid course ID"),
});

export const moduleIdParamSchema = z.object({
	moduleId: z.uuid("Invalid module ID"),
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

export type CreateModuleInput = z.infer<typeof createModuleSchema>;
export type UpdateModuleInput = z.infer<typeof updateModuleSchema>;
export type ReorderModulesInput = z.infer<typeof reorderModulesSchema>;
