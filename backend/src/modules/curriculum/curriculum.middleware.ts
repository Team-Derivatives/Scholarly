import type { NextFunction, Response } from "express";
import { jwtVerify } from "jose";
import { prisma } from "../../app/lib/prisma.js";
import { auth } from "../../config/better-auth.js";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";

const secret = process.env.ACCESS_TOKEN_SECRET;
const jwtSecret =
	secret && secret.length >= 32 ? new TextEncoder().encode(secret) : null;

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
 * Populates `req.user` when a valid Bearer token or `better-auth.session_token`
 * cookie is present; otherwise continues without failing.
 */
export const optionalAuth = async (
	req: AuthenticatedRequest,
	_res: Response,
	next: NextFunction,
) => {
	try {
		const authHeader = req.headers.authorization;
		let userId: string | undefined;

		if (authHeader?.startsWith("Bearer ") && jwtSecret) {
			const token = authHeader.slice(7).trim();
			if (token) {
				const { payload } = await jwtVerify(token, jwtSecret, {
					algorithms: ["HS256"],
					issuer: JWT_ISSUER,
					audience: JWT_AUDIENCE,
				});

				if (
					typeof payload.sub === "string" &&
					payload.tokenType === "access" &&
					typeof payload.role === "string"
				) {
					userId = payload.sub;
				}
			}
		} else if (req.cookies?.["better-auth.session_token"]) {
			const session = await auth.api.getSession({
				headers: toWebHeaders(req),
			});

			if (session?.user?.id) {
				userId = session.user.id;
			}
		}

		if (userId) {
			const user = await prisma.user.findUnique({
				where: { id: userId },
				select: { id: true, role: true, isActive: true },
			});

			if (user?.isActive) {
				req.user = { id: user.id, role: user.role };
			}
		}
	} catch {
		// Ignore invalid/expired credentials for optional auth
	}

	return next();
};
