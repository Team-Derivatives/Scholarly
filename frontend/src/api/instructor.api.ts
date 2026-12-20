import {
  createCourse,
  deleteCourse,
  updateCourse,
  updateCourseStatus,
} from "@/api/admin.api";
import apiClient from "@/lib/apiClient";
import {
  mockCreateCourseModule,
  mockCreateInstructorCourse,
  mockCreateModuleLesson,
  mockDeleteCourseModule,
  mockDeleteInstructorCourse,
  mockDeleteLesson,
  mockGenerateLessonAiContent,
  mockGetCourseModules,
  mockGetInstructorCourses,
  mockGetLessonById,
  mockReorderCourseModules,
  mockReorderModuleLessons,
  mockUpdateCourseModule,
  mockUpdateInstructorCourse,
  mockUpdateInstructorCourseStatus,
  mockUpdateLesson,
} from "@/lib/devInstructorMockStore";
import type {
  CourseStatus,
  CreateCoursePayload,
  UpdateCoursePayload,
} from "@/types/admin.types";
import type { ApiResponse } from "@/types/common.types";
import type {
  CreateLessonPayload,
  CreateModulePayload,
  InstructorCourse,
  InstructorCoursesQueryParams,
  InstructorLesson,
  InstructorModule,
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
  const mock = await mockGetInstructorCourses(params);
  if (mock) return mock;
  return apiClient("/courses/instructor/my", {
    method: "GET",
    query: cleanQueryParams(params),
  });
};

export const createInstructorCourse = async (
  payload: CreateCoursePayload,
): Promise<ApiResponse<InstructorCourse>> => {
  const mock = await mockCreateInstructorCourse(payload);
  if (mock) return mock;
  return createCourse(payload);
};

export const updateInstructorCourse = async (
  courseId: string,
  payload: UpdateCoursePayload,
): Promise<ApiResponse<InstructorCourse>> => {
  const mock = await mockUpdateInstructorCourse(courseId, payload);
  if (mock) return mock;
  return updateCourse(courseId, payload);
};

export const updateInstructorCourseStatus = async (
  courseId: string,
  status: CourseStatus,
): Promise<ApiResponse<InstructorCourse>> => {
  const mock = await mockUpdateInstructorCourseStatus(courseId, status);
  if (mock) return mock;
  return updateCourseStatus(courseId, { status });
};

export const deleteInstructorCourse = async (
  courseId: string,
): Promise<ApiResponse<{ id: string }>> => {
  const mock = await mockDeleteInstructorCourse(courseId);
  if (mock) return mock;
  return deleteCourse(courseId);
};

export const getCourseModules = async (
  courseId: string,
): Promise<ApiResponse<InstructorModule[]>> => {
  const mock = await mockGetCourseModules(courseId);
  if (mock) return mock;
  return apiClient(`/courses/${encodeURIComponent(courseId)}/modules`, {
    method: "GET",
  });
};

export const createCourseModule = async (
  courseId: string,
  payload: CreateModulePayload,
): Promise<ApiResponse<InstructorModule>> => {
  const mock = await mockCreateCourseModule(courseId, payload);
  if (mock) return mock;
  return apiClient(`/courses/${encodeURIComponent(courseId)}/modules`, {
    method: "POST",
    body: payload,
  });
};

export const updateCourseModule = async (
  moduleId: string,
  payload: UpdateModulePayload,
): Promise<ApiResponse<InstructorModule>> => {
  const mock = await mockUpdateCourseModule(moduleId, payload);
  if (mock) return mock;
  return apiClient(`/modules/${encodeURIComponent(moduleId)}`, {
    method: "PATCH",
    body: payload,
  });
};

export const reorderCourseModules = async (
  courseId: string,
  items: ReorderItem[],
): Promise<ApiResponse<InstructorModule[]>> => {
  const mock = await mockReorderCourseModules(courseId, items);
  if (mock) return mock;
  return apiClient(`/courses/${encodeURIComponent(courseId)}/modules/reorder`, {
    method: "PATCH",
    body: { items },
  });
};

export const deleteCourseModule = async (
  moduleId: string,
): Promise<ApiResponse<{ id: string }>> => {
  const mock = await mockDeleteCourseModule(moduleId);
  if (mock) return mock;
  return apiClient(`/modules/${encodeURIComponent(moduleId)}`, {
    method: "DELETE",
  });
};

export const createModuleLesson = async (
  moduleId: string,
  payload: CreateLessonPayload,
): Promise<ApiResponse<InstructorLesson>> => {
  const mock = await mockCreateModuleLesson(moduleId, payload);
  if (mock) return mock;
  return apiClient(`/modules/${encodeURIComponent(moduleId)}/lessons`, {
    method: "POST",
    body: payload,
  });
};

export const getLessonById = async (
  lessonId: string,
): Promise<ApiResponse<InstructorLesson>> => {
  const mock = await mockGetLessonById(lessonId);
  if (mock) return mock;
  return apiClient(`/lessons/${encodeURIComponent(lessonId)}`, {
    method: "GET",
  });
};

export const updateLesson = async (
  lessonId: string,
  payload: UpdateLessonPayload,
): Promise<ApiResponse<InstructorLesson>> => {
  const mock = await mockUpdateLesson(lessonId, payload);
  if (mock) return mock;
  return apiClient(`/lessons/${encodeURIComponent(lessonId)}`, {
    method: "PATCH",
    body: payload,
  });
};

export const reorderModuleLessons = async (
  moduleId: string,
  items: ReorderItem[],
): Promise<ApiResponse<InstructorLesson[]>> => {
  const mock = await mockReorderModuleLessons(moduleId, items);
  if (mock) return mock;
  return apiClient(`/modules/${encodeURIComponent(moduleId)}/lessons/reorder`, {
    method: "PATCH",
    body: { items },
  });
};

export const deleteLesson = async (
  lessonId: string,
): Promise<ApiResponse<{ id: string }>> => {
  const mock = await mockDeleteLesson(lessonId);
  if (mock) return mock;
  return apiClient(`/lessons/${encodeURIComponent(lessonId)}`, {
    method: "DELETE",
  });
};

export const generateLessonAiContent = async (payload: {
  lessonId: string;
  type: "SUMMARY" | "QUIZ" | "QUESTION";
}): Promise<ApiResponse<unknown>> => {
  const mock = await mockGenerateLessonAiContent(payload);
  if (mock) return mock;
  return apiClient("/ai/generations", {
    method: "POST",
    body: payload,
  });
};
