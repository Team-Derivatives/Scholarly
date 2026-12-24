import type {
  ai_evaluation_status,
  ai_generation_type,
  user_role,
} from "../../../generated/prisma/enums.js";

export interface IAuthUser {
  id: string;
  role: user_role;
}

export interface IPaginationQuery {
  page?: number;
  limit?: number;
}

export interface ICreateAIGenerationPayload {
  lessonId: string;
  type: ai_generation_type;
  prompt?: string;
  saveToLessonSummary?: boolean;
}

export interface IListAIGenerationsQuery extends IPaginationQuery {
  lessonId?: string;
  type?: ai_generation_type;
}

export interface ICreateAIEvaluationPayload {
  studentId?: string;
  attemptId?: string;
  submissionId?: string;
  questionText?: string;
  studentAnswer?: string;
  rubric?: string;
  maxScore?: number;
}

export interface IReviewAIEvaluationPayload {
  status: Exclude<ai_evaluation_status, "PENDING">;
  finalScore?: number;
  suggestedScore?: number;
  feedback?: string;
}

export interface IListAIEvaluationsQuery extends IPaginationQuery {
  studentId?: string;
  status?: ai_evaluation_status;
  attemptId?: string;
  submissionId?: string;
}

export interface ICreateLearningGapPayload {
  studentId: string;
  courseId: string;
  lessonId?: string;
  topic?: string;
  description?: string;
  masteryScore?: number;
}

export interface IUpdateLearningGapPayload {
  topic?: string;
  description?: string;
  masteryScore?: number;
}

export interface IListLearningGapsQuery extends IPaginationQuery {
  studentId?: string;
  courseId?: string;
  lessonId?: string;
}

export interface ICreateRecommendationPayload {
  studentId: string;
  courseId?: string;
  lessonId?: string;
  title: string;
  reason?: string;
}

export interface IListRecommendationsQuery extends IPaginationQuery {
  studentId?: string;
  courseId?: string;
  isCompleted?: boolean;
}
