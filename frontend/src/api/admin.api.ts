import apiClient from "@/lib/apiClient";
import { isDevMockDataEnabled } from "@/lib/authUtils";
import {
  mockDeleteUser,
  mockGetAiEvaluations,
  mockGetAnalytics,
  mockGetOrderById,
  mockGetOrders,
  mockGetRefunds,
  mockGetUserById,
  mockGetUsers,
  mockInviteUser,
  mockIssueRefund,
  mockReviewAiEvaluation,
  mockUpdateMe,
  mockUpdateUserRole,
  mockUpdateUserStatus,
} from "@/lib/devMockStore";
import type {
  AdminAnalyticsData,
  AdminCourse,
  AdminCourseDetail,
  AdminCoursesQueryParams,
  AdminOrder,
  AdminOrdersQueryParams,
  AdminRefund,
  AdminRefundsQueryParams,
  AdminUser,
  AdminUserDetail,
  AdminUsersQueryParams,
  AiEvaluation,
  AiEvaluationStatus,
  Category,
  CategoryQueryParams,
  CreateCategoryPayload,
  CreateCoursePayload,
  CreateRefundPayload,
  InviteUserPayload,
  NotificationRecord,
  ReviewAiEvaluationPayload,
  SignedUploadRequest,
  SignedUploadResponse,
  UpdateCategoryPayload,
  UpdateCoursePayload,
  UpdateCourseStatusPayload,
  UpdateMyProfilePayload,
  UpdateUserRolePayload,
  UpdateUserStatusPayload,
} from "@/types/admin.types";
import type { User } from "@/types/auth.types";
import type { ApiResponse } from "@/types/common.types";

function cleanParams<T extends object>(params?: T): Record<string, string | number | boolean> | undefined {
  if (!params) return undefined;
  const cleaned: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "" || value === "ALL") {
      continue;
    }
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      cleaned[key] = value;
    }
  }
  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

// ── Profile & Users ──────────────────────────────────────────────────────────

export const updateMe = async (
  payload: UpdateMyProfilePayload,
): Promise<ApiResponse<User>> => {
  if (isDevMockDataEnabled()) {
    const mock = await mockUpdateMe(payload);
    if (mock) return mock;
  }
  return apiClient("/users/me", {
    method: "PATCH",
    body: payload,
  });
};

export const getUsers = async (
  params?: AdminUsersQueryParams,
): Promise<ApiResponse<AdminUser[]>> => {
  if (isDevMockDataEnabled()) {
    const mock = await mockGetUsers(params);
    if (mock) return mock;
  }
  return apiClient("/users", {
    method: "GET",
    query: cleanParams(params),
  });
};

export const getUserById = async (
  userId: string,
): Promise<ApiResponse<AdminUserDetail>> => {
  if (isDevMockDataEnabled()) {
    const mock = await mockGetUserById(userId);
    if (mock) return mock;
  }
  return apiClient(`/users/${userId}`, {
    method: "GET",
  });
};

export const updateUserRole = async (
  userId: string,
  payload: UpdateUserRolePayload,
): Promise<ApiResponse<AdminUser>> => {
  if (isDevMockDataEnabled()) {
    const mock = await mockUpdateUserRole(userId, payload);
    if (mock) return mock;
  }
  return apiClient(`/users/${userId}/role`, {
    method: "PATCH",
    body: payload,
  });
};

export const updateUserStatus = async (
  userId: string,
  payload: UpdateUserStatusPayload,
): Promise<ApiResponse<AdminUser>> => {
  if (isDevMockDataEnabled()) {
    const mock = await mockUpdateUserStatus(userId, payload);
    if (mock) return mock;
  }
  return apiClient(`/users/${userId}/status`, {
    method: "PATCH",
    body: payload,
  });
};

export const deleteUser = async (
  userId: string,
): Promise<ApiResponse<{ id: string; isActive?: boolean; isDeleted?: boolean }>> => {
  if (isDevMockDataEnabled()) {
    const mock = await mockDeleteUser(userId);
    if (mock) return mock;
  }
  return apiClient(`/users/${userId}`, {
    method: "DELETE",
  });
};

