import apiClient from "@/lib/apiClient";
import type {
  AttendanceSessionDetail,
  AttendanceSessionsQueryParams,
  AttendanceStatus,
  CourseAttendanceSessionsResponse,
  CreateAttendanceSessionPayload,
  StudentCourseAttendanceData,
} from "@/types/attendance.types";
import type { ApiResponse } from "@/types/common.types";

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

export const getCourseAttendanceSessions = async (
  courseId: string,
  params?: AttendanceSessionsQueryParams,
): Promise<ApiResponse<CourseAttendanceSessionsResponse>> => {
  return apiClient(
    `/courses/${encodeURIComponent(courseId)}/attendance-sessions`,
    {
      method: "GET",
      query: cleanQueryParams(params),
    },
  );
};

export const createAttendanceSession = async (
  courseId: string,
  payload: CreateAttendanceSessionPayload,
): Promise<ApiResponse<AttendanceSessionDetail>> => {
  return apiClient(
    `/courses/${encodeURIComponent(courseId)}/attendance-sessions`,
    {
      method: "POST",
      body: payload,
    },
  );
};

export const getAttendanceSessionById = async (
  sessionId: string,
): Promise<ApiResponse<AttendanceSessionDetail>> => {
  return apiClient(`/attendance-sessions/${encodeURIComponent(sessionId)}`, {
    method: "GET",
  });
};

export const updateAttendanceRecord = async (
  recordId: string,
  status: AttendanceStatus,
): Promise<ApiResponse<unknown>> => {
  return apiClient(`/attendance-records/${encodeURIComponent(recordId)}`, {
    method: "PATCH",
    body: { status },
  });
};

export const deleteAttendanceSession = async (
  sessionId: string,
): Promise<ApiResponse<{ id: string }>> => {
  return apiClient(`/attendance-sessions/${encodeURIComponent(sessionId)}`, {
    method: "DELETE",
  });
};

export const getMyCourseAttendance = async (
  courseId: string,
): Promise<ApiResponse<StudentCourseAttendanceData>> => {
  return apiClient(`/courses/${encodeURIComponent(courseId)}/attendance/me`, {
    method: "GET",
  });
};
