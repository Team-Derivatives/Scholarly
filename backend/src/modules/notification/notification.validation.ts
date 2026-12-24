import  { notification_type } from "../../../generated/prisma/client.js";
import { z } from "zod";

const notificationIdParamSchema = z.object({
	id: z.string().uuid("Invalid notification ID"),
});

const getNotificationsQuerySchema = z.object({
	page: z.coerce.number().int().positive().default(1),
	limit: z.coerce.number().int().positive().max(100).default(20),
	isRead: z
		.enum(["true", "false"])
		.transform((val) => val === "true")
		.optional(),
	type: z.nativeEnum(notification_type).optional(),
});

export const NotificationValidation = {
	notificationIdParamSchema,
	getNotificationsQuerySchema,
};