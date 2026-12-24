import type { NotificationRecord, NotificationType } from "./admin.types";

export type { NotificationRecord, NotificationType };

export interface NotificationsListData {
  notifications: NotificationRecord[];
  unreadCount: number;
}

export interface ListNotificationsParams {
  page?: number;
  limit?: number;
  isRead?: boolean;
  type?: NotificationType;
}
