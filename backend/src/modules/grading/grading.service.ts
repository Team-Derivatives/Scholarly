
import httpStatus from "http-status";
import { AppError } from "../../utils/AppError.js";
import { prisma } from "../../lib/prisma.js";
import { submission_status, notification_type } from "../../../generated/prisma/client.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import { LearningGapServices } from "../ai/learningGap.service.js";
import { NotificationService } from "../notification/notification.service.js";

import type {
	GradingQueueQueryInput,
	GradeSubmissionInput,
	GradeQuizAnswerInput,
} from "./grading.validation.js";

export const GradingService = {
	// Get Pending Assignment Submissions
	async getPendingSubmissions(query: GradingQueueQueryInput) {
		const { page, limit } = query;
		const skip = (page - 1) * limit;

		const where = {
			status: {
				in: [
					submission_status.SUBMITTED,
					submission_status.LATE,
				],
			},
			grades: { none: {} },
		};

		const [data, total] = await Promise.all([
			prisma.assignmentSubmission.findMany({
				where,
				skip,
				take: limit,
				orderBy: { submittedAt: "asc" },
				include: {
					student: {
						select: { id: true, name: true, email: true },
					},
					assignment: {
						select: {
							id: true,
							title: true,
							totalMarks: true,
							deadline: true,
						},
					},
				},
			}),
			prisma.assignmentSubmission.count({ where }),
		]);

		return {
			data,
			meta: {
				page,
				limit,
				total,
				totalPages: Math.ceil(total / limit),
			},
		};
	},

	// Grade Assignment Submission
	async gradeSubmission(
		submissionId: string,
		graderId: string,
		data: GradeSubmissionInput,
	) {
		const submission = await prisma.assignmentSubmission.findUnique({
			where: { id: submissionId },
			include: { assignment: true },
		});

		if (!submission) {
			throw new AppError(httpStatus.NOT_FOUND, "Submission not found");
		}

		if (
			data.marksObtained >
			Number(submission.assignment.totalMarks ?? 0)
		) {
			throw new AppError(
				httpStatus.BAD_REQUEST,
				"Marks cannot exceed assignment total marks",
			);
		}

		return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
			const existingGrade = await tx.grade.findFirst({
				where: { submissionId },
			});

			const grade = existingGrade
				? await tx.grade.update({
						where: { id: existingGrade.id },
						data: {
							marksObtained: data.marksObtained,
							feedback: data.feedback,
							gradedBy: graderId,
							isPublished: false,
						},
					})
				: await tx.grade.create({
						data: {
							studentId: submission.studentId,
							submissionId,
							marksObtained: data.marksObtained,
							feedback: data.feedback,
							gradedBy: graderId,
						},
					});

			await tx.assignmentSubmission.update({
				where: { id: submissionId },
				data: { status: submission_status.GRADED },
			});

			return grade;
		});
	},

	// Get Pending Quiz Attempts
	async getPendingQuizAttempts(query: GradingQueueQueryInput) {
		const { page, limit } = query;
		const skip = (page - 1) * limit;

		const where = {
			submittedAt: { not: null },
			isGraded: false,
		};

		const [data, total] = await Promise.all([
			prisma.quizAttempt.findMany({
				where,
				skip,
				take: limit,
				orderBy: { submittedAt: "asc" },
				include: {
					student: {
						select: { id: true, name: true, email: true },
					},
					quiz: {
						select: {
							id: true,
							title: true,
							totalMarks: true,
						},
					},
					answers: {
						where: {
							question: {
								questionType: {
									in: ["SHORT_ANSWER", "LONG_ANSWER"],
								},
							},
						},
						include: {
							question: true,
						},
					},
				},
			}),
			prisma.quizAttempt.count({ where }),
		]);

		return {
			data,
			meta: {
				page,
				limit,
				total,
				totalPages: Math.ceil(total / limit),
			},
		};
	},

	// Grade Written Quiz Answer
	async gradeQuizAnswer(
		attemptId: string,
		questionId: string,
		graderId: string,
		data: GradeQuizAnswerInput,
	) {
		const attempt = await prisma.quizAttempt.findUnique({
			where: { id: attemptId },
			include: {
				quiz: true,
				answers: {
					where: { questionId },
					include: { question: true },
				},
			},
		});

		if (!attempt || !attempt.submittedAt) {
			throw new AppError(
				httpStatus.NOT_FOUND,
				"Submitted quiz attempt not found",
			);
		}

		const answer = attempt.answers[0];

		if (!answer) {
			throw new AppError(
				httpStatus.NOT_FOUND,
				"Quiz answer not found",
			);
		}

		if (
			!["SHORT_ANSWER", "LONG_ANSWER"].includes(
				answer.question.questionType,
			)
		) {
			throw new AppError(
				httpStatus.BAD_REQUEST,
				"Only written answers can be manually graded",
			);
		}

		if (data.marksAwarded > Number(answer.question.marks)) {
			throw new AppError(
				httpStatus.BAD_REQUEST,
				"Marks cannot exceed question marks",
			);
		}

		return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
			await tx.quizAnswer.update({
				where: { id: answer.id },
				data: {
					marksAwarded: data.marksAwarded,
					isCorrect: data.marksAwarded > 0,
				},
			});

			const answers = await tx.quizAnswer.findMany({
				where: { attemptId },
				include: { question: true },
			});

			const allGraded = answers.every(
				(item) => item.marksAwarded !== null,
			);

			const totalScore = answers.reduce(
				(sum, item) => sum + Number(item.marksAwarded ?? 0),
				0,
			);

			if (allGraded) {
				await tx.quizAttempt.update({
					where: { id: attemptId },
					data: {
						score: totalScore,
						isGraded: true,
					},
				});

				const existingGrade = await tx.grade.findFirst({
					where: { quizAttemptId: attemptId },
				});

				if (existingGrade) {
					return tx.grade.update({
						where: { id: existingGrade.id },
						data: {
							marksObtained: totalScore,
							gradedBy: graderId,
							isPublished: false,
						},
					});
				}

				return tx.grade.create({
					data: {
						studentId: attempt.studentId,
						quizAttemptId: attemptId,
						marksObtained: totalScore,
						gradedBy: graderId,
					},
				});
			}

			return {
				message:
					"Answer graded successfully. Other answers are still pending.",
				marksAwarded: data.marksAwarded,
			};
		});
	},

	// Get Student Published Grades
	async getStudentGrades(
		studentId: string,
		query: GradingQueueQueryInput,
	) {
		const { page, limit } = query;
		const skip = (page - 1) * limit;

		const where = {
			studentId,
			isPublished: true,
		};

		const [data, total] = await Promise.all([
			prisma.grade.findMany({
				where,
				skip,
				take: limit,
				orderBy: { updatedAt: "desc" },
				include: {
					quizAttempt: {
						include: { quiz: true },
					},
					submission: {
						include: { assignment: true },
					},
					grader: {
						select: { id: true, name: true },
					},
				},
			}),
			prisma.grade.count({ where }),
		]);

		return {
			data,
			meta: {
				page,
				limit,
				total,
				totalPages: Math.ceil(total / limit),
			},
		};
	},

	// Publish or Unpublish Grade
	async publishGrade(gradeId: string, isPublished: boolean) {
		const grade = await prisma.grade.findUnique({
			where: { id: gradeId },
		});

		if (!grade) {
			throw new AppError(httpStatus.NOT_FOUND, "Grade not found");
		}

		const updated = await prisma.grade.update({
			where: { id: gradeId },
			data: { isPublished },
		});

		if (isPublished) {
			void NotificationService.createNotification({
				userId: updated.studentId,
				title: "Grade Published",
				message: "Your grade has been published.",
				type: notification_type.GRADE,
				socketEvent: "grade:published",
				socketData: { gradeId: updated.id, marksObtained: updated.marksObtained },
			}).catch((err) =>
				console.warn("Grading: notification emit skipped:", err instanceof Error ? err.message : err),
			);

			void LearningGapServices.detectLearningGapsForStudent(updated.studentId).catch(
				(err) =>
					console.warn("Grading: gap detection skipped:", err instanceof Error ? err.message : err),
			);
		}

		return updated;
	},
};
