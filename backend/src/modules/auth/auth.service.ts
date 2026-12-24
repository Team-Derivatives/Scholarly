
import { auth } from "../../lib/better-auth.js";
import { prisma } from "../../lib/prisma.js";

import { sendWelcomeEmail } from "../../lib/mailer.js";

import type {
  RegisterRequest,
  LoginRequest,
} from "./auth.interface.js";

import {
  issueTokenPair,
  revokeRefreshToken,
  rotateRefreshToken,
} from "./token.service.js";

// 1. Register
export const register = async (
  data: RegisterRequest,
  headers: Headers,
) => {
  return auth.api.signUpEmail({
    body: {
      name: data.name,
      email: data.email,
      password: data.password,
    },
    headers,
    returnHeaders: true,
  });
};


export const verifyOTP = async (
  email: string,
  otp: string,
  headers: Headers,
) => {
  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: {
      name: true,
      emailVerified: true,
    },
  });

  const result = await auth.api.verifyEmailOTP({
    body: {
      email,
      otp,
    },
    headers,
  });

  if (existingUser && !existingUser.emailVerified) {
    try {
      await sendWelcomeEmail(email, existingUser.name);
    } catch (error) {
      console.error("Welcome email sending failed:", error);
    }
  }

  return result;
};

// 3. Resend Email OTP
export const resendOTP = async (
  email: string,
  headers: Headers,
) => {
  return auth.api.sendVerificationOTP({
    body: {
      email,
      type: "email-verification",
    },
    headers,
  });
};

// 4. Login
export const login = async (
  data: LoginRequest,
  headers: Headers,
) => {
  const result = await auth.api.signInEmail({
    body: {
      email: data.email,
      password: data.password,
    },
    headers,
    returnHeaders: true,
  });

  const user = result.response.user;

  if (!user?.id) {
    throw new Error("LOGIN_USER_NOT_FOUND");
  }

  if (!user.emailVerified) {
    throw new Error("EMAIL_NOT_VERIFIED");
  }

  // Get user role from database
  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      role: true,
      isActive: true,
    },
  });

  if (!dbUser || !dbUser.isActive) {
    throw new Error("USER_NOT_FOUND_OR_INACTIVE");
  }

  // Generate custom access and refresh tokens
  const tokens = await issueTokenPair(user.id);

  return {
    ...result,
    response: {
      ...result.response,
      user: {
        ...user,
        role: dbUser.role,
      },
      ...tokens,
    },
  };
};
// 5. Forgot Password
export const forgotPassword = async (
  email: string,
  headers: Headers,
) => {
  return auth.api.requestPasswordResetEmailOTP({
    body: { email },
    headers,
  });
};

// 6. Reset Password
export const resetPassword = async (
  email: string,
  otp: string,
  newPassword: string,
  headers: Headers,
) => {
  return auth.api.resetPasswordEmailOTP({
    body: {
      email,
      otp,
      password: newPassword,
    },
    headers,
  });
};

// 7. Logout
export const logout = async (
  _headers: Headers,
  refreshToken?: string,
) => {
  if (refreshToken) {
    await revokeRefreshToken(refreshToken);
  }

  return {
    success: true,
    message: "Logged out successfully",
  };
};

export const getSession = async (headers: Headers) => {
  return auth.api.getSession({ headers });
};


export const refreshTokens = async (
  refreshToken: string,
) => {
  return rotateRefreshToken(refreshToken);
};


// SCH-20: Get all active sessions of a user
export const getUserSessions = async (userId: string) => {
  return prisma.session.findMany({
    where: {
      userId,
      expiresAt: {
        gt: new Date(),
      },
    },
    select: {
      id: true,
      userId: true,
      ipAddress: true,
      userAgent: true,
      expiresAt: true,
      createdAt: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });
};

// SCH-20: Revoke a specific session
export const revokeUserSession = async (
  userId: string,
  sessionId: string,
) => {
  const result = await prisma.session.deleteMany({
    where: {
      id: sessionId,
      userId,
    },
  });

  return result.count > 0;
};