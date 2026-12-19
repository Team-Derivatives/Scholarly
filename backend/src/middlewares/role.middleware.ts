import type { NextFunction, Response } from "express";
import httpStatus from "http-status";
import { AppError } from "../app/utils/AppError.js";
import type { AuthenticatedRequest } from "../modules/auth/auth.middleware.js";

export const authorize = (...allowedRoles: string[]) => {
	return (
		req: AuthenticatedRequest,
		_res: Response,
		next: NextFunction,
	) => {
		if (!req.user) {
			return next(
				new AppError(httpStatus.UNAUTHORIZED, "Authentication required"),
			);
		}

		if (
			allowedRoles.length > 0 &&
			!allowedRoles.includes(req.user.role)
		) {
			return next(
				new AppError(
					httpStatus.FORBIDDEN,
					"You do not have permission to perform this action",
				),
			);
		}

		return next();
	};
};
