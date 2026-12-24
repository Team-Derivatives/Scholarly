import type { Server as HttpServer } from "node:http";
import { jwtVerify } from "jose";
import { Server, type Socket } from "socket.io";
import config from "../config/index.js";
import { prisma } from "./prisma.js";

const secret = process.env.ACCESS_TOKEN_SECRET;
if (!secret || secret.length < 32) {
	throw new Error("ACCESS_TOKEN_SECRET is missing or invalid");
}

const jwtSecret = new TextEncoder().encode(secret);
const JWT_ISSUER = "scholarly-api";
const JWT_AUDIENCE = "scholarly-client";

let io: Server | null = null;

interface AuthenticatedSocket extends Socket {
	userId?: string;
	userRole?: string;
}

export const initSocket = (httpServer: HttpServer): Server => {
	const frontendUrl = config.frontend_url
		? config.frontend_url.replace(/\/$/, "")
		: "*";

	io = new Server(httpServer, {
		cors: {
			origin: frontendUrl,
			credentials: true,
		},
	});

	// Handshake authentication middleware
	io.use(async (socket: AuthenticatedSocket, next) => {
		try {
			const authToken =
				socket.handshake.auth?.token ||
				socket.handshake.headers.authorization?.replace(/^Bearer\s+/i, "");

			if (!authToken) {
				return next(new Error("Authentication token required"));
			}

			const { payload } = await jwtVerify(authToken, jwtSecret, {
				algorithms: ["HS256"],
				issuer: JWT_ISSUER,
				audience: JWT_AUDIENCE,
			});

			if (typeof payload.sub !== "string" || payload.tokenType !== "access") {
				return next(new Error("Invalid access token payload"));
			}

			const user = await prisma.user.findUnique({
				where: { id: payload.sub },
				select: { id: true, role: true, isActive: true },
			});

			if (!user || !user.isActive) {
				return next(new Error("User not found or inactive"));
			}

			socket.userId = user.id;
			socket.userRole = user.role;
			next();
		} catch {
			next(new Error("Invalid or expired token"));
		}
	});

	io.on("connection", (socket: AuthenticatedSocket) => {
		if (socket.userId) {
			// Join user's personal room
			socket.join(`user:${socket.userId}`);
		}

		socket.on("disconnect", () => {
			// cleanup if needed
		});
	});

	return io;
};

export const getIO = (): Server => {
	if (!io) {
		throw new Error("Socket.io has not been initialized!");
	}
	return io;
};

export const emitToUser = <T = unknown>(
	userId: string,
	event: string,
	payload: T,
): void => {
	if (!io) return;
	io.to(`user:${userId}`).emit(event, payload);
};