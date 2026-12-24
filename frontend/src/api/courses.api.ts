import apiClient from "@/lib/apiClient";
import type { ApiResponse } from "@/types/common.types";
import type {
  CreateOrderPayload,
  CreateOrderResponse,
  PublicCategory,
  PublicCourse,
  PublicCourseDetail,
  PublicCoursesQueryParams,
  StudentEnrollment,
} from "@/types/courses.types";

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

export const getPublicCategories = async (params?: {
  search?: string;
}): Promise<ApiResponse<PublicCategory[]>> => {
  return apiClient("/categories", {
    method: "GET",
    query: cleanQueryParams(params),
  });
};

export const getPublicCourses = async (
  params?: PublicCoursesQueryParams,
): Promise<ApiResponse<PublicCourse[]>> => {
  return apiClient("/courses", {
    method: "GET",
    query: cleanQueryParams(params),
  });
};

export const getPublicCourseBySlug = async (
  slugOrId: string,
): Promise<ApiResponse<PublicCourseDetail>> => {
  return apiClient(`/courses/${encodeURIComponent(slugOrId)}`, {
    method: "GET",
  });
};

export const getMyEnrollments = async (
  status?: string,
): Promise<ApiResponse<StudentEnrollment[]>> => {
  return apiClient("/enrollments/my", {
    method: "GET",
    query: cleanQueryParams({ status }),
  });
};

export const enrollInFreeCourse = async (
  courseId: string,
): Promise<ApiResponse<StudentEnrollment>> => {
  return apiClient("/enrollments/free", {
    method: "POST",
    body: { courseId },
  });
};

export const cancelMyEnrollment = async (
  enrollmentId: string,
): Promise<ApiResponse<StudentEnrollment>> => {
  return apiClient(`/enrollments/${encodeURIComponent(enrollmentId)}`, {
    method: "DELETE",
  });
};

export const createCourseOrder = async (
  payload: CreateOrderPayload,
): Promise<ApiResponse<CreateOrderResponse>> => {
  return apiClient("/orders", {
    method: "POST",
    body: payload,
  });
};
