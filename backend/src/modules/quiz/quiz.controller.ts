
import { Request, Response } from "express";
import httpStatus from "http-status";
import { z } from "zod";

import { AppError } from "../../app/utils/AppError.js";
import { catchAsync } from "../../app/utils/catchAsync.js";
import { sendResponse } from "../../app/utils/sendResponse.js";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";

import {
	quizIdParamSchema,
	lessonIdParamSchema,
	listQuizzesQuerySchema,
	createQuizSchema,
	updateQuizSchema,
	createQuestionSchema,
	questionIdParamSchema,
	updateQuestionSchema,
	optionIdParamSchema,
	createQuestionOptionSchema,
	updateQuestionOptionSchema,
	attemptIdParamSchema,
startQuizAttemptSchema,
submitQuizAttemptSchema,
} from "./quiz.validation.js";

import { QuizService } from "./quiz.service.js";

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

export const QuizController = {
	// Create Quiz
	createQuizController: catchAsync(
		async (req: Request, res: Response) => {
			const data = await parseInput(createQuizSchema, req.body);
			const result = await QuizService.createQuiz(data);

			sendResponse(res, {
				statusCode: httpStatus.CREATED,
				message: "Quiz created successfully",
				data: result,
			});
		},
	),

	// Get Quizzes by Lesson
	getQuizzesByLessonController: catchAsync(
		async (req: Request, res: Response) => {
			const { lessonId } = await parseInput(
				lessonIdParamSchema,
				req.params,
			);

			const query = await parseInput(
				listQuizzesQuerySchema,
				req.query,
			);

			const result = await QuizService.getQuizzesByLesson(
				lessonId,
				query.page,
				query.limit,
			);

			sendResponse(res, {
				statusCode: httpStatus.OK,
				message: "Quizzes retrieved successfully",
				data: result.data,
				meta: result.meta,
			});
		},
	),

	// Get Single Quiz
	getQuizByIdController: catchAsync(
		async (req: Request, res: Response) => {
			const { quizId } = await parseInput(
				quizIdParamSchema,
				req.params,
			);

			const actor = getActor(req);

			const showCorrectAnswers =
				actor.role === "ADMIN" ||
				actor.role === "INSTRUCTOR";

			const result = await QuizService.getQuizById(
				quizId,
				showCorrectAnswers,
			);

			sendResponse(res, {
				statusCode: httpStatus.OK,
				message: "Quiz retrieved successfully",
				data: result,
			});
		},
	),

	// Update Quiz
	updateQuizController: catchAsync(
		async (req: Request, res: Response) => {
			const { quizId } = await parseInput(
				quizIdParamSchema,
				req.params,
			);

			const data = await parseInput(
				updateQuizSchema,
				req.body,
			);

			const result = await QuizService.updateQuiz(
				quizId,
				data,
			);

			sendResponse(res, {
				statusCode: httpStatus.OK,
				message: "Quiz updated successfully",
				data: result,
			});
		},
	),

	// Create Question
	createQuestionController: catchAsync(
		async (req: Request, res: Response) => {
			const { quizId } = await parseInput(
				quizIdParamSchema,
				req.params,
			);

			const data = await parseInput(
				createQuestionSchema,
				req.body,
			);

			const result = await QuizService.createQuestion(
				quizId,
				data,
			);

			sendResponse(res, {
				statusCode: httpStatus.CREATED,
				message: "Question created successfully",
				data: result,
			});
		},
	),

	// Update Question
	updateQuestionController: catchAsync(
		async (req: Request, res: Response) => {
			const { questionId } = await parseInput(
				questionIdParamSchema,
				req.params,
			);

			const data = await parseInput(
				updateQuestionSchema,
				req.body,
			);

			const result = await QuizService.updateQuestion(
				questionId,
				data,
			);

			sendResponse(res, {
				statusCode: httpStatus.OK,
				message: "Question updated successfully",
				data: result,
			});
		},
	),

	// Delete Question
	deleteQuestionController: catchAsync(
		async (req: Request, res: Response) => {
			const { questionId } = await parseInput(
				questionIdParamSchema,
				req.params,
			);

			await QuizService.deleteQuestion(questionId);

			sendResponse(res, {
				statusCode: httpStatus.OK,
				message: "Question deleted successfully",
				data: null,
			});
		},
	),

	// Create Question Option
	createQuestionOptionController: catchAsync(
		async (req: Request, res: Response) => {
			const { questionId } = await parseInput(
				questionIdParamSchema,
				req.params,
			);

			const data = await parseInput(
				createQuestionOptionSchema,
				req.body,
			);

			const result = await QuizService.createQuestionOption(
				questionId,
				data,
			);

			sendResponse(res, {
				statusCode: httpStatus.CREATED,
				message: "Question option created successfully",
				data: result,
			});
		},
	),

	// Update Question Option
	updateQuestionOptionController: catchAsync(
		async (req: Request, res: Response) => {
			const { optionId } = await parseInput(
				optionIdParamSchema,
				req.params,
			);

			const data = await parseInput(
				updateQuestionOptionSchema,
				req.body,
			);

			const result = await QuizService.updateQuestionOption(
				optionId,
				data,
			);

			sendResponse(res, {
				statusCode: httpStatus.OK,
				message: "Question option updated successfully",
				data: result,
			});
		},
	),

	// Delete Question Option
	deleteQuestionOptionController: catchAsync(
		async (req: Request, res: Response) => {
			const { optionId } = await parseInput(
				optionIdParamSchema,
				req.params,
			);

			await QuizService.deleteQuestionOption(optionId);

			sendResponse(res, {
				statusCode: httpStatus.OK,
				message: "Question option deleted successfully",
				data: null,
			});
		},
	),

	// Start Quiz Attempt
	startQuizAttemptController: catchAsync(
		async (req: Request, res: Response) => {
			const actor = getActor(req);

			if (actor.role !== "STUDENT") {
				throw new AppError(
					httpStatus.FORBIDDEN,
					"Only students can start quiz attempts",
				);
			}

			const data = await parseInput(
				startQuizAttemptSchema,
				req.body,
			);

			const result = await QuizService.startQuizAttempt(
				actor.id,
				data,
			);

			sendResponse(res, {
				statusCode: httpStatus.CREATED,
				message: "Quiz attempt started successfully",
				data: result,
			});
		},
	),

	// Submit Quiz Attempt
	submitQuizAttemptController: catchAsync(
		async (req: Request, res: Response) => {
			const actor = getActor(req);

			if (actor.role !== "STUDENT") {
				throw new AppError(
					httpStatus.FORBIDDEN,
					"Only students can submit quiz attempts",
				);
			}

			const { attemptId } = await parseInput(
				attemptIdParamSchema,
				req.params,
			);

			const data = await parseInput(
				submitQuizAttemptSchema,
				req.body,
			);

			const result = await QuizService.submitQuizAttempt(
				attemptId,
				actor.id,
				data,
			);

			sendResponse(res, {
				statusCode: httpStatus.OK,
				message: "Quiz submitted successfully",
				data: result,
			});
		},
	),

	// Delete Quiz
	deleteQuizController: catchAsync(
		async (req: Request, res: Response) => {
			const { quizId } = await parseInput(
				quizIdParamSchema,
				req.params,
			);

			await QuizService.deleteQuiz(quizId);

			sendResponse(res, {
				statusCode: httpStatus.OK,
				message: "Quiz deleted successfully",
				data: null,
			});
		},
	),
};
