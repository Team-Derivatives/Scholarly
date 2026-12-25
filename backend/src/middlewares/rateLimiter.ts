import type { Request } from "express";
import { rateLimit } from "express-rate-limit";

export const globalRateLimiter = rateLimit({
	windowMs: 15 * 60 * 1000, // 15 minutes
	limit: 200,
	standardHeaders: "draft-7",
	legacyHeaders: false,
	skip: (req: Request) =>
		process.env.NODE_ENV === "test" || req.path.startsWith("/api/v1/webhooks"),
	message: {
		success: false,
		message: "Too many requests, please try again later.",
	},
});

export const authRateLimiter = rateLimit({
	windowMs: 15 * 60 * 1000, // 15 minutes
	limit: 20,
	standardHeaders: "draft-7",
	legacyHeaders: false,
	skip: () => process.env.NODE_ENV === "test",
	message: {
		success: false,
		message: "Too many authentication attempts, please try again later.",
	},
});
