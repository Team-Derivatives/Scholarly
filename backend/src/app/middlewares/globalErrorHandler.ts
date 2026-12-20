import type { NextFunction, Request, Response } from "express";
import httpStatus from "http-status";
import { ZodError } from "zod";
import { Prisma } from "../../../generated/prisma/client.js";
import config from "../config/index.js";
import { AppError } from "../utils/AppError.js";

export const globalErrorHandler = async (
	err: any,
	req: Request,
	res: Response,
	_next: NextFunction,
) => {
	let statusCode: number = httpStatus.INTERNAL_SERVER_ERROR;
	let message = "Something went wrong";
	let errors: any[] = [];

	if (err instanceof ZodError) {
		statusCode = httpStatus.BAD_REQUEST;
		message = "Validation Error";
		errors = err.issues.map((issue) => ({
			path: issue.path[issue.path.length - 1],
			message: issue.message,
		}));
	} else if (err instanceof AppError) {
		statusCode = err.statusCode;
		message = err.message;
		errors = err.errors || [{ message: err.message }];
	} else if (err instanceof Prisma.PrismaClientValidationError) {
		statusCode = httpStatus.BAD_REQUEST;
		message = "Prisma Validation Error";
		errors = [
			{ message: "You have provided incorrect field type or missing fields" },
		];
	} else if (err instanceof Prisma.PrismaClientKnownRequestError) {
		statusCode = httpStatus.BAD_REQUEST;

		if ((err as any).code === "ETIMEDOUT" || err.code === "P2024") {
			statusCode = httpStatus.SERVICE_UNAVAILABLE;
			message = "Database connection timed out. Please try again later.";
		} else if (err.code === "P2002") {
			message = "Duplicate Key Error";
		} else if (err.code === "P2003") {
			message = "Foreign key constraint failed";
		} else if (err.code === "P2025") {
			message = "Record not found";
		} else if (err.code === "P2028") {
			statusCode = httpStatus.REQUEST_TIMEOUT;
			message = "Transaction expired or failed. Operation took too long.";
		} else {
			message = err.message.replace(/\n/g, "");
		}

		errors = [
			{
				message: err.message
					? err.message.split("\n").pop()?.trim() || message
					: message,
			},
		];
	} else if (err instanceof Prisma.PrismaClientInitializationError) {
		statusCode = httpStatus.UNAUTHORIZED;
		message = "Database Initialization Error";
		if (err.errorCode === "P1000") {
			errors = [
				{
					message:
						"Authentication failed against database server. Please Check Your Credentials",
				},
			];
		} else if (err.errorCode === "P1001") {
			statusCode = httpStatus.BAD_REQUEST;
			errors = [{ message: "Can't reach database server" }];
		}
	} else if (err instanceof Prisma.PrismaClientUnknownRequestError) {
		statusCode = httpStatus.INTERNAL_SERVER_ERROR;
		message = "Database Error";
		errors = [{ message: "Error occurred during query execution" }];
	} else if (err instanceof Error) {
		message = err.message;
		errors = [{ message: err.message }];
	}

	// ==========================================
	//  CONSOLE ERROR LOGGING (FOR EASY DEBUGGING)
	//  401 Unauthorized errors are skipped to avoid noise during unauthenticated visits
	// ==========================================
	if (statusCode !== httpStatus.UNAUTHORIZED) {
		console.error(
			"==================== 🚨 ERROR LOG START 🚨 ====================",
		);
		console.error(`📍 Route: [${req.method}] ${req.originalUrl}`);

		if (req.body && Object.keys(req.body).length > 0) {
			const sanitizedBody = { ...req.body };
			if (sanitizedBody.password) sanitizedBody.password = "********";
			console.error("📦 Request Body:", JSON.stringify(sanitizedBody, null, 2));
		}

		if (req.query && Object.keys(req.query).length > 0) {
			console.error("🔍 Request Query:", JSON.stringify(req.query, null, 2));
		}

		console.error(`💥 Status Code: ${statusCode}`);
		console.error(`💬 Message: ${message}`);
		console.error("❌ Processed Errors:", JSON.stringify(errors, null, 2));
		console.error("📜 Full Error Stack Trace:\n", err);
		console.error(
			"==================== 🚨 ERROR LOG END 🚨 ======================\n",
		);
	}

	res.status(statusCode).json({
		success: false,
		message,
		errors,
		...(config.node_env === "development" && { stack: err?.stack }),
	});
};