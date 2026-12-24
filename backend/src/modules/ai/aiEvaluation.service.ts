import { ChatPromptTemplate } from "@langchain/core/prompts";
import httpStatus from "http-status";
import {
  ai_evaluation_status,
  notification_type,
  submission_status,
  user_role,
} from "../../../generated/prisma/enums.js";
import { invokeChatWithMeta } from "../../lib/llm.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { NotificationService } from "../notification/notification.service.js";
import type {
  IAuthUser,
  ICreateAIEvaluationPayload,
  IListAIEvaluationsQuery,
  IReviewAIEvaluationPayload,
} from "./ai.interface.js";
import { LearningGapServices } from "./learningGap.service.js";

const evaluationPrompt = ChatPromptTemplate.fromMessages([
  [
    "system",
    [
      "You are an objective grading assistant.",
      'Return ONLY valid JSON in the shape: {{"suggestedScore": number, "feedback": string}}.',
      "Do not include extra prose outside the JSON object.",
    ].join(" "),
  ],
  [
    "human",
    "Question:\n{question}\n\nMax Score: {maxScore}\nRubric:\n{rubric}\n\nStudent Answer:\n{answer}",
  ],
]);

const evaluationInclude = {
  student: { select: { id: true, name: true, email: true } },
  submission: {
    select: {
      id: true,
      assignment: {
        select: {
          title: true,
          totalMarks: true,
          lesson: {
            select: {
              module: {
                select: {
                  course: { select: { id: true, title: true, instructorId: true } },
                },
              },
            },
          },
        },
      },
    },
  },
  attempt: {
    select: {
      id: true,
      quiz: {
        select: {
          title: true,
          totalMarks: true,
          lesson: {
            select: {
              module: {
                select: {
                  course: { select: { id: true, title: true, instructorId: true } },
                },
              },
            },
          },
        },
      },
    },
  },
} as const;

type TEvaluationWithRelations = {
  suggestedScore: { toString(): string } | number | null;
  submission?: {
    assignment: {
      title: string;
      lesson: { module: { course: { title: string; instructorId: string } } };
    };
  } | null;
  attempt?: {
    quiz: {
      title: string;
      lesson: { module: { course: { title: string; instructorId: string } } };
    };
  } | null;
};

const formatEvaluation = <T extends TEvaluationWithRelations>(row: T) => {
  const score =
    row.suggestedScore !== null && row.suggestedScore !== undefined
      ? Number(row.suggestedScore)
      : null;
  return {
    ...row,
    suggestedScore: score,
    finalScore: score,
    assignmentTitle: row.submission?.assignment.title ?? null,
    quizTitle: row.attempt?.quiz.title ?? null,
    courseTitle:
      row.submission?.assignment.lesson.module.course.title ??
      row.attempt?.quiz.lesson.module.course.title ??
      null,
  };
};

const getLinkedInstructorId = (row: TEvaluationWithRelations): string | null =>
  row.submission?.assignment.lesson.module.course.instructorId ??
  row.attempt?.quiz.lesson.module.course.instructorId ??
  null;

const assertInstructorOwnsEvaluation = (
  user: IAuthUser,
  row: TEvaluationWithRelations,
) => {
  if (user.role !== user_role.INSTRUCTOR) return;
  const instructorId = getLinkedInstructorId(row);
  if (!instructorId || instructorId !== user.id) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You can only access AI evaluations for your own courses",
    );
  }
};

const extractMessageText = (content: unknown): string => {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) =>
        typeof part === "string"
          ? part
          : typeof part === "object" && part !== null && "text" in part && typeof part.text === "string"
            ? part.text
            : "",
      )
      .join("");
  }
  return String(content ?? "");
};

const parseEvaluationOutput = (raw: string, maxScore?: number) => {
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    const parsed = JSON.parse(cleaned) as {
      suggestedScore?: unknown;
      feedback?: unknown;
    };

    const scoreNum = Number(parsed.suggestedScore);
    const boundedScore =
      Number.isFinite(scoreNum) && scoreNum >= 0
        ? Number(
            (maxScore !== undefined
              ? Math.min(scoreNum, maxScore)
              : scoreNum
            ).toFixed(2),
          )
        : null;

    return {
      suggestedScore: boundedScore,
      feedback:
        typeof parsed.feedback === "string" && parsed.feedback.trim()
          ? parsed.feedback.trim()
          : raw.trim(),
    };
  } catch {
    return {
      suggestedScore: null,
      feedback: raw.trim(),
    };
  }
};

