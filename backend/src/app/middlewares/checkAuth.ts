import type { NextFunction, Response } from "express";
import httpStatus from "http-status";
import { jwtVerify } from "jose";
import { auth } from "../../config/better-auth.js";
import type { AuthenticatedRequest } from "../../modules/auth/auth.middleware.js";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../utils/AppError.js";

const secret = process.env.ACCESS_TOKEN_SECRET;

if (!secret || secret.length < 32) {
	throw new Error("ACCESS_TOKEN_SECRET is missing or invalid");
}

const jwtSecret = new TextEncoder().encode(secret);
const JWT_ISSUER = "scholarly-api";
const JWT_AUDIENCE = "scholarly-client";

const toWebHeaders = (req: AuthenticatedRequest): Headers => {
	const headers = new Headers();
	for (const [key, value] of Object.entries(req.headers)) {
		if (value) {
			headers.set(key, Array.isArray(value) ? value.join(", ") : value);
		}
	}
	return headers;
};

/**
 * Authenticates via `Authorization: Bearer <accessToken>` OR
 * HTTP-only session cookie (`better-auth.session_token`), and optionally
 * checks allowed roles.
 */
export const checkAuth = (...allowedRoles: string[]) => {
	return async (
		req: AuthenticatedRequest,
		_res: Response,
		next: NextFunction,
	) => {
		try {
			const authHeader = req.headers.authorization;
			let userId: string | undefined;

			if (authHeader?.startsWith("Bearer ")) {
				const token = authHeader.slice(7).trim();
				if (!token) {
					return next(
						new AppError(httpStatus.UNAUTHORIZED, "Invalid access token"),
					);
				}

				const { payload } = await jwtVerify(token, jwtSecret, {
					algorithms: ["HS256"],
					issuer: JWT_ISSUER,
					audience: JWT_AUDIENCE,
				});

				if (
					typeof payload.sub !== "string" ||
					payload.tokenType !== "access" ||
					typeof payload.role !== "string"
				) {
					return next(
						new AppError(
							httpStatus.UNAUTHORIZED,
							"Invalid access token payload",
						),
					);
				}

				userId = payload.sub;
			} else if (req.cookies?.["better-auth.session_token"]) {
				const session = await auth.api.getSession({
					headers: toWebHeaders(req),
				});

				if (!session?.user?.id) {
					return next(
						new AppError(
							httpStatus.UNAUTHORIZED,
							"Invalid or expired session cookie",
						),
					);
				}

				userId = session.user.id;
			} else {
				return next(
					new AppError(httpStatus.UNAUTHORIZED, "Authentication required"),
				);
			}

			const user = await prisma.user.findUnique({
				where: { id: userId },
				select: {
					id: true,
					role: true,
					isActive: true,
				},
			});

			if (!user || !user.isActive) {
				return next(
					new AppError(httpStatus.UNAUTHORIZED, "User not found or inactive"),
				);
			}

			req.user = {
				id: user.id,
				role: user.role,
			};

			if (
				allowedRoles.length > 0 &&
				!allowedRoles.includes(user.role)
			) {
				return next(
					new AppError(
						httpStatus.FORBIDDEN,
						"You do not have permission to perform this action",
					),
				);
			}

			return next();
		} catch (error) {
			if (error instanceof AppError) {
				return next(error);
			}
			return next(
				new AppError(
					httpStatus.UNAUTHORIZED,
					"Invalid or expired authentication credentials",
				),
			);
		}
	};
};