export const inviteUser = async (
  payload: InviteUserPayload,
): Promise<ApiResponse<User>> => {
  if (isDevMockDataEnabled()) {
    const mock = await mockInviteUser(payload);
    if (mock) return mock;
  }
  return apiClient("/auth/sign-up/email", {
    method: "POST",
    body: payload,
  });
};

// ── Categories (live backend) ────────────────────────────────────────────────

export const getCategories = async (
  params?: CategoryQueryParams,
): Promise<ApiResponse<Category[]>> => {
  return apiClient("/categories", {
    method: "GET",
    query: cleanParams(params),
  });
};

export const getCategoryById = async (
  categoryId: string,
): Promise<ApiResponse<Category>> => {
  return apiClient(`/categories/${categoryId}`, {
    method: "GET",
  });
};

export const createCategory = async (
  payload: CreateCategoryPayload,
): Promise<ApiResponse<Category>> => {
  return apiClient("/categories", {
    method: "POST",
    body: payload,
  });
};

export const updateCategory = async (
  categoryId: string,
  payload: UpdateCategoryPayload,
): Promise<ApiResponse<Category>> => {
  return apiClient(`/categories/${categoryId}`, {
    method: "PATCH",
    body: payload,
  });
};

export const deleteCategory = async (
  categoryId: string,
): Promise<ApiResponse<Category>> => {
  return apiClient(`/categories/${categoryId}`, {
    method: "DELETE",
  });
};

// ── Courses (live backend — PR #14) ──────────────────────────────────────────

export const getAdminCourses = async (
  params?: AdminCoursesQueryParams,
): Promise<ApiResponse<AdminCourse[]>> => {
  return apiClient("/courses", {
    method: "GET",
    query: cleanParams(params),
  });
};

export const getCourseDetails = async (
  slugOrId: string,
): Promise<ApiResponse<AdminCourseDetail>> => {
  return apiClient(`/courses/${slugOrId}`, {
    method: "GET",
  });
};

export const createCourse = async (
  payload: CreateCoursePayload,
): Promise<ApiResponse<AdminCourse>> => {
  return apiClient("/courses", {
    method: "POST",
    body: payload,
  });
};

export const updateCourse = async (
  courseId: string,
  payload: UpdateCoursePayload,
): Promise<ApiResponse<AdminCourse>> => {
  return apiClient(`/courses/${courseId}`, {
    method: "PATCH",
    body: payload,
  });
};

export const updateCourseStatus = async (
  courseId: string,
  payload: UpdateCourseStatusPayload,
): Promise<ApiResponse<AdminCourse>> => {
  return apiClient(`/courses/${courseId}/status`, {
    method: "PATCH",
    body: payload,
  });
};

export const deleteCourse = async (
  courseId: string,
): Promise<ApiResponse<{ id: string }>> => {
  return apiClient(`/courses/${courseId}`, {
    method: "DELETE",
  });
};

// ── Orders & Refunds ─────────────────────────────────────────────────────────

export const getOrders = async (
  params?: AdminOrdersQueryParams,
): Promise<ApiResponse<AdminOrder[]>> => {
  if (isDevMockDataEnabled()) {
    const mock = await mockGetOrders(params);
    if (mock) return mock;
  }
  return apiClient("/orders", {
    method: "GET",
    query: cleanParams(params),
  });
};

export const getOrderById = async (
  orderId: string,
): Promise<ApiResponse<AdminOrder>> => {
  if (isDevMockDataEnabled()) {
    const mock = await mockGetOrderById(orderId);
    if (mock) return mock;
  }
  return apiClient(`/orders/${orderId}`, {
    method: "GET",
  });
};

export const getRefunds = async (
  params?: AdminRefundsQueryParams,
): Promise<ApiResponse<AdminRefund[]>> => {
  if (isDevMockDataEnabled()) {
    const mock = await mockGetRefunds(params);
    if (mock) return mock;
  }
  return apiClient("/refunds", {
    method: "GET",
    query: cleanParams(params),
  });
};

export const issuePaymentRefund = async (
  paymentId: string,
  payload: CreateRefundPayload,
): Promise<ApiResponse<AdminRefund>> => {
  if (isDevMockDataEnabled()) {
    const mock = await mockIssueRefund(paymentId, payload);
    if (mock) return mock;
  }
  return apiClient(`/payments/${paymentId}/refunds`, {
    method: "POST",
    body: payload,
  });
};

