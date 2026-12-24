import type { Request, Response } from "express";
import httpStatus from "http-status";
import {
  ai_evaluation_status,
  ai_generation_type,
  user_role,
} from "../../../generated/prisma/enums.js";
import { AppError } from "../../utils/AppError.js";
import { catchAsync } from "../../utils/catchAsync.js";
import {
  parsePositiveInt,
  parseUuidParam,
} from "../../utils/requestParams.js";
import { sendResponse } from "../../utils/sendResponse.js";
import type { IAuthUser } from "./ai.interface.js";
import { AIEvaluationServices } from "./aiEvaluation.service.js";
import { AIGenerationServices } from "./aiGeneration.service.js";
import { LearningGapServices } from "./learningGap.service.js";
import { RecommendationServices } from "./recommendation.service.js";

type TAuthenticatedRequest = Request & {
  user?: {
    id: string;
    role: user_role;
  };
};

const getAuthUser = (req: TAuthenticatedRequest): IAuthUser => {
  if (!req.user?.id || !req.user?.role) {
    throw new AppError(httpStatus.UNAUTHORIZED, "Authentication required");
  }
  return { id: req.user.id, role: req.user.role };
};

// AIGeneration
const createGeneration = catchAsync(
  async (req: TAuthenticatedRequest, res: Response) => {
    const user = getAuthUser(req);
    const result = await AIGenerationServices.createGeneration(user, req.body);

    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      message: "AI content generated successfully",
      data: result,
    });
  },
);

const getGenerations = catchAsync(
  async (req: TAuthenticatedRequest, res: Response) => {
    const user = getAuthUser(req);
    const { lessonId, type, page, limit } = req.query;

    const validType =
      typeof type === "string" &&
      Object.values(ai_generation_type).includes(type as ai_generation_type)
        ? (type as ai_generation_type)
        : undefined;

    const result = await AIGenerationServices.getGenerations(user, {
      lessonId:
        typeof lessonId === "string"
          ? parseUuidParam(lessonId, "Lesson Id")
          : undefined,
      type: validType,
      page: parsePositiveInt(page, 1),
      limit: parsePositiveInt(limit, 12),
    });

    sendResponse(res, {
      statusCode: httpStatus.OK,
      message: "AI generations retrieved successfully",
      data: result.data,
      meta: result.meta,
    });
  },
);

const getGenerationById = catchAsync(
  async (req: TAuthenticatedRequest, res: Response) => {
    const user = getAuthUser(req);
    const id = parseUuidParam(req.params.id, "Generation Id");
    const result = await AIGenerationServices.getGenerationById(user, id);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      message: "AI generation retrieved successfully",
      data: result,
    });
  },
);

const deleteGeneration = catchAsync(
  async (req: TAuthenticatedRequest, res: Response) => {
    const user = getAuthUser(req);
    const id = parseUuidParam(req.params.id, "Generation Id");
    await AIGenerationServices.deleteGeneration(user, id);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      message: "AI generation deleted successfully",
      data: null,
    });
  },
);

// AIEvaluation
const createEvaluation = catchAsync(
  async (req: TAuthenticatedRequest, res: Response) => {
    const user = getAuthUser(req);
    const result = await AIEvaluationServices.createEvaluation(user, req.body);

    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      message: "AI evaluation created successfully",
      data: result,
    });
  },
);

const getMyEvaluations = catchAsync(
  async (req: TAuthenticatedRequest, res: Response) => {
    const user = getAuthUser(req);
    const { status, attemptId, submissionId, page, limit } = req.query;

    const validStatus =
      typeof status === "string" &&
      Object.values(ai_evaluation_status).includes(
        status as ai_evaluation_status,
      )
        ? (status as ai_evaluation_status)
        : undefined;

    const result = await AIEvaluationServices.getEvaluations(user, {
      studentId: user.id,
      status: validStatus,
      attemptId:
        typeof attemptId === "string"
          ? parseUuidParam(attemptId, "Attempt Id")
          : undefined,
      submissionId:
        typeof submissionId === "string"
          ? parseUuidParam(submissionId, "Submission Id")
          : undefined,
      page: parsePositiveInt(page, 1),
      limit: parsePositiveInt(limit, 12),
    });

    sendResponse(res, {
      statusCode: httpStatus.OK,
      message: "AI evaluations retrieved successfully",
      data: result.data,
      meta: result.meta,
    });
  },
);

