import { z } from "zod";

export const createCategorySchema = z.object({
	name: z
		.string()
		.trim()
		.min(2, "Category name must be at least 2 characters")
		.max(150, "Category name cannot exceed 150 characters"),
	description: z.string().trim().optional(),
});

export const updateCategorySchema = z
	.object({
		name: z
			.string()
			.trim()
			.min(2, "Category name must be at least 2 characters")
			.max(150, "Category name cannot exceed 150 characters")
			.optional(),
		description: z.string().trim().nullable().optional(),
	})
	.refine((data) => data.name !== undefined || data.description !== undefined, {
		message: "At least one field (name or description) must be provided",
	});

export const categoryQuerySchema = z.object({
	search: z.string().trim().optional(),
});

export const categoryIdParamSchema = z.object({
	categoryId: z.uuid("Invalid category ID"),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type CategoryQueryInput = z.infer<typeof categoryQuerySchema>;
export type CategoryIdParamInput = z.infer<typeof categoryIdParamSchema>;
