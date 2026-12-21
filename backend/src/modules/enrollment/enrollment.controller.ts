import type { Request, Response } from "express";
import httpStatus from "http-status";
import type { z } from "zod";
import { AppError } from "../../app/utils/AppError.js";
import { catchAsync } from "../../app/utils/catchAsync.js";
import { sendResponse } from "../../app/utils/sendResponse.js";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { EnrollmentService } from "./enrollment.service.js";
import {
	courseEnrollmentsQuerySchema,
	courseIdParamSchema,
	enrollmentIdParamSchema,
	type FreeEnrollInput,
	myEnrollmentsQuerySchema,
	type UpdateEnrollmentStatusInput,
} from "./enrollment.validation.js";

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

const enrollFreeController = catchAsync(async (req: Request, res: Response) => {
	const actor = getActor(req);
	const { courseId } = req.body as FreeEnrollInput;
	const result = await EnrollmentService.enrollFree(actor.id, courseId);

	sendResponse(res, {
		statusCode: httpStatus.CREATED,
		message: "Enrolled in free course successfully",
		data: result,
	});
});

const getMyEnrollmentsController = catchAsync(
	async (req: Request, res: Response) => {
		const actor = getActor(req);
		const query = await parseInput(myEnrollmentsQuerySchema, req.query);
		const result = await EnrollmentService.getMyEnrollments(actor.id, query);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Enrollments retrieved successfully",
			data: result,
		});
	},
);

const getCourseEnrollmentsController = catchAsync(
	async (req: Request, res: Response) => {
		const actor = getActor(req);
		const { courseId } = await parseInput(courseIdParamSchema, req.params);
		const query = await parseInput(courseEnrollmentsQuerySchema, req.query);
		const result = await EnrollmentService.getCourseEnrollments(
			courseId,
			actor,
			query,
		);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Course enrollments retrieved successfully",
			data: result.data,
			meta: result.meta,
		});
	},
);

const updateEnrollmentStatusController = catchAsync(
	async (req: Request, res: Response) => {
		const actor = getActor(req);
		const { enrollmentId } = await parseInput(
			enrollmentIdParamSchema,
			req.params,
		);
		const result = await EnrollmentService.updateEnrollmentStatus(
			enrollmentId,
			actor,
			req.body as UpdateEnrollmentStatusInput,
		);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Enrollment status updated successfully",
			data: result,
		});
	},
);

const cancelEnrollmentController = catchAsync(
	async (req: Request, res: Response) => {
		const actor = getActor(req);
		const { enrollmentId } = await parseInput(
			enrollmentIdParamSchema,
			req.params,
		);
		const result = await EnrollmentService.cancelEnrollment(enrollmentId, actor);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Enrollment cancelled successfully",
			data: result,
		});
	},
);

export const EnrollmentController = {
	enrollFreeController,
	getMyEnrollmentsController,
	getCourseEnrollmentsController,
	updateEnrollmentStatusController,
	cancelEnrollmentController,
};
