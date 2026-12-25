import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createCategory,
  createCourse,
  deleteCategory,
  deleteCourse,
  deleteUser,
  getAdminAnalytics,
  getAdminCourses,
  getAiEvaluations,
  getCategories,
  getCourseDetails,
  getMyOrders,
  getNotifications,
  getOrderById,
  getOrders,
  getRefunds,
  getSignedUploadParams,
  getUserById,
  getUsers,
  inviteUser,
  issuePaymentRefund,
  reviewAiEvaluation,
  updateCategory,
  updateCourse,
  updateCourseStatus,
  updateMe,
  updateUserRole,
  updateUserStatus,
  uploadFileToCloudinary,
} from "@/api/admin.api";
import { revokeSession } from "@/api/auth.api";
import type {
  AdminCoursesQueryParams,
  AdminOrdersQueryParams,
  AdminRefundsQueryParams,
  AdminUsersQueryParams,
  AiEvaluationStatus,
  CategoryQueryParams,
  CourseStatus,
  CreateCategoryPayload,
  CreateCoursePayload,
  CreateRefundPayload,
  InviteUserPayload,
  MyOrdersQueryParams,
  ReviewAiEvaluationPayload,
  UpdateCategoryPayload,
  UpdateCoursePayload,
  UpdateMyProfilePayload,
} from "@/types/admin.types";
import type { UserRole } from "@/types/auth.types";

export function getAdminApiError(error: unknown, fallback: string): string {
  const err = error as {
    data?: {
      message?: string;
      errors?: Array<{ path?: string; message?: string }>;
      error?: { message?: string };
    };
    message?: string;
    status?: number;
    response?: { status?: number };
  };
  return (
    err?.data?.errors?.[0]?.message ||
    err?.data?.error?.message ||
    err?.data?.message ||
    err?.message ||
    fallback
  );
}

// ── Analytics & Notifications ────────────────────────────────────────────────

export const useAdminAnalytics = (params?: { from?: string; to?: string }) => {
  return useQuery({
    queryKey: ["admin", "analytics", params],
    queryFn: () => getAdminAnalytics(params),
    retry: false,
  });
};

export const useAdminNotifications = (params?: {
  isRead?: boolean;
  page?: number;
  limit?: number;
}) => {
  return useQuery({
    queryKey: ["admin", "notifications", params],
    queryFn: () => getNotifications(params),
    retry: false,
  });
};

// ── AI Evaluations ───────────────────────────────────────────────────────────

export const useAiEvaluations = (
  params?: { status?: AiEvaluationStatus; page?: number; limit?: number },
  enabled = true,
) => {
  return useQuery({
    queryKey: ["admin", "ai-evaluations", params],
    queryFn: () => getAiEvaluations(params),
    enabled,
    retry: false,
  });
};

export const useReviewAiEvaluation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      evaluationId,
      payload,
    }: {
      evaluationId: string;
      payload: ReviewAiEvaluationPayload;
    }) => reviewAiEvaluation(evaluationId, payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "ai-evaluations"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "analytics"] });
      toast.success("Evaluation Reviewed", {
        description: res.message || "AI evaluation status updated.",
      });
    },
    onError: (error) => {
      toast.error("Review Failed", {
        description: getAdminApiError(
          error,
          "Could not update AI evaluation.",
        ),
      });
    },
  });
};

// ── Profile & Sessions ───────────────────────────────────────────────────────

export const useUpdateMe = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateMyProfilePayload) => updateMe(payload),
    onSuccess: (res) => {
      if (res.data) {
        queryClient.setQueryData(["user"], (prev: unknown) => {
          const existing = prev as { success?: boolean; message?: string; data?: Record<string, unknown> } | undefined;
          return {
            success: true,
            message: res.message,
            data: { ...(existing?.data ?? {}), ...res.data },
          };
        });
      }
      queryClient.invalidateQueries({ queryKey: ["user"] });
      toast.success("Profile Updated", {
        description: res.message || "Your profile changes have been saved.",
      });
    },
    onError: (error) => {
      toast.error("Update Failed", {
        description: getAdminApiError(error, "Could not update profile."),
      });
    },
  });
};

