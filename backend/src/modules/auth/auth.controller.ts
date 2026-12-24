
import type { NextFunction, Request, Response } from "express";

import httpStatus from "http-status";

import {
  register,
  verifyOTP,
  resendOTP,
  login,
  forgotPassword,
  resetPassword,
  logout,
  getSession,
  refreshTokens,
  getUserSessions,
  revokeUserSession,
} from "./auth.service.js";

import type { AuthenticatedRequest } from "./auth.middleware.js";

import { AppError } from "../../utils/AppError.js";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { prisma } from "@/src/lib/prisma.js";

// Convert Express headers to Web Headers
const getRequestHeaders = (req: Request): Headers => {
  const headers = new Headers();

  for (const [key, value] of Object.entries(req.headers)) {
    if (value) {
      headers.set(
        key,
        Array.isArray(value) ? value.join(", ") : value,
      );
    }
  }

  return headers;
};

// 1. Register
export const registerController = async (
  req: Request,
  res: Response,
) => {
  try {
    const result = await register(
      req.body,
      getRequestHeaders(req),
    );

    return res.status(httpStatus.CREATED).json({
      success: true,
      message: "Registration successful. Please verify your email.",
      data: result,
    });
  } catch (error) {
    return res.status(httpStatus.BAD_REQUEST).json({
      success: false,
      message:
        error instanceof Error ? error.message : "Registration failed",
    });
  }
};

// 2. Verify Email OTP
export const verifyOTPController = async (
  req: Request,
  res: Response,
) => {
  try {
    const { email, otp } = req.body;

    const result = await verifyOTP(
      email,
      otp,
      getRequestHeaders(req),
    );

    return res.status(httpStatus.OK).json({
      success: true,
      message: "Email verified successfully",
      data: result,
    });
  } catch (error) {
    return res.status(httpStatus.BAD_REQUEST).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "OTP verification failed",
    });
  }
};

// 3. Resend OTP
export const resendOTPController = async (
  req: Request,
  res: Response,
) => {
  try {
    const { email } = req.body;

    const result = await resendOTP(
      email,
      getRequestHeaders(req),
    );

    return res.status(httpStatus.OK).json({
      success: true,
      message: "Verification OTP sent successfully",
      data: result,
    });
  } catch (error) {
    return res.status(httpStatus.BAD_REQUEST).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to resend OTP",
    });
  }
};

// 4. Login
export const loginController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await login(
      req.body,
      getRequestHeaders(req),
    );

    const setCookies = result.headers?.getSetCookie?.();

    if (setCookies && setCookies.length > 0) {
      res.setHeader("Set-Cookie", setCookies);
    } else {
      const singleCookie = result.headers?.get("set-cookie");

      if (singleCookie) {
        res.setHeader("Set-Cookie", singleCookie);
      }
    }

    return res.status(httpStatus.OK).json({
      success: true,
      message: "Login successful",
      data: result.response,
    });
  } catch (error) {
    return next(error);
  }
};

// 5. Refresh Access Token
export const refreshTokenController = async (
  req: Request,
  res: Response,
) => {
  try {
    const { refreshToken } = req.body;

    if (
      typeof refreshToken !== "string" ||
      !refreshToken.trim()
    ) {
      return res.status(httpStatus.BAD_REQUEST).json({
        success: false,
        message: "Refresh token is required",
      });
    }

    const tokens = await refreshTokens(refreshToken);

    return res.status(httpStatus.OK).json({
      success: true,
      message: "Token refreshed successfully",
      data: tokens,
    });
  } catch {
    return res.status(httpStatus.UNAUTHORIZED).json({
      success: false,
      message: "Invalid or expired refresh token",
    });
  }
};

// 6. Forgot Password
export const forgotPasswordController = async (
  req: Request,
  res: Response,
) => {
  try {
    const { email } = req.body;

    const result = await forgotPassword(
      email,
      getRequestHeaders(req),
    );

    return res.status(httpStatus.OK).json({
      success: true,
      message: "Password reset OTP request processed",
      data: result,
    });
  } catch (error) {
    return res.status(httpStatus.BAD_REQUEST).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Password reset failed",
    });
  }
};

// 7. Reset Password
export const resetPasswordController = async (
  req: Request,
  res: Response,
) => {
  try {
    const { email, otp, newPassword } = req.body;

    const result = await resetPassword(
      email,
      otp,
      newPassword,
      getRequestHeaders(req),
    );

    return res.status(httpStatus.OK).json({
      success: true,
      message: "Password reset successfully",
      data: result,
    });
  } catch (error) {
    return res.status(httpStatus.BAD_REQUEST).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Password reset failed",
    });
  }
};

// 8. Logout
export const logoutController = async (
  req: Request,
  res: Response,
) => {
  try {
    const { refreshToken } = req.body ?? {};

    if (refreshToken && typeof refreshToken === "string") {
      await logout(getRequestHeaders(req), refreshToken);
    } else {
      await logout(getRequestHeaders(req));
    }

    res.clearCookie("better-auth.session_token");

    return res.status(httpStatus.OK).json({
      success: true,
      message: "Logout successful",
    });
  } catch (error) {
    return res.status(httpStatus.BAD_REQUEST).json({
      success: false,
      message:
        error instanceof Error ? error.message : "Logout failed",
    });
  }
};

// 9. Current Session
export const currentSessionController = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const session = await getSession(getRequestHeaders(req));

    return res.status(httpStatus.OK).json({
      success: true,
      message: "Current session retrieved successfully",
      data: session,
    });
  },
);

// 10. SCH-20: Get all active sessions
export const getUserSessionsController = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
      throw new AppError(
        httpStatus.UNAUTHORIZED,
        "Authentication required",
      );
    }

    const sessions = await getUserSessions(userId);

    return res.status(httpStatus.OK).json({
      success: true,
      message: "Sessions retrieved successfully",
      data: sessions,
    });
  },
);

// 11. SCH-20: Revoke a session
export const revokeUserSessionController = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user?.id;

    const sessionId = Array.isArray(req.params.sessionId)
      ? req.params.sessionId[0]
      : req.params.sessionId;

    if (!userId) {
      throw new AppError(
        httpStatus.UNAUTHORIZED,
        "Authentication required",
      );
    }

    if (!sessionId) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "Session ID is required",
      );
    }

    const revoked = await revokeUserSession(userId, sessionId);

    if (!revoked) {
      throw new AppError(
        httpStatus.NOT_FOUND,
        "Session not found",
      );
    }

    return res.status(httpStatus.OK).json({
      success: true,
      message: "Session revoked successfully",
      data: null,
    });
  },
);