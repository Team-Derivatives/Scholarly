import type { Request, Response } from "express";
import httpStatus from "http-status";
import { AppError } from "../../utils/AppError.js";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { NotificationService } from "./notification.service.js";
import { NotificationValidation } from "./notification.validation.js";

const parseOrThrow = <T>(
	schema: {
		safeParse: (
			data: unknown,
		) =>
			| { success: true; data: T }
			| {
					success: false;
					error: { issues: { path: PropertyKey[]; message: string }[] };
			  };
	},
	data: unknown,
): T => {
	const result = schema.safeParse(data);
	if (!result.success) {
		const formattedErrors = result.error.issues.map((issue) => ({
			path: issue.path.join("."),
			message: issue.message,
		}));
		throw new AppError(
			httpStatus.BAD_REQUEST,
			"Validation Error",
			formattedErrors,
		);
	}
	return result.data;
};

const getMyNotifications = catchAsync(async (req: Request, res: Response) => {
	const userId = (req as AuthenticatedRequest).user!.id;
	const query = parseOrThrow(
		NotificationValidation.getNotificationsQuerySchema,
		req.query,
	);
	const { notifications, unreadCount, meta } =
		await NotificationService.getMyNotifications(userId, query);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		message: "Notifications retrieved successfully",
		data: { notifications, unreadCount },
		meta,
	});
});

const markAsRead = catchAsync(async (req: Request, res: Response) => {
	const userId = (req as AuthenticatedRequest).user!.id;
	const { id } = parseOrThrow(
		NotificationValidation.notificationIdParamSchema,
		req.params,
	);
	const result = await NotificationService.markAsRead(userId, id);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		message: "Notification marked as read",
		data: result,
	});
});

const markAllAsRead = catchAsync(async (req: Request, res: Response) => {
	const userId = (req as AuthenticatedRequest).user!.id;
	const result = await NotificationService.markAllAsRead(userId);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		message: "All notifications marked as read",
		data: result,
	});
});

const deleteNotification = catchAsync(async (req: Request, res: Response) => {
	const userId = (req as AuthenticatedRequest).user!.id;
	const { id } = parseOrThrow(
		NotificationValidation.notificationIdParamSchema,
		req.params,
	);
	const result = await NotificationService.deleteNotification(userId, id);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		message: "Notification deleted successfully",
		data: result,
	});
});

export const NotificationController = {
	getMyNotifications,
	markAsRead,
	markAllAsRead,
	deleteNotification,
};