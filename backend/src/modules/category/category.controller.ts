import type { Request, Response } from "express";
import httpStatus from "http-status";
import type { z } from "zod";
import { AppError } from "../../app/utils/AppError.js";
import { catchAsync } from "../../app/utils/catchAsync.js";
import { sendResponse } from "../../app/utils/sendResponse.js";
import { CategoryService } from "./category.service.js";
import {
	categoryIdParamSchema,
	categoryQuerySchema,
	type CreateCategoryInput,
	type UpdateCategoryInput,
} from "./category.validation.js";

const parseInput = async <T extends z.ZodType>(
	schema: T,
	data: unknown,
): Promise<z.infer<T>> => {
	const result = await schema.safeParseAsync(data ?? {});

	if (!result.success) {
		const formattedErrors = result.error.issues.map((issue) => ({
			path: issue.path.join("."),
			message: issue.message,
		}));

		throw new AppError(
			httpStatus.BAD_REQUEST,
			"Validation Error",
			formattedErrors,
		);
	}

	return result.data;
};

const createCategoryController = catchAsync(
	async (req: Request, res: Response) => {
		const result = await CategoryService.createCategory(
			req.body as CreateCategoryInput,
		);

		sendResponse(res, {
			statusCode: httpStatus.CREATED,
			message: "Category created successfully",
			data: result,
		});
	},
);

const listCategoriesController = catchAsync(
	async (req: Request, res: Response) => {
		const query = await parseInput(categoryQuerySchema, req.query);
		const result = await CategoryService.listCategories(query);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Categories retrieved successfully",
			data: result,
		});
	},
);

const getCategoryByIdController = catchAsync(
	async (req: Request, res: Response) => {
		const { categoryId } = await parseInput(categoryIdParamSchema, req.params);
		const result = await CategoryService.getCategoryById(categoryId);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Category retrieved successfully",
			data: result,
		});
	},
);

const updateCategoryController = catchAsync(
	async (req: Request, res: Response) => {
		const { categoryId } = await parseInput(categoryIdParamSchema, req.params);
		const result = await CategoryService.updateCategory(
			categoryId,
			req.body as UpdateCategoryInput,
		);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Category updated successfully",
			data: result,
		});
	},
);

const deleteCategoryController = catchAsync(
	async (req: Request, res: Response) => {
		const { categoryId } = await parseInput(categoryIdParamSchema, req.params);
		const result = await CategoryService.deleteCategory(categoryId);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Category deleted successfully",
			data: result,
		});
	},
);

export const CategoryController = {
	createCategoryController,
	listCategoriesController,
	getCategoryByIdController,
	updateCategoryController,
	deleteCategoryController,
};
