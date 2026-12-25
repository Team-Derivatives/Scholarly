
import httpStatus from "http-status";
import { notification_type } from "../../../generated/prisma/enums.js";
import { AppError } from "../../utils/AppError.js";
import { prisma } from "../../lib/prisma.js";
import { NotificationService } from "../notification/notification.service.js";

import type {
	CreateAssignmentInput,
	UpdateAssignmentInput,
	CreateSubmissionInput,
	UpdateSubmissionInput,
} from "./assignment.validation.js";

export const AssignmentService = {
	// Create Assignment
	async createAssignment(data: CreateAssignmentInput) {
		const lesson = await prisma.lesson.findUnique({
			where: { id: data.lessonId },
			select: { id: true },
		});

		if (!lesson) {
			throw new AppError(httpStatus.NOT_FOUND, "Lesson not found");
		}

		if (data.deadline && data.deadline <= new Date()) {
			throw new AppError(
				httpStatus.BAD_REQUEST,
				"Assignment deadline must be in the future",
			);
		}

		return prisma.assignment.create({
			data: {
				lessonId: data.lessonId,
				title: data.title,
				description: data.description,
				totalMarks: data.totalMarks,
				deadline: data.deadline,
			},
		});
	},

	// Get Assignments by Lesson
	async getAssignmentsByLesson(
		lessonId: string,
		page: number,
		limit: number,
	) {
		const lesson = await prisma.lesson.findUnique({
			where: { id: lessonId },
			select: { id: true },
		});

		if (!lesson) {
			throw new AppError(httpStatus.NOT_FOUND, "Lesson not found");
		}

		const skip = (page - 1) * limit;

		const [assignments, total] = await prisma.$transaction([
			prisma.assignment.findMany({
				where: { lessonId },
				skip,
				take: limit,
				orderBy: { createdAt: "desc" },
				include: {
					_count: {
						select: { submissions: true },
					},
				},
			}),
			prisma.assignment.count({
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
			data: assignments,
		};
	},

	// Get Assignment by ID
	async getAssignmentById(assignmentId: string) {
		const assignment = await prisma.assignment.findUnique({
			where: { id: assignmentId },
			include: {
				_count: {
					select: { submissions: true },
				},
			},
		});

		if (!assignment) {
			throw new AppError(
				httpStatus.NOT_FOUND,
				"Assignment not found",
			);
		}

		return assignment;
	},

	// Update Assignment
	async updateAssignment(
		assignmentId: string,
		data: UpdateAssignmentInput,
	) {
		const assignment = await prisma.assignment.findUnique({
			where: { id: assignmentId },
			select: { id: true },
		});

		if (!assignment) {
			throw new AppError(
				httpStatus.NOT_FOUND,
				"Assignment not found",
			);
		}

		if (data.deadline && data.deadline <= new Date()) {
			throw new AppError(
				httpStatus.BAD_REQUEST,
				"Assignment deadline must be in the future",
			);
		}

		return prisma.assignment.update({
			where: { id: assignmentId },
			data,
		});
	},

	// Delete Assignment
	async deleteAssignment(assignmentId: string) {
		const assignment = await prisma.assignment.findUnique({
			where: { id: assignmentId },
			select: { id: true },
		});

		if (!assignment) {
			throw new AppError(
				httpStatus.NOT_FOUND,
				"Assignment not found",
			);
		}

		return prisma.assignment.delete({
			where: { id: assignmentId },
		});
	},

	// Submit Assignment
	async createSubmission(
		assignmentId: string,
		studentId: string,
		data: CreateSubmissionInput,
	) {
		const assignment = await prisma.assignment.findUnique({
			where: { id: assignmentId },
			select: {
				id: true,
				title: true,
				deadline: true,
				lesson: {
					select: {
						module: {
							select: { course: { select: { instructorId: true } } },
						},
					},
				},
			},
		});

		if (!assignment) {
			throw new AppError(
				httpStatus.NOT_FOUND,
				"Assignment not found",
			);
		}

		const existingSubmission =
			await prisma.assignmentSubmission.findUnique({
				where: {
					assignmentId_studentId: {
						assignmentId,
						studentId,
					},
				},
			});

		if (existingSubmission) {
			throw new AppError(
				httpStatus.CONFLICT,
				"You have already submitted this assignment",
			);
		}

		const isLate =
			assignment.deadline !== null &&
			new Date() > assignment.deadline;

		const submission = await prisma.assignmentSubmission.create({
			data: {
				assignmentId,
				studentId,
				submissionText: data.submissionText,
				fileUrl: data.fileUrl,
				status: isLate ? "LATE" : "SUBMITTED",
			},
		});

		void NotificationService.createNotification({
			userId: assignment.lesson.module.course.instructorId,
			title: "New Assignment Submission",
			message: `A student submitted "${assignment.title}".`,
			type: notification_type.ASSIGNMENT,
			socketEvent: "submission:new",
			socketData: { submissionId: submission.id, assignmentId, studentId },
		}).catch((err) =>
			console.warn("Assignment: notification emit skipped:", err instanceof Error ? err.message : err),
		);

		return submission;
	},

	// Update Assignment Submission
	async updateSubmission(
		submissionId: string,
		studentId: string,
		data: UpdateSubmissionInput,
	) {
		const submission =
			await prisma.assignmentSubmission.findUnique({
				where: { id: submissionId },
			});

		if (!submission) {
			throw new AppError(
				httpStatus.NOT_FOUND,
				"Submission not found",
			);
		}

		if (submission.studentId !== studentId) {
			throw new AppError(
				httpStatus.FORBIDDEN,
				"You cannot update another student's submission",
			);
		}

		if (submission.status === "GRADED") {
			throw new AppError(
				httpStatus.BAD_REQUEST,
				"Graded submissions cannot be updated",
			);
		}

		const assignment = await prisma.assignment.findUnique({
			where: { id: submission.assignmentId },
			select: { deadline: true },
		});

		const isLate =
			submission.status === "LATE" ||
			(assignment?.deadline !== null &&
				assignment?.deadline !== undefined &&
				new Date() > assignment.deadline);

		return prisma.assignmentSubmission.update({
			where: { id: submissionId },
			data: {
				submissionText: data.submissionText,
				fileUrl: data.fileUrl,
				status: isLate ? "LATE" : "SUBMITTED",
			},
		});
	},

	// Get Student's Submissions
	async getStudentSubmissions(
		studentId: string,
		page: number,
		limit: number,
	) {
		const skip = (page - 1) * limit;

		const [submissions, total] = await prisma.$transaction([
			prisma.assignmentSubmission.findMany({
				where: { studentId },
				skip,
				take: limit,
				orderBy: { submittedAt: "desc" },
				include: {
					assignment: {
						select: {
							id: true,
							title: true,
							totalMarks: true,
							deadline: true,
							lessonId: true,
						},
					},
				},
			}),
			prisma.assignmentSubmission.count({
				where: { studentId },
			}),
		]);

		return {
			meta: {
				page,
				limit,
				total,
				totalPages: Math.ceil(total / limit),
			},
			data: submissions,
		};
	},
};
