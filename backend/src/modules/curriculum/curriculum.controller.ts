import type { Request, Response } from "express";
import httpStatus from "http-status";
import type { z } from "zod";
import { AppError } from "../../app/utils/AppError.js";
import { catchAsync } from "../../app/utils/catchAsync.js";
import { sendResponse } from "../../app/utils/sendResponse.js";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { CurriculumService } from "./curriculum.service.js";
import {
	courseIdParamSchema,
	type CreateModuleInput,
	moduleIdParamSchema,
	type ReorderModulesInput,
	type UpdateModuleInput,
} from "./curriculum.validation.js";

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

const getActor = (req: Request) => {
	const authReq = req as AuthenticatedRequest;
	if (!authReq.user?.id || !authReq.user?.role) {
		throw new AppError(httpStatus.UNAUTHORIZED, "Authentication required");
	}
	return authReq.user;
};

const createModuleController = catchAsync(
	async (req: Request, res: Response) => {
		const actor = getActor(req);
		const { courseId } = await parseInput(courseIdParamSchema, req.params);
		const result = await CurriculumService.createModule(
			courseId,
			actor,
			req.body as CreateModuleInput,
		);

		sendResponse(res, {
			statusCode: httpStatus.CREATED,
			message: "Module created successfully",
			data: result,
		});
	},
);

const listCourseModulesController = catchAsync(
	async (req: Request, res: Response) => {
		const authReq = req as AuthenticatedRequest;
		const { courseId } = await parseInput(courseIdParamSchema, req.params);
		const result = await CurriculumService.listCourseModules(
			courseId,
			authReq.user,
		);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Modules retrieved successfully",
			data: result,
		});
	},
);

const updateModuleController = catchAsync(
	async (req: Request, res: Response) => {
		const actor = getActor(req);
		const { moduleId } = await parseInput(moduleIdParamSchema, req.params);
		const result = await CurriculumService.updateModule(
			moduleId,
			actor,
			req.body as UpdateModuleInput,
		);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Module updated successfully",
			data: result,
		});
	},
);

const reorderModulesController = catchAsync(
	async (req: Request, res: Response) => {
		const actor = getActor(req);
		const { courseId } = await parseInput(courseIdParamSchema, req.params);
		const result = await CurriculumService.reorderModules(
			courseId,
			actor,
			req.body as ReorderModulesInput,
		);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Modules reordered successfully",
			data: result,
		});
	},
);

const deleteModuleController = catchAsync(
	async (req: Request, res: Response) => {
		const actor = getActor(req);
		const { moduleId } = await parseInput(moduleIdParamSchema, req.params);
		const result = await CurriculumService.deleteModule(moduleId, actor);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Module deleted successfully",
			data: result,
		});
	},
);

export const CurriculumController = {
	createModuleController,
	listCourseModulesController,
	updateModuleController,
	reorderModulesController,
	deleteModuleController,
};