const getEvaluations = catchAsync(
  async (req: TAuthenticatedRequest, res: Response) => {
    const user = getAuthUser(req);
    const { studentId, status, attemptId, submissionId, page, limit } =
      req.query;

    const validStatus =
      typeof status === "string" &&
      Object.values(ai_evaluation_status).includes(
        status as ai_evaluation_status,
      )
        ? (status as ai_evaluation_status)
        : undefined;

    const result = await AIEvaluationServices.getEvaluations(user, {
      studentId:
        typeof studentId === "string"
          ? parseUuidParam(studentId, "Student Id")
          : undefined,
      status: validStatus,
      attemptId:
        typeof attemptId === "string"
          ? parseUuidParam(attemptId, "Attempt Id")
          : undefined,
      submissionId:
        typeof submissionId === "string"
          ? parseUuidParam(submissionId, "Submission Id")
          : undefined,
      page: parsePositiveInt(page, 1),
      limit: parsePositiveInt(limit, 12),
    });

    sendResponse(res, {
      statusCode: httpStatus.OK,
      message: "AI evaluations retrieved successfully",
      data: result.data,
      meta: result.meta,
    });
  },
);

const getEvaluationById = catchAsync(
  async (req: TAuthenticatedRequest, res: Response) => {
    const user = getAuthUser(req);
    const id = parseUuidParam(req.params.id, "Evaluation Id");
    const result = await AIEvaluationServices.getEvaluationById(user, id);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      message: "AI evaluation retrieved successfully",
      data: result,
    });
  },
);

const reviewEvaluation = catchAsync(
  async (req: TAuthenticatedRequest, res: Response) => {
    const user = getAuthUser(req);
    const id = parseUuidParam(req.params.id, "Evaluation Id");
    const result = await AIEvaluationServices.reviewEvaluation(
      user,
      id,
      req.body,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      message: "AI evaluation reviewed successfully",
      data: result,
    });
  },
);

// LearningGap
const createLearningGap = catchAsync(
  async (req: TAuthenticatedRequest, res: Response) => {
    const user = getAuthUser(req);
    const result = await LearningGapServices.createLearningGap(user, req.body);

    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      message: "Learning gap recorded successfully",
      data: result,
    });
  },
);

const detectLearningGaps = catchAsync(
  async (req: TAuthenticatedRequest, res: Response) => {
    const user = getAuthUser(req);
    const targetStudentId =
      user.role === user_role.STUDENT ? user.id : req.body.studentId;
    if (!targetStudentId) {
      throw new AppError(httpStatus.BAD_REQUEST, "studentId is required");
    }
    const result = await LearningGapServices.detectLearningGapsForStudent(
      targetStudentId,
      req.body.courseId,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      message: "Learning gaps detection completed",
      data: result,
    });
  },
);

const getMyLearningGaps = catchAsync(
  async (req: TAuthenticatedRequest, res: Response) => {
    const user = getAuthUser(req);
    const { courseId, lessonId, page, limit } = req.query;

    const result = await LearningGapServices.getLearningGaps(user, {
      studentId: user.id,
      courseId:
        typeof courseId === "string"
          ? parseUuidParam(courseId, "Course Id")
          : undefined,
      lessonId:
        typeof lessonId === "string"
          ? parseUuidParam(lessonId, "Lesson Id")
          : undefined,
      page: parsePositiveInt(page, 1),
      limit: parsePositiveInt(limit, 20),
    });

    sendResponse(res, {
      statusCode: httpStatus.OK,
      message: "Learning gaps retrieved successfully",
      data: result.data,
      meta: result.meta,
    });
  },
);

const getLearningGaps = catchAsync(
  async (req: TAuthenticatedRequest, res: Response) => {
    const user = getAuthUser(req);
    const { studentId, courseId, lessonId, page, limit } = req.query;

    const result = await LearningGapServices.getLearningGaps(user, {
      studentId:
        typeof studentId === "string"
          ? parseUuidParam(studentId, "Student Id")
          : undefined,
      courseId:
        typeof courseId === "string"
          ? parseUuidParam(courseId, "Course Id")
          : undefined,
      lessonId:
        typeof lessonId === "string"
          ? parseUuidParam(lessonId, "Lesson Id")
          : undefined,
      page: parsePositiveInt(page, 1),
      limit: parsePositiveInt(limit, 20),
    });

    sendResponse(res, {
      statusCode: httpStatus.OK,
      message: "Learning gaps retrieved successfully",
      data: result.data,
      meta: result.meta,
    });
  },
);

