import { z } from "zod";

const optionalNonNegativeNumber = (field: string) =>
	z.preprocess(
		(val) => (val === "" ? undefined : val),
		z.coerce
			.number({ message: `${field} must be a valid number` })
			.min(0, `${field} must be a non-negative number`)
			.optional(),
	);

const paginationPageSchema = z.preprocess(
	(val) => (val === "" ? undefined : val),
	z.coerce
		.number({ message: "page must be a valid number" })
		.int("page must be an integer")
		.min(1, "page must be at least 1")
		.default(1),
);

const paginationLimitSchema = z.preprocess(
	(val) => (val === "" ? undefined : val),
	z.coerce
		.number({ message: "limit must be a valid number" })
		.int("limit must be an integer")
		.min(1, "limit must be at least 1")
		.max(50, "limit cannot exceed 50")
		.default(10),
);

export const listCoursesQuerySchema = z
	.object({
		categoryId: z.preprocess(
			(val) => (val === "" ? undefined : val),
			z.uuid("Invalid category ID").optional(),
		),
		minPrice: optionalNonNegativeNumber("minPrice"),
		maxPrice: optionalNonNegativeNumber("maxPrice"),
		search: z.string().trim().optional(),
		page: paginationPageSchema,
		limit: paginationLimitSchema,
	})
	.refine(
		(data) =>
			data.minPrice === undefined ||
			data.maxPrice === undefined ||
			data.minPrice <= data.maxPrice,
		{
			message: "minPrice cannot be greater than maxPrice",
			path: ["minPrice"],
		},
	);

export const instructorMyCoursesQuerySchema = z.object({
	status: z.preprocess(
		(val) => (val === "" ? undefined : val),
		z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
	),
	page: paginationPageSchema,
	limit: paginationLimitSchema,
});

export const courseSlugOrIdParamSchema = z.object({
	slugOrId: z.string().trim().min(1, "Course identifier is required"),
});

export type ListCoursesQueryInput = z.infer<typeof listCoursesQuerySchema>;
export type InstructorMyCoursesQueryInput = z.infer<
	typeof instructorMyCoursesQuerySchema
>;
export type CourseSlugOrIdParamInput = z.infer<
	typeof courseSlugOrIdParamSchema
>;
