import { StringOutputParser } from "@langchain/core/output_parsers";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import httpStatus from "http-status";
import {
  ai_evaluation_status,
  notification_type,
  user_role,
} from "../../../generated/prisma/enums.js";
import { chatModel, chatModelName } from "../../lib/llm.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import type {
  IAuthUser,
  ICreateAIEvaluationPayload,
  IListAIEvaluationsQuery,
  IReviewAIEvaluationPayload,
} from "./ai.interface.js";

const modelNameValue = chatModelName ? chatModelName.slice(0, 100) : null;

const evaluationChain = ChatPromptTemplate.fromMessages([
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
])
  .pipe(chatModel)
  .pipe(new StringOutputParser());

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
  let studentId: string;
  if (requester.role === user_role.STUDENT) {
    studentId = requester.id;
  } else {
    if (!payload.studentId) {
      throw new AppError(httpStatus.BAD_REQUEST, "studentId is required");
    }
    studentId = payload.studentId;
  }

  if (payload.attemptId) {
    const attempt = await prisma.quizAttempt.findUnique({
      where: { id: payload.attemptId },
      select: { id: true },
    });
    if (!attempt) {
      throw new AppError(httpStatus.NOT_FOUND, "Quiz attempt not found");
    }
  }

  if (payload.submissionId) {
    const submission = await prisma.assignmentSubmission.findUnique({
      where: { id: payload.submissionId },
      select: { id: true },
    });
    if (!submission) {
      throw new AppError(
        httpStatus.NOT_FOUND,
        "Assignment submission not found",
      );
    }
  }

  try {
    const rawOutput = await evaluationChain.invoke({
      question: payload.questionText,
      maxScore: payload.maxScore ?? "Not specified",
      rubric: payload.rubric ?? "Evaluate clarity, accuracy, and completeness.",
      answer: payload.studentAnswer,
    });

    const { suggestedScore, feedback } = parseEvaluationOutput(
      rawOutput,
      payload.maxScore,
    );

    return prisma.aIEvaluation.create({
      data: {
        studentId,
        attemptId: payload.attemptId ?? null,
        submissionId: payload.submissionId ?? null,
        suggestedScore,
        feedback,
        modelName: modelNameValue,
        status: ai_evaluation_status.PENDING,
      },
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error("AIEvaluation: failed to evaluate answer", error);
    throw new AppError(
      httpStatus.SERVICE_UNAVAILABLE,
      "AI evaluation is temporarily unavailable. Please try again later",
    );
  }
};

const getEvaluations = async (query: IListAIEvaluationsQuery) => {
  const page = Math.max(1, query.page ?? 1);
  const limit = Math.min(50, Math.max(1, query.limit ?? 12));
  const skip = (page - 1) * limit;

  const where = {
    ...(query.studentId ? { studentId: query.studentId } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.attemptId ? { attemptId: query.attemptId } : {}),
    ...(query.submissionId ? { submissionId: query.submissionId } : {}),
  };

  const [data, total] = await Promise.all([
    prisma.aIEvaluation.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.aIEvaluation.count({ where }),
  ]);

  return {
    data,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const getEvaluationById = async (user: IAuthUser, id: string) => {
  const evaluation = await prisma.aIEvaluation.findUnique({ where: { id } });
  if (!evaluation) {
    throw new AppError(httpStatus.NOT_FOUND, "AI evaluation not found");
  }

  if (user.role === user_role.STUDENT && evaluation.studentId !== user.id) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You do not have permission to access this AI evaluation",
    );
  }

  return evaluation;
};

const reviewEvaluation = async (
  reviewer: IAuthUser,
  id: string,
  payload: IReviewAIEvaluationPayload,
) => {
  const existing = await prisma.aIEvaluation.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(httpStatus.NOT_FOUND, "AI evaluation not found");
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.aIEvaluation.update({
      where: { id },
      data: {
        status: payload.status,
        reviewedBy: reviewer.id,
        reviewedAt: new Date(),
        ...(payload.suggestedScore !== undefined
          ? { suggestedScore: payload.suggestedScore }
          : {}),
        ...(payload.feedback !== undefined
          ? { feedback: payload.feedback }
          : {}),
      },
    });

    await tx.notification.create({
      data: {
        userId: existing.studentId,
        title: "AI Evaluation Reviewed",
        message: `Your AI evaluation status is now ${payload.status}.`,
        type: notification_type.AI,
      },
    });

    return updated;
  });
};

export const AIEvaluationServices = {
  createEvaluation,
  getEvaluations,
  getEvaluationById,
  reviewEvaluation,
};