const createEvaluation = async (
  requester: IAuthUser,
  payload: ICreateAIEvaluationPayload,
) => {
  let studentId = payload.studentId;
  let questionText = payload.questionText;
  let studentAnswer = payload.studentAnswer;
  let maxScore = payload.maxScore;

  if (payload.submissionId) {
    const submission = await prisma.assignmentSubmission.findUnique({
      where: { id: payload.submissionId },
      include: {
        assignment: {
          include: {
            lesson: {
              select: {
                module: {
                  select: { course: { select: { instructorId: true } } },
                },
              },
            },
          },
        },
      },
    });
    if (!submission) {
      throw new AppError(
        httpStatus.NOT_FOUND,
        "Assignment submission not found",
      );
    }
    if (
      requester.role === user_role.INSTRUCTOR &&
      submission.assignment.lesson.module.course.instructorId !== requester.id
    ) {
      throw new AppError(
        httpStatus.FORBIDDEN,
        "You can only evaluate submissions for your own courses",
      );
    }

    studentId = studentId ?? submission.studentId;
    questionText =
      questionText ??
      [submission.assignment.title, submission.assignment.description]
        .filter(Boolean)
        .join("\n\n");
    studentAnswer =
      studentAnswer ??
      (submission.submissionText || submission.fileUrl || undefined);
    maxScore =
      maxScore ??
      (submission.assignment.totalMarks !== null
        ? Number(submission.assignment.totalMarks)
        : undefined);
  } else if (payload.attemptId) {
    const attempt = await prisma.quizAttempt.findUnique({
      where: { id: payload.attemptId },
      include: {
        quiz: {
          include: {
            lesson: {
              select: {
                module: {
                  select: { course: { select: { instructorId: true } } },
                },
              },
            },
          },
        },
        answers: {
          where: {
            question: { questionType: { in: ["SHORT_ANSWER", "LONG_ANSWER"] } },
          },
          include: { question: true },
        },
      },
    });
    if (!attempt) {
      throw new AppError(httpStatus.NOT_FOUND, "Quiz attempt not found");
    }
    if (
      requester.role === user_role.INSTRUCTOR &&
      attempt.quiz.lesson.module.course.instructorId !== requester.id
    ) {
      throw new AppError(
        httpStatus.FORBIDDEN,
        "You can only evaluate quiz attempts for your own courses",
      );
    }

    studentId = studentId ?? attempt.studentId;
    if (!questionText && attempt.answers.length > 0) {
      questionText = attempt.answers
        .map((a, i) => `Q${i + 1} (${Number(a.question.marks)} pts): ${a.question.questionText}`)
        .join("\n\n");
    }
    if (!studentAnswer && attempt.answers.length > 0) {
      studentAnswer = attempt.answers
        .map((a, i) => `A${i + 1}: ${a.answerText ?? "(no answer)"}`)
        .join("\n\n");
    }
    if (maxScore === undefined && attempt.answers.length > 0) {
      maxScore = attempt.answers.reduce(
        (sum, a) => sum + Number(a.question.marks),
        0,
      );
    } else if (maxScore === undefined && attempt.quiz.totalMarks !== null) {
      maxScore = Number(attempt.quiz.totalMarks);
    }
  }

  if (!studentId || !questionText || !studentAnswer) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Could not derive studentId, questionText, and studentAnswer from the linked record",
    );
  }

  try {
    const formattedMessages = await evaluationPrompt.formatMessages({
      question: questionText,
      maxScore: maxScore ?? "Not specified",
      rubric: payload.rubric ?? "Evaluate clarity, accuracy, and completeness.",
      answer: studentAnswer,
    });

    const { message, modelName } = await invokeChatWithMeta(formattedMessages);
    const { suggestedScore, feedback } = parseEvaluationOutput(
      extractMessageText(message.content),
      maxScore,
    );

    const created = await prisma.aIEvaluation.create({
      data: {
        studentId,
        attemptId: payload.attemptId ?? null,
        submissionId: payload.submissionId ?? null,
        suggestedScore,
        feedback,
        modelName: modelName ? modelName.slice(0, 100) : null,
        status: ai_evaluation_status.PENDING,
      },
      include: evaluationInclude,
    });

    return formatEvaluation(created);
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error("AIEvaluation: failed to evaluate answer", error);
    throw new AppError(
      httpStatus.SERVICE_UNAVAILABLE,
      "AI evaluation is temporarily unavailable. Please try again later",
    );
  }
};

