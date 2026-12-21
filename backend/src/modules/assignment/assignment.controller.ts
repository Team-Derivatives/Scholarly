
import { Request, Response } from "express";
import httpStatus from "http-status";
import { z } from "zod";

import { AppError } from "../../app/utils/AppError.js";
import { catchAsync } from "../../app/utils/catchAsync.js";
import { sendResponse } from "../../app/utils/sendResponse.js";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";

import {
	assignmentIdParamSchema,
	lessonIdParamSchema,
	submissionIdParamSchema,
	listAssignmentsQuerySchema,
	createAssignmentSchema,
	updateAssignmentSchema,
	createSubmissionSchema,
	updateSubmissionSchema,
} from "./assignment.validation.js";

import { AssignmentService } from "./assignment.service.js";

const parseInput = async <T>(
	schema: z.ZodType<T>,
	data: unknown,
): Promise<T> => {
	const result = await schema.safeParseAsync(data);

	if (!result.success) {
		const formattedErrors = result.error.issues.map((issue) => ({
			field: issue.path.join("."),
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
	const user = (req as AuthenticatedRequest).user;

	if (!user?.id || !user?.role) {
		throw new AppError(
			httpStatus.UNAUTHORIZED,
			"Unauthorized",
		);
	}

	return user;
};

export const AssignmentController = {
	// Create Assignment
	createAssignmentController: catchAsync(
		async (req: Request, res: Response) => {
			const data = await parseInput(
				createAssignmentSchema,
				req.body,
			);

			const result = await AssignmentService.createAssignment(data);

			sendResponse(res, {
				statusCode: httpStatus.CREATED,
				message: "Assignment created successfully",
				data: result,
			});
		},
	),

	// Get Assignments by Lesson
	getAssignmentsByLessonController: catchAsync(
		async (req: Request, res: Response) => {
			const { lessonId } = await parseInput(
				lessonIdParamSchema,
				req.params,
			);

			const query = await parseInput(
				listAssignmentsQuerySchema,
				req.query,
			);

			const result =
				await AssignmentService.getAssignmentsByLesson(
					lessonId,
					query.page,
					query.limit,
				);

			sendResponse(res, {
				statusCode: httpStatus.OK,
				message: "Assignments retrieved successfully",
				data: result.data,
				meta: result.meta,
			});
		},
	),

	// Get Assignment by ID
	getAssignmentByIdController: catchAsync(
		async (req: Request, res: Response) => {
			const { assignmentId } = await parseInput(
				assignmentIdParamSchema,
				req.params,
			);

			const result =
				await AssignmentService.getAssignmentById(assignmentId);

			sendResponse(res, {
				statusCode: httpStatus.OK,
				message: "Assignment retrieved successfully",
				data: result,
			});
		},
	),

	// Update Assignment
	updateAssignmentController: catchAsync(
		async (req: Request, res: Response) => {
			const { assignmentId } = await parseInput(
				assignmentIdParamSchema,
				req.params,
			);

			const data = await parseInput(
				updateAssignmentSchema,
				req.body,
			);

			const result = await AssignmentService.updateAssignment(
				assignmentId,
				data,
			);

			sendResponse(res, {
				statusCode: httpStatus.OK,
				message: "Assignment updated successfully",
				data: result,
			});
		},
	),

	// Delete Assignment
	deleteAssignmentController: catchAsync(
		async (req: Request, res: Response) => {
			const { assignmentId } = await parseInput(
				assignmentIdParamSchema,
				req.params,
			);

			await AssignmentService.deleteAssignment(assignmentId);

			sendResponse(res, {
				statusCode: httpStatus.OK,
				message: "Assignment deleted successfully",
				data: null,
			});
		},
	),

	// Create Assignment Submission
	createSubmissionController: catchAsync(
		async (req: Request, res: Response) => {
			const actor = getActor(req);

			if (actor.role !== "STUDENT") {
				throw new AppError(
					httpStatus.FORBIDDEN,
					"Only students can submit assignments",
				);
			}

			const { assignmentId } = await parseInput(
				assignmentIdParamSchema,
				req.params,
			);

			const data = await parseInput(
				createSubmissionSchema,
				req.body,
			);

			const result = await AssignmentService.createSubmission(
				assignmentId,
				actor.id,
				data,
			);

			sendResponse(res, {
				statusCode: httpStatus.CREATED,
				message: "Assignment submitted successfully",
				data: result,
			});
		},
	),

	// Update Assignment Submission
	updateSubmissionController: catchAsync(
		async (req: Request, res: Response) => {
			const actor = getActor(req);

			if (actor.role !== "STUDENT") {
				throw new AppError(
					httpStatus.FORBIDDEN,
					"Only students can update submissions",
				);
			}

			const { submissionId } = await parseInput(
				submissionIdParamSchema,
				req.params,
			);

			const data = await parseInput(
				updateSubmissionSchema,
				req.body,
			);

			const result = await AssignmentService.updateSubmission(
				submissionId,
				actor.id,
				data,
			);

			sendResponse(res, {
				statusCode: httpStatus.OK,
				message: "Assignment submission updated successfully",
				data: result,
			});
		},
	),

	// Get Student's Submissions
	getStudentSubmissionsController: catchAsync(
		async (req: Request, res: Response) => {
			const actor = getActor(req);

			if (actor.role !== "STUDENT") {
				throw new AppError(
					httpStatus.FORBIDDEN,
					"Only students can view their submissions",
				);
			}

			const query = await parseInput(
				listAssignmentsQuerySchema,
				req.query,
			);

			const result = await AssignmentService.getStudentSubmissions(
				actor.id,
				query.page,
				query.limit,
			);

			sendResponse(res, {
				statusCode: httpStatus.OK,
				message: "Student submissions retrieved successfully",
				data: result.data,
				meta: result.meta,
			});
		},
	),
};
