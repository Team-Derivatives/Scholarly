import httpStatus from "http-status";
import { prisma } from "../../app/lib/prisma.js";
import { AppError } from "../../app/utils/AppError.js";
import { invalidateCourseListCache } from "../course/course.cache.js";
import type {
	CategoryQueryInput,
	CreateCategoryInput,
	UpdateCategoryInput,
} from "./category.validation.js";

const createCategory = async (payload: CreateCategoryInput) => {
	const existing = await prisma.category.findFirst({
		where: {
			name: {
				equals: payload.name,
				mode: "insensitive",
			},
		},
		select: { id: true },
	});

	if (existing) {
		throw new AppError(
			httpStatus.CONFLICT,
			"A category with this name already exists",
		);
	}

	return prisma.category.create({
		data: {
			name: payload.name,
			...(payload.description !== undefined && {
				description: payload.description,
			}),
		},
	});
};

const listCategories = async (query: CategoryQueryInput) => {
	const where = query.search
		? {
				name: {
					contains: query.search,
					mode: "insensitive" as const,
				},
			}
		: {};

	return prisma.category.findMany({
		where,
		orderBy: { name: "asc" },
		include: {
			_count: {
				select: {
					courses: {
						where: { status: "PUBLISHED" },
					},
				},
			},
		},
	});
};

const getCategoryById = async (categoryId: string) => {
	const category = await prisma.category.findUnique({
		where: { id: categoryId },
		include: {
			_count: {
				select: {
					courses: {
						where: { status: "PUBLISHED" },
					},
				},
			},
		},
	});

	if (!category) {
		throw new AppError(httpStatus.NOT_FOUND, "Category not found");
	}

	return category;
};

const updateCategory = async (
	categoryId: string,
	payload: UpdateCategoryInput,
) => {
	const existing = await prisma.category.findUnique({
		where: { id: categoryId },
		select: { id: true },
	});

	if (!existing) {
		throw new AppError(httpStatus.NOT_FOUND, "Category not found");
	}

	if (payload.name !== undefined) {
		const duplicate = await prisma.category.findFirst({
			where: {
				id: { not: categoryId },
				name: {
					equals: payload.name,
					mode: "insensitive",
				},
			},
			select: { id: true },
		});

		if (duplicate) {
			throw new AppError(
				httpStatus.CONFLICT,
				"A category with this name already exists",
			);
		}
	}

	const updated = await prisma.category.update({
		where: { id: categoryId },
		data: {
			...(payload.name !== undefined && { name: payload.name }),
			...(payload.description !== undefined && {
				description: payload.description,
			}),
		},
	});

	await invalidateCourseListCache();

	return updated;
};

const deleteCategory = async (categoryId: string) => {
	const existing = await prisma.category.findUnique({
		where: { id: categoryId },
		select: { id: true },
	});

	if (!existing) {
		throw new AppError(httpStatus.NOT_FOUND, "Category not found");
	}

	const deleted = await prisma.category.delete({
		where: { id: categoryId },
	});

	await invalidateCourseListCache();

	return deleted;
};

export const CategoryService = {
	createCategory,
	listCategories,
	getCategoryById,
	updateCategory,
	deleteCategory,
};
