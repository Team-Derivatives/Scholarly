import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  deleteNotification,
  getMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/api/notification.api";
import { getAdminApiError } from "@/hooks/admin.hooks";
import type { ApiResponse } from "@/types/common.types";
import type {
  ListNotificationsParams,
  NotificationsListData,
} from "@/types/notification.types";

export const notificationsQueryKey = (params?: ListNotificationsParams) =>
  ["notifications", params] as const;

export const useMyNotifications = (
  params?: ListNotificationsParams,
  enabled = true,
  refetchInterval: number | false = false,
) => {
  return useQuery({
    queryKey: notificationsQueryKey(params),
    queryFn: () => getMyNotifications(params),
    enabled,
    refetchInterval,
    retry: false,
  });
};

export const useMarkNotificationRead = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["notifications"] });
      const snapshots = queryClient.getQueriesData<
        ApiResponse<NotificationsListData>
      >({ queryKey: ["notifications"] });

      queryClient.setQueriesData<ApiResponse<NotificationsListData>>(
        { queryKey: ["notifications"] },
        (old) => {
          if (!old?.data?.notifications) return old;
          const target = old.data.notifications.find((n) => n.id === id);
          const wasUnread = Boolean(target && !target.isRead);
          return {
            ...old,
            data: {
              notifications: old.data.notifications.map((n) =>
                n.id === id ? { ...n, isRead: true } : n,
              ),
              unreadCount: Math.max(
                0,
                old.data.unreadCount - (wasUnread ? 1 : 0),
              ),
            },
          };
        },
      );

      return { snapshots };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.snapshots) {
        for (const [key, data] of ctx.snapshots) {
          queryClient.setQueryData(key, data);
        }
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
};

export const useMarkAllNotificationsRead = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => markAllNotificationsRead(),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["notifications"] });
      const snapshots = queryClient.getQueriesData<
        ApiResponse<NotificationsListData>
      >({ queryKey: ["notifications"] });

      queryClient.setQueriesData<ApiResponse<NotificationsListData>>(
        { queryKey: ["notifications"] },
        (old) => {
          if (!old?.data?.notifications) return old;
          return {
            ...old,
            data: {
              notifications: old.data.notifications.map((n) => ({
                ...n,
                isRead: true,
              })),
              unreadCount: 0,
            },
          };
        },
      );

      return { snapshots };
    },
    onError: (error, _vars, ctx) => {
      if (ctx?.snapshots) {
        for (const [key, data] of ctx.snapshots) {
          queryClient.setQueryData(key, data);
        }
      }
      toast.error("Action Failed", {
        description: getAdminApiError(
          error,
          "Could not mark notifications as read.",
        ),
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
};

export const useDeleteNotification = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteNotification(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["notifications"] });
      const snapshots = queryClient.getQueriesData<
        ApiResponse<NotificationsListData>
      >({ queryKey: ["notifications"] });

      queryClient.setQueriesData<ApiResponse<NotificationsListData>>(
        { queryKey: ["notifications"] },
        (old) => {
          if (!old?.data?.notifications) return old;
          const target = old.data.notifications.find((n) => n.id === id);
          const wasUnread = Boolean(target && !target.isRead);
          return {
            ...old,
            data: {
              notifications: old.data.notifications.filter((n) => n.id !== id),
              unreadCount: Math.max(
                0,
                old.data.unreadCount - (wasUnread ? 1 : 0),
              ),
            },
          };
        },
      );

      return { snapshots };
    },
    onError: (error, _id, ctx) => {
      if (ctx?.snapshots) {
        for (const [key, data] of ctx.snapshots) {
          queryClient.setQueryData(key, data);
        }
      }
      toast.error("Delete Failed", {
        description: getAdminApiError(error, "Could not delete notification."),
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
};
