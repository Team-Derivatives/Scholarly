import type { Request, Response } from "express";
import httpStatus from "http-status";
import type { z } from "zod";
import { AppError } from "../../app/utils/AppError.js";
import { catchAsync } from "../../app/utils/catchAsync.js";
import { sendResponse } from "../../app/utils/sendResponse.js";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { ProgressService } from "./progress.service.js";
import {
	courseIdParamSchema,
	lessonIdParamSchema,
	type UpdateLessonProgressInput,
} from "./progress.validation.js";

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

const getCoursePlayerController = catchAsync(
	async (req: Request, res: Response) => {
		const actor = getActor(req);
		const { courseId } = await parseInput(courseIdParamSchema, req.params);
		const result = await ProgressService.getCoursePlayer(courseId, actor);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Course player data retrieved successfully",
			data: result,
		});
	},
);

const updateLessonProgressController = catchAsync(
	async (req: Request, res: Response) => {
		const actor = getActor(req);
		const { lessonId } = await parseInput(lessonIdParamSchema, req.params);
		const result = await ProgressService.updateLessonProgress(
			lessonId,
			actor.id,
			req.body as UpdateLessonProgressInput,
		);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Lesson progress updated successfully",
			data: result,
		});
	},
);

export const ProgressController = {
	getCoursePlayerController,
	updateLessonProgressController,
};
