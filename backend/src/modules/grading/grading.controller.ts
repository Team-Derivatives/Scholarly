
import type { Request, Response } from "express";
import httpStatus from "http-status";
import { z } from "zod";
import { AppError } from "../../app/utils/AppError.js";
import { catchAsync } from "../../app/utils/catchAsync.js";
import { sendResponse } from "../../app/utils/sendResponse.js";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { GradingService } from "./grading.service.js";
import {
	gradingQueueQuerySchema,
	gradeSubmissionSchema,
	gradeQuizAnswerSchema,
	publishGradeSchema,
} from "./grading.validation.js";

const parseInput = async <T>(
	schema: z.ZodType<T>,
	data: unknown,
): Promise<T> => {
	const result = await schema.safeParseAsync(data);

	if (!result.success) {
		throw new AppError(
			httpStatus.BAD_REQUEST,
			z.prettifyError(result.error),
		);
	}

	return result.data;
};

const getActor = (req: Request) => {
	const user = (req as AuthenticatedRequest).user;

	if (!user?.id || !user?.role) {
		throw new AppError(httpStatus.UNAUTHORIZED, "Unauthorized");
	}

	return user;
};

export const GradingController = {
	// Get Pending Assignment Submissions
	getPendingSubmissionsController: catchAsync(
		async (req: Request, res: Response) => {
			const query = await parseInput(
				gradingQueueQuerySchema,
				req.query,
			);

			const result =
				await GradingService.getPendingSubmissions(query);

			sendResponse(res, {
				statusCode: httpStatus.OK,
				message: "Pending submissions retrieved successfully",
				meta: result.meta,
				data: result.data,
			});
		},
	),

	// Grade Assignment Submission
	gradeSubmissionController: catchAsync(
		async (req: Request, res: Response) => {
			const submissionId = String(req.params.submissionId);
			const actor = getActor(req);

			const data = await parseInput(
				gradeSubmissionSchema,
				req.body,
			);

			const result = await GradingService.gradeSubmission(
				submissionId,
				actor.id,
				data,
			);

			sendResponse(res, {
				statusCode: httpStatus.OK,
				message: "Assignment graded successfully",
				data: result,
			});
		},
	),

	// Get Pending Quiz Attempts
	getPendingQuizAttemptsController: catchAsync(
		async (req: Request, res: Response) => {
			const query = await parseInput(
				gradingQueueQuerySchema,
				req.query,
			);

			const result =
				await GradingService.getPendingQuizAttempts(query);

			sendResponse(res, {
				statusCode: httpStatus.OK,
				message: "Pending quiz attempts retrieved successfully",
				meta: result.meta,
				data: result.data,
			});
		},
	),

	// Grade Written Quiz Answer
	gradeQuizAnswerController: catchAsync(
		async (req: Request, res: Response) => {
			const attemptId = String(req.params.attemptId);
			const questionId = String(req.params.questionId);
			const actor = getActor(req);

			const data = await parseInput(
				gradeQuizAnswerSchema,
				req.body,
			);

			const result = await GradingService.gradeQuizAnswer(
				attemptId,
				questionId,
				actor.id,
				data,
			);

			sendResponse(res, {
				statusCode: httpStatus.OK,
				message: "Quiz answer graded successfully",
				data: result,
			});
		},
	),

	// Get Student Published Grades
	getStudentGradesController: catchAsync(
		async (req: Request, res: Response) => {
			const actor = getActor(req);

			const query = await parseInput(
				gradingQueueQuerySchema,
				req.query,
			);

			const result = await GradingService.getStudentGrades(
				actor.id,
				query,
			);

			sendResponse(res, {
				statusCode: httpStatus.OK,
				message: "Your published grades retrieved successfully",
				meta: result.meta,
				data: result.data,
			});
		},
	),

	// Publish or Unpublish Grade
	publishGradeController: catchAsync(
		async (req: Request, res: Response) => {
			const gradeId = String(req.params.gradeId);
			const actor = getActor(req);

			const data = await parseInput(
				publishGradeSchema,
				req.body,
			);

			const result = await GradingService.publishGrade(
				gradeId,
				data.isPublished,
			);

			sendResponse(res, {
				statusCode: httpStatus.OK,
				message: data.isPublished
					? "Grade published successfully"
					: "Grade unpublished successfully",
				data: result,
			});
		},
	),
};