const getEvaluations = async (
  user: IAuthUser,
  query: IListAIEvaluationsQuery,
) => {
  const page = Math.max(1, query.page ?? 1);
  const limit = Math.min(50, Math.max(1, query.limit ?? 12));
  const skip = (page - 1) * limit;

  const where = {
    ...(query.studentId ? { studentId: query.studentId } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.attemptId ? { attemptId: query.attemptId } : {}),
    ...(query.submissionId ? { submissionId: query.submissionId } : {}),
    ...(user.role === user_role.INSTRUCTOR
      ? {
          OR: [
            {
              submission: {
                assignment: {
                  lesson: { module: { course: { instructorId: user.id } } },
                },
              },
            },
            {
              attempt: {
                quiz: {
                  lesson: { module: { course: { instructorId: user.id } } },
                },
              },
            },
          ],
        }
      : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.aIEvaluation.findMany({
      where,
      include: evaluationInclude,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.aIEvaluation.count({ where }),
  ]);

  return {
    data: rows.map(formatEvaluation),
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const getEvaluationById = async (user: IAuthUser, id: string) => {
  const evaluation = await prisma.aIEvaluation.findUnique({
    where: { id },
    include: evaluationInclude,
  });
  if (!evaluation) {
    throw new AppError(httpStatus.NOT_FOUND, "AI evaluation not found");
  }

  if (user.role === user_role.STUDENT && evaluation.studentId !== user.id) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You do not have permission to access this AI evaluation",
    );
  }
  assertInstructorOwnsEvaluation(user, evaluation);

  return formatEvaluation(evaluation);
};

const reviewEvaluation = async (
  reviewer: IAuthUser,
  id: string,
  payload: IReviewAIEvaluationPayload,
) => {
  const existing = await prisma.aIEvaluation.findUnique({
    where: { id },
    include: evaluationInclude,
  });
  if (!existing) {
    throw new AppError(httpStatus.NOT_FOUND, "AI evaluation not found");
  }

  assertInstructorOwnsEvaluation(reviewer, existing);

  const resolvedScore =
    payload.finalScore ??
    payload.suggestedScore ??
    (existing.suggestedScore !== null
      ? Number(existing.suggestedScore)
      : undefined);

  const resolvedFeedback = payload.feedback ?? existing.feedback;
  const shouldSyncGrade =
    payload.status === ai_evaluation_status.APPROVED ||
    payload.status === ai_evaluation_status.OVERRIDDEN;

  const updated = await prisma.$transaction(async (tx) => {
    const reviewed = await tx.aIEvaluation.update({
      where: { id },
      data: {
        status: payload.status,
        reviewedBy: reviewer.id,
        reviewedAt: new Date(),
        ...(resolvedScore !== undefined ? { suggestedScore: resolvedScore } : {}),
        ...(payload.feedback !== undefined ? { feedback: payload.feedback } : {}),
      },
      include: evaluationInclude,
    });

    if (shouldSyncGrade && existing.submissionId) {
      const existingGrade = await tx.grade.findFirst({
        where: { submissionId: existing.submissionId },
      });
      if (existingGrade) {
        await tx.grade.update({
          where: { id: existingGrade.id },
          data: {
            marksObtained: resolvedScore ?? null,
            feedback: resolvedFeedback,
            gradedBy: reviewer.id,
            isPublished: true,
          },
        });
      } else {
        await tx.grade.create({
          data: {
            studentId: existing.studentId,
            submissionId: existing.submissionId,
            marksObtained: resolvedScore ?? null,
            feedback: resolvedFeedback,
            gradedBy: reviewer.id,
            isPublished: true,
          },
        });
      }
      await tx.assignmentSubmission.update({
        where: { id: existing.submissionId },
        data: { status: submission_status.GRADED },
      });
    } else if (shouldSyncGrade && existing.attemptId) {
      const existingGrade = await tx.grade.findFirst({
        where: { quizAttemptId: existing.attemptId },
      });
      if (existingGrade) {
        await tx.grade.update({
          where: { id: existingGrade.id },
          data: {
            marksObtained: resolvedScore ?? null,
            feedback: resolvedFeedback,
            gradedBy: reviewer.id,
            isPublished: true,
          },
        });
      } else {
        await tx.grade.create({
          data: {
            studentId: existing.studentId,
            quizAttemptId: existing.attemptId,
            marksObtained: resolvedScore ?? null,
            feedback: resolvedFeedback,
            gradedBy: reviewer.id,
            isPublished: true,
          },
        });
      }
      await tx.quizAttempt.update({
        where: { id: existing.attemptId },
        data: {
          ...(resolvedScore !== undefined ? { score: resolvedScore } : {}),
          isGraded: true,
        },
      });
    }

    return reviewed;
  });

  void NotificationService.createNotification({
    userId: existing.studentId,
    title: shouldSyncGrade ? "Grade Published" : "AI Evaluation Reviewed",
    message: shouldSyncGrade
      ? `Your evaluation was ${payload.status.toLowerCase()} and your grade has been published.`
      : `Your AI evaluation status is now ${payload.status}.`,
    type: shouldSyncGrade ? notification_type.GRADE : notification_type.AI,
    ...(shouldSyncGrade
      ? {
          socketEvent: "grade:published",
          socketData: {
            evaluationId: id,
            submissionId: existing.submissionId,
            attemptId: existing.attemptId,
            marksObtained: resolvedScore ?? null,
          },
        }
      : {}),
  }).catch((err) =>
    console.warn("AIEvaluation: notification emit skipped:", err instanceof Error ? err.message : err),
  );

  if (shouldSyncGrade) {
    void LearningGapServices.detectLearningGapsForStudent(existing.studentId).catch(
      (err) =>
        console.warn("AIEvaluation: gap detection skipped:", err instanceof Error ? err.message : err),
    );
  }

  return formatEvaluation(updated);
};

export const AIEvaluationServices = {
  createEvaluation,
  getEvaluations,
  getEvaluationById,
  reviewEvaluation,
};
