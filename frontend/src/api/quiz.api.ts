import apiClient from "@/lib/apiClient";
import type { ApiResponse } from "@/types/common.types";
import type {
  CreateQuestionOptionPayload,
  CreateQuestionPayload,
  CreateQuizPayload,
  ListLessonQuizzesQuery,
  QuizDetail,
  QuizAttemptRecord,
  QuizQuestion,
  QuizQuestionOption,
  QuizSummary,
  SubmitQuizAttemptPayload,
  SubmitQuizAttemptResult,
  UpdateQuestionOptionPayload,
  UpdateQuestionPayload,
  UpdateQuizPayload,
} from "@/types/quiz.types";

export const getQuizzesByLesson = async (
  lessonId: string,
  params?: ListLessonQuizzesQuery,
): Promise<ApiResponse<QuizSummary[]>> => {
  const query: Record<string, number> = {
    page: params?.page ?? 1,
    limit: params?.limit ?? 50,
  };
  return apiClient(`/quizzes/lesson/${encodeURIComponent(lessonId)}`, {
    method: "GET",
    query,
  });
};

export const getQuizById = async (
  quizId: string,
): Promise<ApiResponse<QuizDetail>> => {
  return apiClient(`/quizzes/${encodeURIComponent(quizId)}`, {
    method: "GET",
  });
};

export const createQuiz = async (
  payload: CreateQuizPayload,
): Promise<ApiResponse<QuizSummary>> => {
  return apiClient("/quizzes", {
    method: "POST",
    body: payload,
  });
};

export const updateQuiz = async (
  quizId: string,
  payload: UpdateQuizPayload,
): Promise<ApiResponse<QuizSummary>> => {
  return apiClient(`/quizzes/${encodeURIComponent(quizId)}`, {
    method: "PATCH",
    body: payload,
  });
};

export const deleteQuiz = async (
  quizId: string,
): Promise<ApiResponse<null>> => {
  return apiClient(`/quizzes/${encodeURIComponent(quizId)}`, {
    method: "DELETE",
  });
};

export const createQuizQuestion = async (
  quizId: string,
  payload: CreateQuestionPayload,
): Promise<ApiResponse<QuizQuestion>> => {
  return apiClient(`/quizzes/${encodeURIComponent(quizId)}/questions`, {
    method: "POST",
    body: payload,
  });
};

export const updateQuizQuestion = async (
  questionId: string,
  payload: UpdateQuestionPayload,
): Promise<ApiResponse<QuizQuestion>> => {
  return apiClient(`/quizzes/questions/${encodeURIComponent(questionId)}`, {
    method: "PATCH",
    body: payload,
  });
};

export const deleteQuizQuestion = async (
  questionId: string,
): Promise<ApiResponse<null>> => {
  return apiClient(`/quizzes/questions/${encodeURIComponent(questionId)}`, {
    method: "DELETE",
  });
};

export const createQuestionOption = async (
  questionId: string,
  payload: CreateQuestionOptionPayload,
): Promise<ApiResponse<QuizQuestionOption>> => {
  return apiClient(
    `/quizzes/questions/${encodeURIComponent(questionId)}/options`,
    {
      method: "POST",
      body: payload,
    },
  );
};

export const updateQuestionOption = async (
  optionId: string,
  payload: UpdateQuestionOptionPayload,
): Promise<ApiResponse<QuizQuestionOption>> => {
  return apiClient(`/quizzes/options/${encodeURIComponent(optionId)}`, {
    method: "PATCH",
    body: payload,
  });
};

export const deleteQuestionOption = async (
  optionId: string,
): Promise<ApiResponse<null>> => {
  return apiClient(`/quizzes/options/${encodeURIComponent(optionId)}`, {
    method: "DELETE",
  });
};

export const startQuizAttempt = async (
  quizId: string,
): Promise<ApiResponse<QuizAttemptRecord>> => {
  return apiClient("/quizzes/attempts/start", {
    method: "POST",
    body: { quizId },
  });
};

export const submitQuizAttempt = async (
  attemptId: string,
  payload: SubmitQuizAttemptPayload,
): Promise<ApiResponse<SubmitQuizAttemptResult>> => {
  return apiClient(`/quizzes/attempts/${encodeURIComponent(attemptId)}/submit`, {
    method: "POST",
    body: payload,
  });
};
