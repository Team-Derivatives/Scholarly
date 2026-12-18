
import type { Request, Response, NextFunction } from "express";
import { jwtVerify } from "jose";
import { prisma } from "../../config/prisma.js";

const secret = process.env.ACCESS_TOKEN_SECRET;

if (!secret || secret.length < 32) {
  throw new Error("ACCESS_TOKEN_SECRET is missing or invalid");
}

const jwtSecret = new TextEncoder().encode(secret);

const JWT_ISSUER = "scholarly-api";
const JWT_AUDIENCE = "scholarly-client";

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    role: string;
  };
}

export const authenticate = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    // Require HTTPS in production
    if (
      process.env.NODE_ENV === "production" &&
      !req.secure
    ) {
      return res.status(403).json({
        success: false,
        message: "HTTPS connection is required",
      });
    }

    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Access token is required",
      });
    }

    const token = authHeader.slice(7).trim();

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Invalid access token",
      });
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
      return res.status(401).json({
        success: false,
        message: "Invalid access token payload",
      });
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
      return res.status(401).json({
        success: false,
        message: "User not found or inactive",
      });
    }

    req.user = {
      id: user.id,
      role: user.role,
    };

    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired access token",
    });
  }
};
