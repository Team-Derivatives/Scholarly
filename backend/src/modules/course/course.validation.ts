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

const publicListLimitSchema = z.preprocess(
	(val) => (val === "" ? undefined : val),
	z.coerce
		.number({ message: "limit must be a valid number" })
		.int("limit must be an integer")
		.min(1, "limit must be at least 1")
		.max(50, "limit cannot exceed 50")
		.default(12),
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
		sortBy: z.preprocess(
			(val) => (val === "" ? undefined : val),
			z
				.enum(["createdAt", "price", "title", "popularity"], {
					message:
						"sortBy must be one of: createdAt, price, title, popularity",
				})
				.default("createdAt"),
		),
		sortOrder: z.preprocess(
			(val) => (val === "" ? undefined : val),
			z
				.enum(["asc", "desc"], {
					message: "sortOrder must be asc or desc",
				})
				.default("desc"),
		),
		page: paginationPageSchema,
		limit: publicListLimitSchema,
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
	categoryId: z.preprocess(
		(val) => (val === "" ? undefined : val),
		z.uuid("Invalid category ID").optional(),
	),
	search: z.string().trim().optional(),
	page: paginationPageSchema,
	limit: paginationLimitSchema,
});

export const courseSlugOrIdParamSchema = z.object({
	slugOrId: z.string().trim().min(1, "Course identifier is required"),
});

export const courseIdParamSchema = z.object({
	courseId: z.uuid("Invalid course ID"),
});

const learningOutcomesSchema = z
	.array(
		z
			.string()
			.trim()
			.min(1, "Learning outcome cannot be empty")
			.max(200, "Learning outcome cannot exceed 200 characters"),
	)
	.max(20, "Cannot exceed 20 learning outcomes")
	.optional();

export const createCourseSchema = z.object({
	title: z
		.string()
		.trim()
		.min(3, "Title must be at least 3 characters")
		.max(200, "Title cannot exceed 200 characters"),
	categoryId: z.uuid("Invalid category ID").optional(),
	description: z.string().trim().optional(),
	thumbnail: z
		.url("Thumbnail must be a valid URL")
		.max(500, "Thumbnail URL cannot exceed 500 characters")
		.optional(),
	price: z
		.number({ message: "Price must be a number" })
		.finite("Price must be a finite number")
		.min(0, "Price must be a non-negative number")
		.default(0),
	learningOutcomes: learningOutcomesSchema,
});

export const updateCourseSchema = z
	.object({
		title: z
			.string()
			.trim()
			.min(3, "Title must be at least 3 characters")
			.max(200, "Title cannot exceed 200 characters")
			.optional(),
		categoryId: z.uuid("Invalid category ID").nullable().optional(),
		description: z.string().trim().nullable().optional(),
		thumbnail: z
			.url("Thumbnail must be a valid URL")
			.max(500, "Thumbnail URL cannot exceed 500 characters")
			.nullable()
			.optional(),
		price: z
			.number({ message: "Price must be a number" })
			.finite("Price must be a finite number")
			.min(0, "Price must be a non-negative number")
			.optional(),
		learningOutcomes: learningOutcomesSchema,
	})
	.refine(
		(data) =>
			data.title !== undefined ||
			data.categoryId !== undefined ||
			data.description !== undefined ||
			data.thumbnail !== undefined ||
			data.price !== undefined ||
			data.learningOutcomes !== undefined,
		{
			message: "At least one field must be provided to update the course",
		},
	);

export const updateCourseStatusSchema = z.object({
	status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"], {
		message: "Status must be DRAFT, PUBLISHED, or ARCHIVED",
	}),
});

export type ListCoursesQueryInput = z.infer<typeof listCoursesQuerySchema>;
export type InstructorMyCoursesQueryInput = z.infer<
	typeof instructorMyCoursesQuerySchema
>;
export type CourseSlugOrIdParamInput = z.infer<
	typeof courseSlugOrIdParamSchema
>;
export type CourseIdParamInput = z.infer<typeof courseIdParamSchema>;
export type CreateCourseInput = z.infer<typeof createCourseSchema>;
export type UpdateCourseInput = z.infer<typeof updateCourseSchema>;
export type UpdateCourseStatusInput = z.infer<typeof updateCourseStatusSchema>;
