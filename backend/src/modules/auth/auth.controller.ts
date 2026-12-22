
import type { NextFunction, Request, Response } from "express";
import { Prisma } from "../../../generated/prisma/client.js";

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
} from "./auth.service.js";

import type { AuthenticatedRequest } from "./auth.middleware.js";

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

    return res.status(201).json({
      success: true,
      message: "Registration successful. Please verify your email.",
      data: result,
    });
  } catch (error) {
    return res.status(400).json({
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

    return res.status(200).json({
      success: true,
      message: "Email verified successfully",
      data: result,
    });
  } catch (error) {
    return res.status(400).json({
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

    return res.status(200).json({
      success: true,
      message: "Verification OTP sent successfully",
      data: result,
    });
  } catch (error) {
    return res.status(400).json({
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

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: result.response,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError ||
      error instanceof Prisma.PrismaClientInitializationError ||
      error instanceof Prisma.PrismaClientUnknownRequestError
    ) {
      return next(error);
    }
    return res.status(401).json({
      success: false,
      message:
        error instanceof Error ? error.message : "Login failed",
    });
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
      return res.status(400).json({
        success: false,
        message: "Refresh token is required",
      });
    }

    const tokens = await refreshTokens(refreshToken);

    return res.status(200).json({
      success: true,
      message: "Token refreshed successfully",
      data: tokens,
    });
  } catch {
    return res.status(401).json({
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

    return res.status(200).json({
      success: true,
      message: "Password reset OTP request processed",
      data: result,
    });
  } catch (error) {
    return res.status(400).json({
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

    return res.status(200).json({
      success: true,
      message: "Password reset successfully",
      data: result,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Password reset failed",
    });
  }
};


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

    return res.status(200).json({
      success: true,
      message: "Logout successful",
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message:
        error instanceof Error ? error.message : "Logout failed",
    });
  }
};

// 9. Current Session
export const currentSessionController = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    const session = await getSession(
      getRequestHeaders(req),
    );

    return res.status(200).json({
      success: true,
      data: session,
    });
  } catch {
    return res.status(401).json({
      success: false,
      message: "Unable to retrieve session",
    });
  }
};
