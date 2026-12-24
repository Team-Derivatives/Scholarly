import type { notification_type } from "../../../generated/prisma/client.js";

export interface ICreateNotificationPayload {
	userId: string;
	title: string;
	message?: string;
	type?: notification_type;
	/** Optional realtime socket event name (e.g. "grade:published") */
	socketEvent?: string;
	/** Extra data sent only via socket without saving to DB */
	socketData?: Record<string, unknown>;
}

export interface INotificationQuery {
	page?: number;
	limit?: number;
	isRead?: boolean;
	type?: notification_type;
}