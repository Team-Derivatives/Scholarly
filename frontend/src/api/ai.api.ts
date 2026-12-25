import apiClient from "@/lib/apiClient";
import type {
  AiEvaluation,
  AiGenerationRecord,
  CreateAiEvaluationPayload,
  CreateAiGenerationPayload,
  LearningGapRecord,
  ListAiEvaluationsParams,
  ListAiGenerationsParams,
  ListMyLearningGapsParams,
  ListMyRecommendationsParams,
  RecommendationRecord,
  ReviewAiEvaluationPayload,
} from "@/types/ai.types";
import type { ApiResponse } from "@/types/common.types";

const cleanParams = (
  params?: object,
): Record<string, string | number> | undefined => {
  if (!params) return undefined;
  const entries = Object.entries(params).filter(
    ([, val]) => val !== undefined && val !== null && val !== "",
  );
  return entries.length
    ? (Object.fromEntries(entries) as Record<string, string | number>)
    : undefined;
};

// ── AI Content Generation (SCH-54) ───────────────────────────────────────────

export const createAiGeneration = async (
  payload: CreateAiGenerationPayload,
): Promise<ApiResponse<AiGenerationRecord>> => {
  return apiClient("/ai/generations", {
    method: "POST",
    body: payload,
  });
};

export const getAiGenerations = async (
  params?: ListAiGenerationsParams,
): Promise<ApiResponse<AiGenerationRecord[]>> => {
  return apiClient("/ai/generations", {
    method: "GET",
    query: cleanParams(params),
  });
};

export const deleteAiGeneration = async (
  id: string,
): Promise<ApiResponse<null>> => {
  return apiClient(`/ai/generations/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
};

// ── AI Evaluations (SCH-56) ──────────────────────────────────────────────────

export const createAiEvaluation = async (
  payload: CreateAiEvaluationPayload,
): Promise<ApiResponse<AiEvaluation>> => {
  return apiClient("/ai/evaluations", {
    method: "POST",
    body: payload,
  });
};

export const getInstructorAiEvaluations = async (
  params?: ListAiEvaluationsParams,
): Promise<ApiResponse<AiEvaluation[]>> => {
  return apiClient("/ai/evaluations", {
    method: "GET",
    query: cleanParams(params),
  });
};

export const reviewInstructorAiEvaluation = async (
  evaluationId: string,
  payload: ReviewAiEvaluationPayload,
): Promise<ApiResponse<AiEvaluation>> => {
  return apiClient(`/ai/evaluations/${encodeURIComponent(evaluationId)}/review`, {
    method: "PATCH",
    body: payload,
  });
};

// ── Learning Gaps & Recommendations (SCH-58) ─────────────────────────────────

export const getMyLearningGaps = async (
  params?: ListMyLearningGapsParams,
): Promise<ApiResponse<LearningGapRecord[]>> => {
  return apiClient("/ai/learning-gaps/my", {
    method: "GET",
    query: cleanParams(params),
  });
};

export const detectMyLearningGaps = async (payload?: {
  courseId?: string;
}): Promise<ApiResponse<LearningGapRecord[]>> => {
  return apiClient("/ai/learning-gaps/detect", {
    method: "POST",
    body: payload ?? {},
  });
};

export const getMyRecommendations = async (
  params?: ListMyRecommendationsParams,
): Promise<ApiResponse<RecommendationRecord[]>> => {
  return apiClient("/ai/recommendations/my", {
    method: "GET",
    query: cleanParams(params),
  });
};

export const updateRecommendationStatus = async (
  recId: string,
  isCompleted: boolean,
): Promise<ApiResponse<RecommendationRecord>> => {
  return apiClient(`/ai/recommendations/${encodeURIComponent(recId)}`, {
    method: "PATCH",
    body: { isCompleted },
  });
};

export const deleteRecommendation = async (
  recId: string,
): Promise<ApiResponse<null>> => {
  return apiClient(`/ai/recommendations/${encodeURIComponent(recId)}`, {
    method: "DELETE",
  });
};
