import apiClient from "@/lib/apiClient";
import type { ApiResponse } from "@/types/common.types";
import type {
  ListNotificationsParams,
  NotificationRecord,
  NotificationsListData,
} from "@/types/notification.types";

const cleanParams = (
  params?: object,
): Record<string, string | number | boolean> | undefined => {
  if (!params) return undefined;
  const entries = Object.entries(params).filter(
    ([, val]) => val !== undefined && val !== null && val !== "",
  );
  return entries.length
    ? (Object.fromEntries(entries) as Record<string, string | number | boolean>)
    : undefined;
};

export const getMyNotifications = async (
  params?: ListNotificationsParams,
): Promise<ApiResponse<NotificationsListData>> => {
  return apiClient("/notifications", {
    method: "GET",
    query: cleanParams(params),
  });
};

export const markNotificationRead = async (
  id: string,
): Promise<ApiResponse<NotificationRecord>> => {
  return apiClient(`/notifications/${encodeURIComponent(id)}/read`, {
    method: "PATCH",
  });
};

export const markAllNotificationsRead = async (): Promise<
  ApiResponse<{ updatedCount: number }>
> => {
  return apiClient("/notifications/read-all", {
    method: "PATCH",
  });
};

export const deleteNotification = async (
  id: string,
): Promise<ApiResponse<null>> => {
  return apiClient(`/notifications/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
};
