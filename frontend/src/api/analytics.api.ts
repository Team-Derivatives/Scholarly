import apiClient from "@/lib/apiClient";
import type {
  InstructorAnalyticsData,
  StudentAnalyticsData,
} from "@/types/analytics.types";
import type { ApiResponse } from "@/types/common.types";

export const getStudentAnalytics = async (): Promise<
  ApiResponse<StudentAnalyticsData>
> => {
  return apiClient("/analytics/student", {
    method: "GET",
  });
};

export const getInstructorAnalytics = async (params?: {
  courseId?: string;
}): Promise<ApiResponse<InstructorAnalyticsData>> => {
  return apiClient("/analytics/instructor", {
    method: "GET",
    query: params?.courseId ? { courseId: params.courseId } : undefined,
  });
};
