import apiClient from "@/lib/apiClient";
import { getClientRefreshToken } from "@/lib/authUtils";
import type {
  AuthSessionData,
  ForgotPasswordPayload,
  GoogleAuthPayload,
  RefreshTokenData,
  ResetPasswordPayload,
  SessionRecord,
  SignInPayload,
  SignUpPayload,
  User,
  VerifyEmailOtpPayload,
} from "@/types/auth.types";
import type { ApiResponse } from "@/types/common.types";

export const getMe = async (): Promise<ApiResponse<User>> => {
  return apiClient("/users/me", {
    method: "GET",
  });
};

export const signUpWithEmail = async (
  payload: SignUpPayload,
): Promise<ApiResponse<User>> => {
  return apiClient("/auth/sign-up/email", {
    method: "POST",
    body: payload,
  });
};

export const verifyEmailOtp = async (
  payload: VerifyEmailOtpPayload,
): Promise<ApiResponse<AuthSessionData>> => {
  return apiClient("/auth/verify-otp", {
    method: "POST",
    body: payload,
  });
};

export const resendVerificationOtp = async (payload: {
  email: string;
}): Promise<ApiResponse<null>> => {
  return apiClient("/auth/resend-otp", {
    method: "POST",
    body: payload,
  });
};

export const signInWithEmail = async (
  payload: SignInPayload,
): Promise<ApiResponse<AuthSessionData>> => {
  return apiClient("/auth/sign-in/email", {
    method: "POST",
    body: payload,
  });
};

export const signOut = async (): Promise<ApiResponse<null>> => {
  const token = getClientRefreshToken();
  return apiClient("/auth/sign-out", {
    method: "POST",
    body: token ? { refreshToken: token } : undefined,
  });
};

export const refreshToken = async (
  token?: string,
): Promise<ApiResponse<RefreshTokenData>> => {
  return apiClient("/auth/refresh-token", {
    method: "POST",
    body: token ? { refreshToken: token } : undefined,
  });
};

export const signInWithGoogle = async (
  payload: GoogleAuthPayload,
): Promise<ApiResponse<AuthSessionData>> => {
  return apiClient("/auth/google", {
    method: "POST",
    body: payload,
  });
};

export const forgotPassword = async (
  payload: ForgotPasswordPayload,
): Promise<ApiResponse<null>> => {
  return apiClient("/auth/forgot-password", {
    method: "POST",
    body: payload,
  });
};

export const resetPassword = async (
  payload: ResetPasswordPayload,
): Promise<ApiResponse<null>> => {
  return apiClient("/auth/reset-password", {
    method: "POST",
    body: payload,
  });
};

export const getSessions = async (): Promise<ApiResponse<SessionRecord[]>> => {
  return apiClient("/auth/sessions", {
    method: "GET",
  });
};

export const revokeSession = async (
  sessionId: string,
): Promise<ApiResponse<null>> => {
  return apiClient(`/auth/sessions/${sessionId}`, {
    method: "DELETE",
  });
};
