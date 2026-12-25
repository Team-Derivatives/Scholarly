import type { Prisma } from "../../../generated/prisma/client.js";
import httpStatus from "http-status";
import { prisma } from "../../lib/prisma.js";
import { emitToUser } from "../../lib/socket.js";
import { AppError } from "../../utils/AppError.js";
import type {
	ICreateNotificationPayload,
	INotificationQuery,
} from "./notification.interface.js";

const createNotification = async (payload: ICreateNotificationPayload) => {
	const notification = await prisma.notification.create({
		data: {
			userId: payload.userId,
			title: payload.title,
			message: payload.message,
			type: payload.type,
		},
	});

	// Always emit general notification event
	emitToUser(payload.userId, "notification:new", notification);

	// Optionally emit a specific domain event (e.g. submission:new, grade:published)
	if (payload.socketEvent) {
		emitToUser(payload.userId, payload.socketEvent, {
			notification,
			...(payload.socketData ?? {}),
		});
	}

	return notification;
};

const getMyNotifications = async (
	userId: string,
	query: INotificationQuery,
) => {
	const page = Number(query.page) || 1;
	const limit = Number(query.limit) || 20;
	const skip = (page - 1) * limit;

	const where: Prisma.NotificationWhereInput = { userId };

	if (typeof query.isRead === "boolean") {
		where.isRead = query.isRead;
	}
	if (query.type) {
		where.type = query.type;
	}

	const [notifications, total, unreadCount] = await Promise.all([
		prisma.notification.findMany({
			where,
			orderBy: { createdAt: "desc" },
			skip,
			take: limit,
		}),
		prisma.notification.count({ where }),
		prisma.notification.count({ where: { userId, isRead: false } }),
	]);

	return {
		notifications,
		unreadCount,
		meta: {
			page,
			limit,
			total,
			totalPages: Math.ceil(total / limit),
		},
	};
};

const markAsRead = async (userId: string, id: string) => {
	const existing = await prisma.notification.findFirst({
		where: { id, userId },
	});

	if (!existing) {
		throw new AppError(httpStatus.NOT_FOUND, "Notification not found");
	}

	return prisma.notification.update({
		where: { id },
		data: { isRead: true },
	});
};

const markAllAsRead = async (userId: string) => {
	const result = await prisma.notification.updateMany({
		where: { userId, isRead: false },
		data: { isRead: true },
	});

	return { updatedCount: result.count };
};

const deleteNotification = async (userId: string, id: string) => {
	const existing = await prisma.notification.findFirst({
		where: { id, userId },
	});

	if (!existing) {
		throw new AppError(httpStatus.NOT_FOUND, "Notification not found");
	}

	await prisma.notification.delete({
		where: { id },
	});

	return null;
};

export const NotificationService = {
	createNotification,
	getMyNotifications,
	markAsRead,
	markAllAsRead,
	deleteNotification,
};