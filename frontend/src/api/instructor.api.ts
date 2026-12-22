import {
  createCourse,
  deleteCourse,
  updateCourse,
  updateCourseStatus,
} from "@/api/admin.api";
import apiClient from "@/lib/apiClient";
import type {
  CourseStatus,
  CreateCoursePayload,
  UpdateCoursePayload,
} from "@/types/admin.types";
import type { ApiResponse } from "@/types/common.types";
import type {
  CourseEnrollmentRecord,
  CourseEnrollmentsQueryParams,
  CreateLessonPayload,
  CreateModulePayload,
  InstructorCourse,
  InstructorCoursesQueryParams,
  InstructorLesson,
  InstructorModule,
  MutableEnrollmentStatus,
  ReorderItem,
  UpdateLessonPayload,
  UpdateModulePayload,
} from "@/types/instructor.types";

function cleanQueryParams<T extends object>(
  params?: T,
): Record<string, string | number | boolean> | undefined {
  if (!params) return undefined;
  const cleaned: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") {
      continue;
    }
    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      cleaned[key] = value;
    }
  }
  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

export const getInstructorCourses = async (
  params?: InstructorCoursesQueryParams,
): Promise<ApiResponse<InstructorCourse[]>> => {
  return apiClient("/courses/instructor/my", {
    method: "GET",
    query: cleanQueryParams(params),
  });
};

export const getInstructorCourseBySlugOrId = async (
  slugOrId: string,
): Promise<ApiResponse<InstructorCourse>> => {
  return apiClient(`/courses/${encodeURIComponent(slugOrId)}`, {
    method: "GET",
  });
};

export const createInstructorCourse = async (
  payload: CreateCoursePayload,
): Promise<ApiResponse<InstructorCourse>> => {
  return createCourse(payload);
};

export const updateInstructorCourse = async (
  courseId: string,
  payload: UpdateCoursePayload,
): Promise<ApiResponse<InstructorCourse>> => {
  return updateCourse(courseId, payload);
};

export const updateInstructorCourseStatus = async (
  courseId: string,
  status: CourseStatus,
): Promise<ApiResponse<InstructorCourse>> => {
  return updateCourseStatus(courseId, { status });
};

export const deleteInstructorCourse = async (
  courseId: string,
): Promise<ApiResponse<{ id: string }>> => {
  return deleteCourse(courseId);
};

export const getCourseModules = async (
  courseId: string,
): Promise<ApiResponse<InstructorModule[]>> => {
  return apiClient(`/courses/${encodeURIComponent(courseId)}/modules`, {
    method: "GET",
  });
};

export const createCourseModule = async (
  courseId: string,
  payload: CreateModulePayload,
): Promise<ApiResponse<InstructorModule>> => {
  return apiClient(`/courses/${encodeURIComponent(courseId)}/modules`, {
    method: "POST",
    body: payload,
  });
};

export const updateCourseModule = async (
  moduleId: string,
  payload: UpdateModulePayload,
): Promise<ApiResponse<InstructorModule>> => {
  return apiClient(`/modules/${encodeURIComponent(moduleId)}`, {
    method: "PATCH",
    body: payload,
  });
};

export const reorderCourseModules = async (
  courseId: string,
  items: ReorderItem[],
): Promise<ApiResponse<InstructorModule[]>> => {
  return apiClient(`/courses/${encodeURIComponent(courseId)}/modules/reorder`, {
    method: "PATCH",
    body: { items },
  });
};

export const deleteCourseModule = async (
  moduleId: string,
): Promise<ApiResponse<{ id: string }>> => {
  return apiClient(`/modules/${encodeURIComponent(moduleId)}`, {
    method: "DELETE",
  });
};

export const createModuleLesson = async (
  moduleId: string,
  payload: CreateLessonPayload,
): Promise<ApiResponse<InstructorLesson>> => {
  return apiClient(`/modules/${encodeURIComponent(moduleId)}/lessons`, {
    method: "POST",
    body: payload,
  });
};

export const getLessonById = async (
  lessonId: string,
): Promise<ApiResponse<InstructorLesson>> => {
  return apiClient(`/lessons/${encodeURIComponent(lessonId)}`, {
    method: "GET",
  });
};

export const updateLesson = async (
  lessonId: string,
  payload: UpdateLessonPayload,
): Promise<ApiResponse<InstructorLesson>> => {
  return apiClient(`/lessons/${encodeURIComponent(lessonId)}`, {
    method: "PATCH",
    body: payload,
  });
};

export const reorderModuleLessons = async (
  moduleId: string,
  items: ReorderItem[],
): Promise<ApiResponse<InstructorLesson[]>> => {
  return apiClient(`/modules/${encodeURIComponent(moduleId)}/lessons/reorder`, {
    method: "PATCH",
    body: { items },
  });
};

export const deleteLesson = async (
  lessonId: string,
): Promise<ApiResponse<{ id: string }>> => {
  return apiClient(`/lessons/${encodeURIComponent(lessonId)}`, {
    method: "DELETE",
  });
};

export const generateLessonAiContent = async (payload: {
  lessonId: string;
  type: "SUMMARY" | "QUIZ" | "QUESTION";
}): Promise<ApiResponse<unknown>> => {
  return apiClient("/ai/generations", {
    method: "POST",
    body: payload,
  });
};

export const getCourseEnrollments = async (
  courseId: string,
  params?: CourseEnrollmentsQueryParams,
): Promise<ApiResponse<CourseEnrollmentRecord[]>> => {
  return apiClient(`/courses/${encodeURIComponent(courseId)}/enrollments`, {
    method: "GET",
    query: cleanQueryParams(params),
  });
};

export const updateEnrollmentStatus = async (
  enrollmentId: string,
  status: MutableEnrollmentStatus,
): Promise<ApiResponse<CourseEnrollmentRecord>> => {
  return apiClient(`/enrollments/${encodeURIComponent(enrollmentId)}/status`, {
    method: "PATCH",
    body: { status },
  });
};
