
import httpStatus from "http-status";
import { AppError } from "../../utils/AppError.js";
import { prisma } from "../../lib/prisma.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import { LearningGapServices } from "../ai/learningGap.service.js";

import type {
	CreateQuizInput,
	UpdateQuizInput,
	CreateQuestionInput,
	UpdateQuestionInput,
	CreateQuestionOptionInput,
	UpdateQuestionOptionInput,
	StartQuizAttemptInput,
	SubmitQuizAttemptInput,
} from "./quiz.validation.js";

export const QuizService = {
	// Create Quiz
	async createQuiz(data: CreateQuizInput) {
		const lesson = await prisma.lesson.findUnique({
			where: { id: data.lessonId },
			select: { id: true },
		});

		if (!lesson) {
			throw new AppError(httpStatus.NOT_FOUND, "Lesson not found");
		}

		return prisma.quiz.create({
			data: {
				lessonId: data.lessonId,
				title: data.title,
				description: data.description,
				totalMarks: data.totalMarks,
				passingMarks: data.passingMarks,
				timeLimit: data.timeLimit,
			},
		});
	},

	// Get All Quizzes by Lesson
	async getQuizzesByLesson(
		lessonId: string,
		page: number,
		limit: number,
	) {
		const skip = (page - 1) * limit;

		const [quizzes, total] = await prisma.$transaction([
			prisma.quiz.findMany({
				where: { lessonId },
				skip,
				take: limit,
				orderBy: { createdAt: "desc" },
				include: {
					_count: {
						select: {
							questions: true,
							attempts: true,
						},
					},
				},
			}),
			prisma.quiz.count({
				where: { lessonId },
			}),
		]);

		return {
			meta: {
				page,
				limit,
				total,
				totalPages: Math.ceil(total / limit),
			},
			data: quizzes,
		};
	},

	// Get Single Quiz
	async getQuizById(
		quizId: string,
		showCorrectAnswers = false,
	) {
		const quiz = await prisma.quiz.findUnique({
			where: { id: quizId },
			include: {
				questions: {
					orderBy: { orderIndex: "asc" },
					include: {
						options: showCorrectAnswers
							? true
							: {
									select: {
										id: true,
										questionId: true,
										optionText: true,
									},
								},
					},
				},
			},
		});

		if (!quiz) {
			throw new AppError(httpStatus.NOT_FOUND, "Quiz not found");
		}

		return quiz;
	},

	// Update Quiz
	async updateQuiz(
		quizId: string,
		data: UpdateQuizInput,
	) {
		const quiz = await prisma.quiz.findUnique({
			where: { id: quizId },
			select: {
				id: true,
				totalMarks: true,
				passingMarks: true,
			},
		});

		if (!quiz) {
			throw new AppError(httpStatus.NOT_FOUND, "Quiz not found");
		}

		const totalMarks =
			data.totalMarks === undefined
				? quiz.totalMarks
				: data.totalMarks;

		const passingMarks =
			data.passingMarks === undefined
				? quiz.passingMarks
				: data.passingMarks;

		if (
			totalMarks !== null &&
			passingMarks !== null &&
			totalMarks !== undefined &&
			passingMarks !== undefined &&
			Number(passingMarks) > Number(totalMarks)
		) {
			throw new AppError(
				httpStatus.BAD_REQUEST,
				"Passing marks cannot exceed total marks",
			);
		}

		return prisma.quiz.update({
			where: { id: quizId },
			data,
		});
	},

	// Create Question with Options
	async createQuestion(
		quizId: string,
		data: CreateQuestionInput,
	) {
		const quiz = await prisma.quiz.findUnique({
			where: { id: quizId },
			select: { id: true },
		});

		if (!quiz) {
			throw new AppError(httpStatus.NOT_FOUND, "Quiz not found");
		}

		return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
			return tx.question.create({
				data: {
					quizId,
					questionText: data.questionText,
					questionType: data.questionType,
					marks: data.marks,
					orderIndex: data.orderIndex,
					options: {
						create: data.options?.map((option) => ({
							optionText: option.optionText,
							isCorrect: option.isCorrect,
						})),
					},
				},
				include: {
					options: true,
				},
			});
		});
	},

	// Update Question
	async updateQuestion(
		questionId: string,
		data: UpdateQuestionInput,
	) {
		const question = await prisma.question.findUnique({
			where: { id: questionId },
			select: { id: true },
		});

		if (!question) {
			throw new AppError(httpStatus.NOT_FOUND, "Question not found");
		}

		return prisma.question.update({
			where: { id: questionId },
			data,
			include: {
				options: true,
			},
		});
	},

	// Delete Question
	async deleteQuestion(questionId: string) {
		const question = await prisma.question.findUnique({
			where: { id: questionId },
			select: { id: true },
		});

		if (!question) {
			throw new AppError(httpStatus.NOT_FOUND, "Question not found");
		}

		return prisma.question.delete({
			where: { id: questionId },
		});
	},

	// Create Question Option
	async createQuestionOption(
		questionId: string,
		data: CreateQuestionOptionInput,
	) {
		const question = await prisma.question.findUnique({
			where: { id: questionId },
			include: { options: true },
		});

		if (!question) {
			throw new AppError(httpStatus.NOT_FOUND, "Question not found");
		}

		if (
			question.questionType === "SHORT_ANSWER" ||
			question.questionType === "LONG_ANSWER"
		) {
			throw new AppError(
				httpStatus.BAD_REQUEST,
				"Text questions cannot have options",
			);
		}

		const nextOptions = [...question.options, data];

		const correctCount = nextOptions.filter(
			(option) => option.isCorrect,
		).length;

		if (
			question.questionType === "TRUE_FALSE" &&
			nextOptions.length > 2
		) {
			throw new AppError(
				httpStatus.BAD_REQUEST,
				"TRUE_FALSE questions must have exactly 2 options",
			);
		}

		if (correctCount > 1) {
			throw new AppError(
				httpStatus.BAD_REQUEST,
				"Only one correct option is allowed",
			);
		}

		return prisma.questionOption.create({
			data: {
				questionId,
				optionText: data.optionText,
				isCorrect: data.isCorrect,
			},
		});
	},

	// Update Question Option
	async updateQuestionOption(
		optionId: string,
		data: UpdateQuestionOptionInput,
	) {
		const option = await prisma.questionOption.findUnique({
			where: { id: optionId },
			include: {
				question: {
					include: { options: true },
				},
			},
		});

		if (!option) {
			throw new AppError(
				httpStatus.NOT_FOUND,
				"Question option not found",
			);
		}

		const question = option.question;

		if (
			data.isCorrect === true &&
			(question.questionType === "MCQ" ||
				question.questionType === "TRUE_FALSE")
		) {
			return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
				await tx.questionOption.updateMany({
					where: {
						questionId: question.id,
						id: { not: optionId },
					},
					data: { isCorrect: false },
				});

				return tx.questionOption.update({
					where: { id: optionId },
					data,
				});
			});
		}

		return prisma.questionOption.update({
			where: { id: optionId },
			data,
		});
	},

	// Delete Question Option
	async deleteQuestionOption(optionId: string) {
		const option = await prisma.questionOption.findUnique({
			where: { id: optionId },
			include: {
				question: {
					include: { options: true },
				},
			},
		});

		if (!option) {
			throw new AppError(
				httpStatus.NOT_FOUND,
				"Question option not found",
			);
		}

		const question = option.question;

		if (
			question.questionType === "TRUE_FALSE" &&
			question.options.length <= 2
		) {
			throw new AppError(
				httpStatus.BAD_REQUEST,
				"TRUE_FALSE questions must have exactly 2 options",
			);
		}

		if (
			question.questionType === "MCQ" &&
			question.options.length <= 2
		) {
			throw new AppError(
				httpStatus.BAD_REQUEST,
				"MCQ questions must have at least 2 options",
			);
		}

		return prisma.questionOption.delete({
			where: { id: optionId },
		});
	},

	// Start Quiz Attempt
	async startQuizAttempt(
		studentId: string,
		data: StartQuizAttemptInput,
	) {
		const quiz = await prisma.quiz.findUnique({
			where: { id: data.quizId },
			include: {
				questions: {
					select: { id: true },
				},
			},
		});

		if (!quiz) {
			throw new AppError(httpStatus.NOT_FOUND, "Quiz not found");
		}

		if (quiz.questions.length === 0) {
			throw new AppError(
				httpStatus.BAD_REQUEST,
				"Quiz has no questions",
			);
		}

		return prisma.quizAttempt.create({
			data: {
				quizId: quiz.id,
				studentId,
			},
			select: {
				id: true,
				quizId: true,
				studentId: true,
				startedAt: true,
				submittedAt: true,
				isGraded: true,
			},
		});
	},

	// Submit Quiz Attempt & Auto Grade
	async submitQuizAttempt(
		attemptId: string,
		studentId: string,
		data: SubmitQuizAttemptInput,
	) {
		const attempt = await prisma.quizAttempt.findUnique({
			where: { id: attemptId },
			include: {
				quiz: {
					include: {
						questions: {
							include: {
								options: true,
							},
						},
					},
				},
			},
		});

		if (!attempt) {
			throw new AppError(
				httpStatus.NOT_FOUND,
				"Quiz attempt not found",
			);
		}

		if (attempt.studentId !== studentId) {
			throw new AppError(
				httpStatus.FORBIDDEN,
				"You are not allowed to submit this attempt",
			);
		}

		if (attempt.submittedAt) {
			throw new AppError(
				httpStatus.BAD_REQUEST,
				"Quiz attempt already submitted",
			);
		}

		// Check time limit
		if (attempt.quiz.timeLimit && attempt.startedAt) {
			const deadline =
				attempt.startedAt.getTime() +
				attempt.quiz.timeLimit * 60 * 1000;

			if (Date.now() > deadline) {
				throw new AppError(
					httpStatus.BAD_REQUEST,
					"Quiz time limit has expired",
				);
			}
		}

		type QuizQuestion = (typeof attempt.quiz.questions)[number];

		const questionMap = new Map<string, QuizQuestion>(
			attempt.quiz.questions.map(
				(question): [string, QuizQuestion] => [
					question.id,
					question,
				],
			),
		);

		const submittedQuestionIds = new Set<string>();

		for (const answer of data.answers) {
			if (submittedQuestionIds.has(answer.questionId)) {
				throw new AppError(
					httpStatus.BAD_REQUEST,
					"Duplicate question answers are not allowed",
				);
			}

			submittedQuestionIds.add(answer.questionId);

			const question = questionMap.get(answer.questionId);

			if (!question) {
				throw new AppError(
					httpStatus.BAD_REQUEST,
					"Invalid question ID for this quiz",
				);
			}

			if (
				question.questionType === "MCQ" ||
				question.questionType === "TRUE_FALSE"
			) {
				if (!answer.selectedOptionId || answer.answerText) {
					throw new AppError(
						httpStatus.BAD_REQUEST,
						"Objective questions require a selected option",
					);
				}

				const option = question.options.find(
					(item) => item.id === answer.selectedOptionId,
				);

				if (!option) {
					throw new AppError(
						httpStatus.BAD_REQUEST,
						"Invalid option for this question",
					);
				}
			} else if (answer.selectedOptionId) {
				throw new AppError(
					httpStatus.BAD_REQUEST,
					"Text questions cannot have selected options",
				);
			}
		}

		let totalScore = 0;
		let allQuestionsAutoGraded = true;

		const answerRecords = attempt.quiz.questions.map(
			(question) => {
				const submittedAnswer = data.answers.find(
					(answer) => answer.questionId === question.id,
				);

				const isObjective =
					question.questionType === "MCQ" ||
					question.questionType === "TRUE_FALSE";

				if (!isObjective) {
					allQuestionsAutoGraded = false;
				}

				const selectedOption = submittedAnswer?.selectedOptionId
					? question.options.find(
							(option) =>
								option.id === submittedAnswer.selectedOptionId,
						)
					: undefined;

				const isCorrect = isObjective
					? selectedOption?.isCorrect === true
					: null;

				const marksAwarded = isObjective
					? isCorrect
						? Number(question.marks)
						: 0
					: null;

				if (marksAwarded !== null) {
					totalScore += marksAwarded;
				}

				return {
					attemptId,
					questionId: question.id,
					selectedOptionId:
						submittedAnswer?.selectedOptionId ?? null,
					answerText: submittedAnswer?.answerText ?? null,
					isCorrect,
					marksAwarded,
				};
			},
		);

		const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
			await tx.quizAnswer.createMany({
				data: answerRecords,
			});

			const updatedAttempt = await tx.quizAttempt.update({
				where: { id: attemptId },
				data: {
					score: totalScore,
					submittedAt: new Date(),
					isGraded: allQuestionsAutoGraded,
				},
				select: {
					id: true,
					quizId: true,
					studentId: true,
					score: true,
					startedAt: true,
					submittedAt: true,
					isGraded: true,
				},
			});

			// Create Grade only when all questions are auto-graded
			if (allQuestionsAutoGraded) {
				await tx.grade.create({
					data: {
						studentId,
						quizAttemptId: attemptId,
						marksObtained: totalScore,
						isPublished: false,
					},
				});
			}

			return {
				attempt: updatedAttempt,
				autoGraded: allQuestionsAutoGraded,
				message: allQuestionsAutoGraded
					? "Quiz submitted and automatically graded"
					: "Quiz submitted. Text answers are pending manual grading",
			};
		});

		if (allQuestionsAutoGraded) {
			void LearningGapServices.detectLearningGapsForStudent(studentId).catch(
				(err) =>
					console.warn("Quiz: gap detection skipped:", err instanceof Error ? err.message : err),
			);
		}

		return result;
	},

	// Delete Quiz
	async deleteQuiz(quizId: string) {
		const quiz = await prisma.quiz.findUnique({
			where: { id: quizId },
			select: { id: true },
		});

		if (!quiz) {
			throw new AppError(httpStatus.NOT_FOUND, "Quiz not found");
		}

		return prisma.quiz.delete({
			where: { id: quizId },
		});
	},
};
