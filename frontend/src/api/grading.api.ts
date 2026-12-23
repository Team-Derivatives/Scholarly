import apiClient from "@/lib/apiClient";
import type { ApiResponse } from "@/types/common.types";
import type {
  GradeQuizAnswerPayload,
  GradeQuizAnswerResponse,
  GradeRecord,
  GradeSubmissionPayload,
  GradingQueueQuery,
  PendingQuizAttemptItem,
  PendingSubmissionItem,
  StudentGradeItem,
} from "@/types/grading.types";

export const getPendingSubmissions = async (
  params?: GradingQueueQuery,
): Promise<ApiResponse<PendingSubmissionItem[]>> => {
  return apiClient("/grades/queue/submissions", {
    method: "GET",
    query: { page: params?.page ?? 1, limit: params?.limit ?? 10 },
  });
};

export const gradeSubmission = async (
  submissionId: string,
  payload: GradeSubmissionPayload,
): Promise<ApiResponse<GradeRecord>> => {
  return apiClient(`/grades/submissions/${encodeURIComponent(submissionId)}`, {
    method: "PATCH",
    body: payload,
  });
};

export const getPendingQuizAttempts = async (
  params?: GradingQueueQuery,
): Promise<ApiResponse<PendingQuizAttemptItem[]>> => {
  return apiClient("/grades/queue/quiz-attempts", {
    method: "GET",
    query: { page: params?.page ?? 1, limit: params?.limit ?? 10 },
  });
};

export const gradeQuizAnswer = async (
  attemptId: string,
  questionId: string,
  payload: GradeQuizAnswerPayload,
): Promise<ApiResponse<GradeQuizAnswerResponse>> => {
  return apiClient(
    `/grades/quiz-attempts/${encodeURIComponent(attemptId)}/questions/${encodeURIComponent(questionId)}`,
    {
      method: "PATCH",
      body: payload,
    },
  );
};

export const getMyGrades = async (
  params?: GradingQueueQuery,
): Promise<ApiResponse<StudentGradeItem[]>> => {
  return apiClient("/grades/my-grades", {
    method: "GET",
    query: { page: params?.page ?? 1, limit: params?.limit ?? 20 },
  });
};

export const publishGrade = async (
  gradeId: string,
  isPublished: boolean,
): Promise<ApiResponse<GradeRecord>> => {
  return apiClient(`/grades/${encodeURIComponent(gradeId)}/publish`, {
    method: "PATCH",
    body: { isPublished },
  });
};
