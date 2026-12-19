import type { Request, Response } from "express";
import httpStatus from "http-status";
import type { z } from "zod";
import { AppError } from "../../app/utils/AppError.js";
import { catchAsync } from "../../app/utils/catchAsync.js";
import { sendResponse } from "../../app/utils/sendResponse.js";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { CourseService } from "./course.service.js";
import {
	courseSlugOrIdParamSchema,
	instructorMyCoursesQuerySchema,
	listCoursesQuerySchema,
} from "./course.validation.js";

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

const listPublicCoursesController = catchAsync(
	async (req: Request, res: Response) => {
		const query = await parseInput(listCoursesQuerySchema, req.query);
		const result = await CourseService.listPublicCourses(query);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Courses retrieved successfully",
			data: result.data,
			meta: result.meta,
		});
	},
);

const listInstructorCoursesController = catchAsync(
	async (req: Request, res: Response) => {
		const authReq = req as AuthenticatedRequest;
		if (!authReq.user?.id) {
			throw new AppError(httpStatus.UNAUTHORIZED, "Authentication required");
		}

		const query = await parseInput(instructorMyCoursesQuerySchema, req.query);
		const result = await CourseService.listInstructorCourses(
			authReq.user.id,
			query,
		);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Instructor courses retrieved successfully",
			data: result.data,
			meta: result.meta,
		});
	},
);

const getCourseBySlugOrIdController = catchAsync(
	async (req: Request, res: Response) => {
		const { slugOrId } = await parseInput(
			courseSlugOrIdParamSchema,
			req.params,
		);
		const result = await CourseService.getCourseBySlugOrId(slugOrId);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Course retrieved successfully",
			data: result,
		});
	},
);

export const CourseController = {
	listPublicCoursesController,
	listInstructorCoursesController,
	getCourseBySlugOrIdController,
};
