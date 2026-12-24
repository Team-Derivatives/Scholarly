import apiClient from "@/lib/apiClient";
import type {
  AssignmentRecord,
  AssignmentSubmissionRecord,
  CreateAssignmentPayload,
  CreateSubmissionPayload,
  ListAssignmentsQuery,
  UpdateAssignmentPayload,
  UpdateSubmissionPayload,
} from "@/types/assignment.types";
import type { ApiResponse } from "@/types/common.types";

export const getAssignmentsByLesson = async (
  lessonId: string,
  params?: ListAssignmentsQuery,
): Promise<ApiResponse<AssignmentRecord[]>> => {
  return apiClient(`/assignments/lesson/${encodeURIComponent(lessonId)}`, {
    method: "GET",
    query: { page: params?.page ?? 1, limit: params?.limit ?? 50 },
  });
};

export const getAssignmentById = async (
  assignmentId: string,
): Promise<ApiResponse<AssignmentRecord>> => {
  return apiClient(`/assignments/${encodeURIComponent(assignmentId)}`, {
    method: "GET",
  });
};

export const createAssignment = async (
  payload: CreateAssignmentPayload,
): Promise<ApiResponse<AssignmentRecord>> => {
  return apiClient("/assignments", {
    method: "POST",
    body: payload,
  });
};

export const updateAssignment = async (
  assignmentId: string,
  payload: UpdateAssignmentPayload,
): Promise<ApiResponse<AssignmentRecord>> => {
  return apiClient(`/assignments/${encodeURIComponent(assignmentId)}`, {
    method: "PATCH",
    body: payload,
  });
};

export const deleteAssignment = async (
  assignmentId: string,
): Promise<ApiResponse<null>> => {
  return apiClient(`/assignments/${encodeURIComponent(assignmentId)}`, {
    method: "DELETE",
  });
};

export const getMySubmissions = async (
  params?: ListAssignmentsQuery,
): Promise<ApiResponse<AssignmentSubmissionRecord[]>> => {
  return apiClient("/assignments/my-submissions", {
    method: "GET",
    query: { page: params?.page ?? 1, limit: params?.limit ?? 50 },
  });
};

export const createAssignmentSubmission = async (
  assignmentId: string,
  payload: CreateSubmissionPayload,
): Promise<ApiResponse<AssignmentSubmissionRecord>> => {
  return apiClient(
    `/assignments/${encodeURIComponent(assignmentId)}/submissions`,
    {
      method: "POST",
      body: payload,
    },
  );
};

export const updateAssignmentSubmission = async (
  submissionId: string,
  payload: UpdateSubmissionPayload,
): Promise<ApiResponse<AssignmentSubmissionRecord>> => {
  return apiClient(
    `/assignments/submissions/${encodeURIComponent(submissionId)}`,
    {
      method: "PATCH",
      body: payload,
    },
  );
};