export const useUploadAvatar = () => {
  const updateProfile = useUpdateMe();

  return useMutation({
    mutationFn: async (file: File) => {
      const signedRes = await getSignedUploadParams({
        folder: "avatars",
        resourceType: "image",
      });
      if (!signedRes.data) {
        throw new Error("Signed upload parameters were not returned.");
      }
      const secureUrl = await uploadFileToCloudinary(file, signedRes.data);
      const updated = await updateProfile.mutateAsync({ image: secureUrl });
      return updated;
    },
    onError: (error) => {
      toast.error("Avatar Upload Failed", {
        description: getAdminApiError(
          error,
          "Signed upload endpoint is unavailable or upload failed.",
        ),
      });
    },
  });
};

export const useRevokeAllOtherSessions = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (sessionIds: string[]) => {
      const results = await Promise.allSettled(
        sessionIds.map((id) => revokeSession(id)),
      );
      const succeeded = results.filter((r) => r.status === "fulfilled").length;
      const failed = results.length - succeeded;
      return { succeeded, failed, total: results.length };
    },
    onSuccess: ({ succeeded, failed }) => {
      queryClient.invalidateQueries({ queryKey: ["auth-sessions"] });
      if (failed === 0) {
        toast.success("Other Sessions Revoked", {
          description: `Signed out ${succeeded} device${succeeded === 1 ? "" : "s"}.`,
        });
      } else {
        toast.warning("Partial Success", {
          description: `Signed out ${succeeded} device${succeeded === 1 ? "" : "s"}; ${failed} failed.`,
        });
      }
    },
    onError: (error) => {
      toast.error("Revoke Failed", {
        description: getAdminApiError(
          error,
          "Could not revoke other sessions.",
        ),
      });
    },
  });
};

// ── Users ────────────────────────────────────────────────────────────────────

export const useAdminUsers = (params?: AdminUsersQueryParams) => {
  return useQuery({
    queryKey: ["admin", "users", params],
    queryFn: () => getUsers(params),
    retry: false,
  });
};

export const useAdminUser = (userId: string | null) => {
  return useQuery({
    queryKey: ["admin", "user", userId],
    queryFn: () => getUserById(userId as string),
    enabled: Boolean(userId),
    retry: false,
  });
};

export const useInviteUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: InviteUserPayload) => inviteUser(payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "analytics"] });
      toast.success("User Invited", {
        description:
          res.message ||
          "Account created. Verification OTP has been sent to the user.",
      });
    },
    onError: (error) => {
      toast.error("Invite Failed", {
        description: getAdminApiError(error, "Could not create user account."),
      });
    },
  });
};

export const useUpdateUserRole = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: UserRole }) =>
      updateUserRole(userId, { role }),
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "user", vars.userId] });
      toast.success("Role Updated", {
        description: res.message || `User role changed to ${vars.role}.`,
      });
    },
    onError: (error) => {
      toast.error("Role Update Failed", {
        description: getAdminApiError(error, "Could not update user role."),
      });
    },
  });
};

export const useUpdateUserStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, isActive }: { userId: string; isActive: boolean }) =>
      updateUserStatus(userId, { isActive }),
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "user", vars.userId] });
      toast.success(vars.isActive ? "User Activated" : "User Deactivated", {
        description:
          res.message ||
          `Account is now ${vars.isActive ? "active" : "inactive"}.`,
      });
    },
    onError: (error) => {
      toast.error("Status Update Failed", {
        description: getAdminApiError(error, "Could not update user status."),
      });
    },
  });
};

export const useDeleteUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => deleteUser(userId),
    onSuccess: (res, userId) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "user", userId] });
      toast.success("User Deactivated", {
        description:
          res.message || "User deactivated and active sessions revoked.",
      });
    },
    onError: (error) => {
      toast.error("Action Failed", {
        description: getAdminApiError(error, "Could not deactivate user."),
      });
    },
  });
};

