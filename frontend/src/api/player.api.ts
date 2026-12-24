import apiClient from "@/lib/apiClient";
import type { ApiResponse } from "@/types/common.types";
import type {
  CoursePlayerData,
  PlayerLessonDetail,
  UpdateLessonProgressPayload,
  UpdateLessonProgressResponse,
} from "@/types/player.types";

export const getCoursePlayer = async (
  courseId: string,
): Promise<ApiResponse<CoursePlayerData>> => {
  return apiClient(`/courses/${encodeURIComponent(courseId)}/learn`, {
    method: "GET",
  });
};

export const getPlayerLesson = async (
  lessonId: string,
): Promise<ApiResponse<PlayerLessonDetail>> => {
  return apiClient(`/lessons/${encodeURIComponent(lessonId)}`, {
    method: "GET",
  });
};

export const getLessonSummary = async (
  lessonId: string,
): Promise<ApiResponse<NonNullable<PlayerLessonDetail["summary"]>>> => {
  return apiClient(`/lessons/${encodeURIComponent(lessonId)}/summary`, {
    method: "GET",
  });
};

export const updateLessonProgress = async (
  lessonId: string,
  payload: UpdateLessonProgressPayload,
): Promise<ApiResponse<UpdateLessonProgressResponse>> => {
  return apiClient(`/lessons/${encodeURIComponent(lessonId)}/progress`, {
    method: "PUT",
    body: payload,
  });
};
