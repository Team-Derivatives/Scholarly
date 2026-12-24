
import type { Request, Response, NextFunction } from "express";
import { jwtVerify } from "jose";
import { prisma } from "../../lib/prisma.js";

const secret = process.env.ACCESS_TOKEN_SECRET;

if (!secret || secret.length < 32) {
  throw new Error("ACCESS_TOKEN_SECRET is missing or invalid");
}

const jwtSecret = new TextEncoder().encode(secret);

const JWT_ISSUER = "scholarly-api";
const JWT_AUDIENCE = "scholarly-client";

export type UserRole = "ADMIN" | "INSTRUCTOR" | "STUDENT";

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    role: UserRole;
  };
}

// Authentication Middleware
export const authenticate = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (process.env.NODE_ENV === "production" && !req.secure) {
      res.status(403).json({
        success: false,
        message: "HTTPS connection is required",
      });
      return;
    }

    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      res.status(401).json({
        success: false,
        message: "Access token is required",
      });
      return;
    }

    const token = authHeader.slice(7).trim();

    if (!token) {
      res.status(401).json({
        success: false,
        message: "Invalid access token",
      });
      return;
    }

    const { payload } = await jwtVerify(token, jwtSecret, {
      algorithms: ["HS256"],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });

    if (
      typeof payload.sub !== "string" ||
      payload.tokenType !== "access"
    ) {
      res.status(401).json({
        success: false,
        message: "Invalid access token payload",
      });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        role: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      res.status(401).json({
        success: false,
        message: "User not found or inactive",
      });
      return;
    }

    req.user = {
      id: user.id,
      role: user.role as UserRole,
    };

    next();
  } catch {
    res.status(401).json({
      success: false,
      message: "Invalid or expired access token",
    });
  }
};

// SCH-20: Authentication guard
export const requireAuth = authenticate;

// SCH-20: Role-based authorization
export const requireRole = (...allowedRoles: UserRole[]) => {
  return (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource",
      });
      return;
    }

    next();
  };
};