export type BulkUserAction =
  | { type: "role"; userIds: string[]; role: UserRole }
  | { type: "activate"; userIds: string[] }
  | { type: "deactivate"; userIds: string[] }
  | { type: "revoke"; userIds: string[] };

export const useBulkUsersAction = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (action: BulkUserAction) => {
      const promises = action.userIds.map((userId) => {
        if (action.type === "role") {
          return updateUserRole(userId, { role: action.role });
        }
        if (action.type === "activate") {
          return updateUserStatus(userId, { isActive: true });
        }
        if (action.type === "deactivate") {
          return updateUserStatus(userId, { isActive: false });
        }
        return deleteUser(userId);
      });

      const results = await Promise.allSettled(promises);
      const succeeded = results.filter((r) => r.status === "fulfilled").length;
      const failed = results.length - succeeded;
      return { succeeded, failed, actionType: action.type };
    },
    onSuccess: ({ succeeded, failed, actionType }) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "analytics"] });

      const verbMap: Record<BulkUserAction["type"], string> = {
        role: "Updated role for",
        activate: "Activated",
        deactivate: "Deactivated",
        revoke: "Revoked sessions & deactivated",
      };

      if (failed === 0) {
        toast.success("Bulk Action Complete", {
          description: `${verbMap[actionType]} ${succeeded} user${succeeded === 1 ? "" : "s"}.`,
        });
      } else {
        toast.warning("Partial Success", {
          description: `${verbMap[actionType]} ${succeeded} user${succeeded === 1 ? "" : "s"}; ${failed} failed.`,
        });
      }
    },
    onError: (error) => {
      toast.error("Bulk Action Failed", {
        description: getAdminApiError(error, "Could not complete bulk action."),
      });
    },
  });
};

// ── Categories ───────────────────────────────────────────────────────────────

export const useCategories = (params?: CategoryQueryParams) => {
  return useQuery({
    queryKey: ["admin", "categories", params],
    queryFn: () => getCategories(params),
    retry: false,
  });
};

export const useCreateCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateCategoryPayload) => createCategory(payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
      toast.success("Category Created", {
        description: res.message || "Category added successfully.",
      });
    },
    onError: (error) => {
      toast.error("Create Failed", {
        description: getAdminApiError(error, "Could not create category."),
      });
    },
  });
};

export const useUpdateCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      categoryId,
      payload,
    }: {
      categoryId: string;
      payload: UpdateCategoryPayload;
    }) => updateCategory(categoryId, payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
      toast.success("Category Updated", {
        description: res.message || "Category changes saved.",
      });
    },
    onError: (error) => {
      toast.error("Update Failed", {
        description: getAdminApiError(error, "Could not update category."),
      });
    },
  });
};

export const useDeleteCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (categoryId: string) => deleteCategory(categoryId),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
      toast.success("Category Deleted", {
        description: res.message || "Category deleted and courses unlinked.",
      });
    },
    onError: (error) => {
      toast.error("Delete Failed", {
        description: getAdminApiError(error, "Could not delete category."),
      });
    },
  });
};

// ── Courses ──────────────────────────────────────────────────────────────────

export const useAdminCourses = (params?: AdminCoursesQueryParams) => {
  return useQuery({
    queryKey: ["admin", "courses", params],
    queryFn: () => getAdminCourses(params),
    retry: false,
  });
};

export const useCourseDetails = (slugOrId: string | null) => {
  return useQuery({
    queryKey: ["admin", "course", slugOrId],
    queryFn: () => getCourseDetails(slugOrId as string),
    enabled: Boolean(slugOrId),
    retry: false,
  });
};

export const useCreateCourse = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateCoursePayload) => createCourse(payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "courses"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "analytics"] });
      toast.success("Course Created", {
        description: res.message || "Course created in DRAFT status.",
      });
    },
    onError: (error) => {
      toast.error("Create Failed", {
        description: getAdminApiError(error, "Could not create course."),
      });
    },
  });
};