const updateLearningGap = catchAsync(
  async (req: TAuthenticatedRequest, res: Response) => {
    const user = getAuthUser(req);
    const id = parseUuidParam(req.params.id, "Learning Gap Id");
    const result = await LearningGapServices.updateLearningGap(
      user,
      id,
      req.body,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      message: "Learning gap updated successfully",
      data: result,
    });
  },
);

const deleteLearningGap = catchAsync(
  async (req: TAuthenticatedRequest, res: Response) => {
    const user = getAuthUser(req);
    const id = parseUuidParam(req.params.id, "Learning Gap Id");
    await LearningGapServices.deleteLearningGap(user, id);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      message: "Learning gap deleted successfully",
      data: null,
    });
  },
);

// Recommendation
const createRecommendation = catchAsync(
  async (req: TAuthenticatedRequest, res: Response) => {
    const user = getAuthUser(req);
    const result = await RecommendationServices.createRecommendation(
      user,
      req.body,
    );

    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      message: "Recommendation created successfully",
      data: result,
    });
  },
);

const getMyRecommendations = catchAsync(
  async (req: TAuthenticatedRequest, res: Response) => {
    const user = getAuthUser(req);
    const { courseId, isCompleted, page, limit } = req.query;

    const parsedCompleted =
      isCompleted === "true"
        ? true
        : isCompleted === "false"
          ? false
          : undefined;

    const result = await RecommendationServices.getRecommendations(user, {
      studentId: user.id,
      courseId:
        typeof courseId === "string"
          ? parseUuidParam(courseId, "Course Id")
          : undefined,
      isCompleted: parsedCompleted,
      page: parsePositiveInt(page, 1),
      limit: parsePositiveInt(limit, 20),
    });

    sendResponse(res, {
      statusCode: httpStatus.OK,
      message: "Recommendations retrieved successfully",
      data: result.data,
      meta: result.meta,
    });
  },
);

const getRecommendations = catchAsync(
  async (req: TAuthenticatedRequest, res: Response) => {
    const user = getAuthUser(req);
    const { studentId, courseId, isCompleted, page, limit } = req.query;

    const parsedCompleted =
      isCompleted === "true"
        ? true
        : isCompleted === "false"
          ? false
          : undefined;

    const result = await RecommendationServices.getRecommendations(user, {
      studentId:
        typeof studentId === "string"
          ? parseUuidParam(studentId, "Student Id")
          : undefined,
      courseId:
        typeof courseId === "string"
          ? parseUuidParam(courseId, "Course Id")
          : undefined,
      isCompleted: parsedCompleted,
      page: parsePositiveInt(page, 1),
      limit: parsePositiveInt(limit, 20),
    });

    sendResponse(res, {
      statusCode: httpStatus.OK,
      message: "Recommendations retrieved successfully",
      data: result.data,
      meta: result.meta,
    });
  },
);

const updateRecommendationStatus = catchAsync(
  async (req: TAuthenticatedRequest, res: Response) => {
    const user = getAuthUser(req);
    const id = parseUuidParam(req.params.id, "Recommendation Id");
    const result = await RecommendationServices.updateRecommendationStatus(
      user,
      id,
      req.body.isCompleted,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      message: "Recommendation status updated successfully",
      data: result,
    });
  },
);

const deleteRecommendation = catchAsync(
  async (req: TAuthenticatedRequest, res: Response) => {
    const user = getAuthUser(req);
    const id = parseUuidParam(req.params.id, "Recommendation Id");
    await RecommendationServices.deleteRecommendation(user, id);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      message: "Recommendation deleted successfully",
      data: null,
    });
  },
);

export const AIController = {
  createGeneration,
  getGenerations,
  getGenerationById,
  deleteGeneration,
  createEvaluation,
  getMyEvaluations,
  getEvaluations,
  getEvaluationById,
  reviewEvaluation,
  createLearningGap,
  detectLearningGaps,
  getMyLearningGaps,
  getLearningGaps,
  updateLearningGap,
  deleteLearningGap,
  createRecommendation,
  getMyRecommendations,
  getRecommendations,
  updateRecommendationStatus,
  deleteRecommendation,
};