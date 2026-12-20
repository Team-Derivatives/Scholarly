import type { Request, Response } from "express";
import httpStatus from "http-status";
import type { z } from "zod";
import { AppError } from "../../app/utils/AppError.js";
import { catchAsync } from "../../app/utils/catchAsync.js";
import { sendResponse } from "../../app/utils/sendResponse.js";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { CourseService } from "./course.service.js";
import {
	courseIdParamSchema,
	courseSlugOrIdParamSchema,
	type CreateCourseInput,
	instructorMyCoursesQuerySchema,
	listCoursesQuerySchema,
	type UpdateCourseInput,
	type UpdateCourseStatusInput,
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

const getActor = (req: Request) => {
	const authReq = req as AuthenticatedRequest;
	if (!authReq.user?.id || !authReq.user?.role) {
		throw new AppError(httpStatus.UNAUTHORIZED, "Authentication required");
	}
	return authReq.user;
};

const listPublicCoursesController = catchAsync(
	async (req: Request, res: Response) => {
		const query = await parseInput(listCoursesQuerySchema, req.query);
		const result = await CourseService.listPublicCourses(query);

		res.setHeader("X-Cache", result.cacheHit ? "HIT" : "MISS");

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
		const actor = getActor(req);
		const query = await parseInput(instructorMyCoursesQuerySchema, req.query);
		const result = await CourseService.listInstructorCourses(actor.id, query);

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
		const authReq = req as AuthenticatedRequest;
		const { slugOrId } = await parseInput(
			courseSlugOrIdParamSchema,
			req.params,
		);
		const result = await CourseService.getCourseBySlugOrId(
			slugOrId,
			authReq.user,
		);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Course retrieved successfully",
			data: result,
		});
	},
);

const createCourseController = catchAsync(
	async (req: Request, res: Response) => {
		const actor = getActor(req);
		const result = await CourseService.createCourse(
			actor.id,
			req.body as CreateCourseInput,
		);

		sendResponse(res, {
			statusCode: httpStatus.CREATED,
			message: "Course created successfully",
			data: result,
		});
	},
);

const updateCourseController = catchAsync(
	async (req: Request, res: Response) => {
		const actor = getActor(req);
		const { courseId } = await parseInput(courseIdParamSchema, req.params);
		const result = await CourseService.updateCourse(
			courseId,
			actor,
			req.body as UpdateCourseInput,
		);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Course updated successfully",
			data: result,
		});
	},
);

const updateCourseStatusController = catchAsync(
	async (req: Request, res: Response) => {
		const actor = getActor(req);
		const { courseId } = await parseInput(courseIdParamSchema, req.params);
		const result = await CourseService.updateCourseStatus(
			courseId,
			actor,
			req.body as UpdateCourseStatusInput,
		);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Course status updated successfully",
			data: result,
		});
	},
);

const deleteCourseController = catchAsync(
	async (req: Request, res: Response) => {
		const actor = getActor(req);
		const { courseId } = await parseInput(courseIdParamSchema, req.params);
		const result = await CourseService.deleteCourse(courseId, actor);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: result.message,
			data: result.course,
		});
	},
);

export const CourseController = {
	listPublicCoursesController,
	listInstructorCoursesController,
	getCourseBySlugOrIdController,
	createCourseController,
	updateCourseController,
	updateCourseStatusController,
	deleteCourseController,
};
