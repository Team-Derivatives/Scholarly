import type { Request, Response } from "express";
import httpStatus from "http-status";
import type { z } from "zod";
import { AppError } from "../../app/utils/AppError.js";
import { catchAsync } from "../../app/utils/catchAsync.js";
import { sendResponse } from "../../app/utils/sendResponse.js";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { AttendanceService } from "./attendance.service.js";
import {
	courseIdParamSchema,
	type CreateAttendanceSessionInput,
	listAttendanceSessionsQuerySchema,
	recordIdParamSchema,
	sessionIdParamSchema,
	type UpdateAttendanceRecordInput,
} from "./attendance.validation.js";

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

const createAttendanceSessionController = catchAsync(
	async (req: Request, res: Response) => {
		const actor = getActor(req);
		const { courseId } = await parseInput(courseIdParamSchema, req.params);
		const result = await AttendanceService.createAttendanceSession(
			courseId,
			actor,
			req.body as CreateAttendanceSessionInput,
		);

		sendResponse(res, {
			statusCode: httpStatus.CREATED,
			message: "Attendance session created successfully",
			data: result,
		});
	},
);

const listCourseAttendanceSessionsController = catchAsync(
	async (req: Request, res: Response) => {
		const actor = getActor(req);
		const { courseId } = await parseInput(courseIdParamSchema, req.params);
		const query = await parseInput(
			listAttendanceSessionsQuerySchema,
			req.query,
		);
		const result = await AttendanceService.listCourseAttendanceSessions(
			courseId,
			actor,
			query,
		);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Attendance sessions retrieved successfully",
			data: result.data,
			meta: result.meta,
		});
	},
);

const getAttendanceSessionByIdController = catchAsync(
	async (req: Request, res: Response) => {
		const actor = getActor(req);
		const { sessionId } = await parseInput(sessionIdParamSchema, req.params);
		const result = await AttendanceService.getAttendanceSessionById(
			sessionId,
			actor,
		);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Attendance session retrieved successfully",
			data: result,
		});
	},
);

const getMyCourseAttendanceController = catchAsync(
	async (req: Request, res: Response) => {
		const actor = getActor(req);
		const { courseId } = await parseInput(courseIdParamSchema, req.params);
		const result = await AttendanceService.getMyCourseAttendance(
			courseId,
			actor.id,
		);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Attendance records retrieved successfully",
			data: result,
		});
	},
);

const updateAttendanceRecordController = catchAsync(
	async (req: Request, res: Response) => {
		const actor = getActor(req);
		const { recordId } = await parseInput(recordIdParamSchema, req.params);
		const result = await AttendanceService.updateAttendanceRecord(
			recordId,
			actor,
			req.body as UpdateAttendanceRecordInput,
		);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Attendance record updated successfully",
			data: result,
		});
	},
);

const deleteAttendanceSessionController = catchAsync(
	async (req: Request, res: Response) => {
		const actor = getActor(req);
		const { sessionId } = await parseInput(sessionIdParamSchema, req.params);
		const result = await AttendanceService.deleteAttendanceSession(
			sessionId,
			actor,
		);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Attendance session deleted successfully",
			data: result,
		});
	},
);

export const AttendanceController = {
	createAttendanceSessionController,
	listCourseAttendanceSessionsController,
	getAttendanceSessionByIdController,
	getMyCourseAttendanceController,
	updateAttendanceRecordController,
	deleteAttendanceSessionController,
};