// ── Analytics, Notifications, AI Evaluations, Uploads ────────────────────────

export const getAdminAnalytics = async (params?: {
  from?: string;
  to?: string;
}): Promise<ApiResponse<AdminAnalyticsData>> => {
  if (isDevMockDataEnabled()) {
    const mock = await mockGetAnalytics();
    if (mock) return mock;
  }
  return apiClient("/analytics/admin", {
    method: "GET",
    query: cleanParams(params),
  });
};

export const getNotifications = async (params?: {
  isRead?: boolean;
  page?: number;
  limit?: number;
}): Promise<ApiResponse<NotificationRecord[]>> => {
  return apiClient("/notifications", {
    method: "GET",
    query: cleanParams(params),
  });
};

export const getAiEvaluations = async (params?: {
  status?: AiEvaluationStatus;
  page?: number;
  limit?: number;
}): Promise<ApiResponse<AiEvaluation[]>> => {
  if (isDevMockDataEnabled()) {
    const mock = await mockGetAiEvaluations(params?.status);
    if (mock) return mock;
  }
  return apiClient("/ai/evaluations", {
    method: "GET",
    query: cleanParams(params),
  });
};

export const reviewAiEvaluation = async (
  evaluationId: string,
  payload: ReviewAiEvaluationPayload,
): Promise<ApiResponse<AiEvaluation>> => {
  if (isDevMockDataEnabled()) {
    const mock = await mockReviewAiEvaluation(evaluationId, payload);
    if (mock) return mock;
  }
  return apiClient(`/ai/evaluations/${evaluationId}/review`, {
    method: "PATCH",
    body: payload,
  });
};

export const getSignedUploadParams = async (
  payload: SignedUploadRequest,
): Promise<ApiResponse<SignedUploadResponse>> => {
  return apiClient("/uploads/sign", {
    method: "POST",
    body: payload,
  });
};

export interface CloudinaryUploadOptions {
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}

export const uploadFileToCloudinary = async (
  file: File,
  signed: SignedUploadResponse,
  options?: CloudinaryUploadOptions,
): Promise<string> => {
  const resourceType =
    file.type.startsWith("video/")
      ? "video"
      : file.type.startsWith("image/")
        ? "image"
        : "raw";
  const endpoint =
    signed.uploadUrl ||
    `https://api.cloudinary.com/v1_1/${signed.cloudName}/${resourceType}/upload`;

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", signed.apiKey);
  formData.append("timestamp", String(signed.timestamp));
  formData.append("signature", signed.signature);
  if (signed.folder) formData.append("folder", signed.folder);
  if (signed.publicId) formData.append("public_id", signed.publicId);

  return new Promise<string>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", endpoint);

    const onAbort = () => {
      xhr.abort();
      reject(new DOMException("Upload cancelled", "AbortError"));
    };

    if (options?.signal) {
      if (options.signal.aborted) {
        reject(new DOMException("Upload cancelled", "AbortError"));
        return;
      }
      options.signal.addEventListener("abort", onAbort, { once: true });
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && options?.onProgress) {
        const percent = Math.min(
          100,
          Math.max(0, Math.round((event.loaded / event.total) * 100)),
        );
        options.onProgress(percent);
      }
    };

    xhr.onload = () => {
      options?.signal?.removeEventListener("abort", onAbort);
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new Error(`Upload failed with status ${xhr.status}`));
        return;
      }
      try {
        const data = JSON.parse(xhr.responseText) as {
          secure_url?: string;
          url?: string;
        };
        const secureUrl = data.secure_url || data.url;
        if (!secureUrl) {
          reject(new Error("Upload response did not include a file URL."));
          return;
        }
        options?.onProgress?.(100);
        resolve(secureUrl);
      } catch {
        reject(new Error("Invalid response from upload server."));
      }
    };

    xhr.onerror = () => {
      options?.signal?.removeEventListener("abort", onAbort);
      reject(new Error("Network error while uploading file."));
    };

    xhr.send(formData);
  });
};