export const useUpdateCourse = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      courseId,
      payload,
    }: {
      courseId: string;
      payload: UpdateCoursePayload;
    }) => updateCourse(courseId, payload),
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "courses"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "course", vars.courseId] });
      toast.success("Course Updated", {
        description: res.message || "Course details saved.",
      });
    },
    onError: (error) => {
      toast.error("Update Failed", {
        description: getAdminApiError(error, "Could not update course."),
      });
    },
  });
};

export const useUpdateCourseStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      courseId,
      status,
    }: {
      courseId: string;
      status: CourseStatus;
    }) => updateCourseStatus(courseId, { status }),
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "courses"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "course", vars.courseId] });
      queryClient.invalidateQueries({ queryKey: ["admin", "analytics"] });
      toast.success("Course Status Updated", {
        description: res.message || `Course moved to ${vars.status}.`,
      });
    },
    onError: (error) => {
      toast.error("Moderation Failed", {
        description: getAdminApiError(error, "Could not update course status."),
      });
    },
  });
};

export const useBulkCoursesStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      courseIds,
      status,
    }: {
      courseIds: string[];
      status: CourseStatus;
    }) => {
      const results = await Promise.allSettled(
        courseIds.map((id) => updateCourseStatus(id, { status })),
      );
      const succeeded = results.filter((r) => r.status === "fulfilled").length;
      const failed = results.length - succeeded;
      return { succeeded, failed, status };
    },
    onSuccess: ({ succeeded, failed, status }) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "courses"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "analytics"] });
      if (failed === 0) {
        toast.success("Bulk Moderation Complete", {
          description: `Set ${succeeded} course${succeeded === 1 ? "" : "s"} to ${status}.`,
        });
      } else {
        toast.warning("Partial Success", {
          description: `Updated ${succeeded} course${succeeded === 1 ? "" : "s"}; ${failed} failed.`,
        });
      }
    },
    onError: (error) => {
      toast.error("Bulk Moderation Failed", {
        description: getAdminApiError(error, "Could not update courses."),
      });
    },
  });
};

export const useDeleteCourse = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (courseId: string) => deleteCourse(courseId),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "courses"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "analytics"] });
      toast.success("Course Removed", {
        description: res.message || "Course deleted or archived.",
      });
    },
    onError: (error) => {
      toast.error("Delete Failed", {
        description: getAdminApiError(error, "Could not delete course."),
      });
    },
  });
};

// ── Orders & Refunds ─────────────────────────────────────────────────────────

export const useAdminOrders = (
  params?: AdminOrdersQueryParams,
  enabled = true,
) => {
  return useQuery({
    queryKey: ["admin", "orders", params],
    queryFn: () => getOrders(params),
    enabled,
    retry: false,
  });
};

export const useMyOrders = (params?: MyOrdersQueryParams) => {
  return useQuery({
    queryKey: ["student", "orders", params],
    queryFn: () => getMyOrders(params),
    retry: false,
  });
};

export const useOrderDetails = (orderId: string | null) => {
  return useQuery({
    queryKey: ["admin", "order", orderId],
    queryFn: () => getOrderById(orderId as string),
    enabled: Boolean(orderId),
    retry: false,
  });
};

export const useAdminRefunds = (
  params?: AdminRefundsQueryParams,
  enabled = true,
) => {
  return useQuery({
    queryKey: ["admin", "refunds", params],
    queryFn: () => getRefunds(params),
    enabled,
    retry: false,
  });
};

export const useIssueRefund = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      paymentId,
      payload,
    }: {
      paymentId: string;
      payload: CreateRefundPayload;
    }) => issuePaymentRefund(paymentId, payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "refunds"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "analytics"] });
      toast.success("Refund Issued", {
        description:
          res.message || "Payment refunded and linked enrollment cancelled.",
      });
    },
    onError: (error) => {
      toast.error("Refund Failed", {
        description: getAdminApiError(error, "Could not issue refund."),
      });
    },
  });
};
