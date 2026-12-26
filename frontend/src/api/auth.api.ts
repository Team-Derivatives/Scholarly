import { ofetch } from "ofetch";
import apiClient, { getAuthBaseUrl } from "@/lib/apiClient";
import {
  getClientAuthToken,
  getClientRefreshToken,
} from "@/lib/authUtils";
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
  UserRole,
  VerifyEmailOtpPayload,
} from "@/types/auth.types";
import type { ApiResponse } from "@/types/common.types";

type BetterAuthSessionResponse = {
  user?: {
    id: string;
    name?: string | null;
    email: string;
    role?: string | null;
    image?: string | null;
    emailVerified?: boolean;
    createdAt?: string;
    updatedAt?: string;
  };
} | null;

const getBetterAuthSession = async (): Promise<ApiResponse<User> | null> => {
  try {
    const res = await ofetch<BetterAuthSessionResponse>(
      `${getAuthBaseUrl()}/get-session`,
      {
        method: "GET",
        credentials: "include",
      },
    );
    if (!res?.user?.id) return null;
    const role = (res.user.role?.toUpperCase() || "STUDENT") as UserRole;
    return {
      success: true,
      message: "Session retrieved",
      data: {
        id: res.user.id,
        name: res.user.name || res.user.email,
        email: res.user.email,
        role,
        image: res.user.image ?? null,
        emailVerified: res.user.emailVerified,
        provider: "google",
        createdAt: res.user.createdAt,
        updatedAt: res.user.updatedAt,
      },
    };
  } catch {
    return null;
  }
};

export const getMe = async (): Promise<ApiResponse<User>> => {
  const hasJwt = Boolean(getClientAuthToken() || getClientRefreshToken());
  if (hasJwt) {
    try {
      return await apiClient<ApiResponse<User>>("/users/me", {
        method: "GET",
      });
    } catch (error) {
      const sessionUser = await getBetterAuthSession();
      if (sessionUser) return sessionUser;
      throw error;
    }
  }

  const sessionUser = await getBetterAuthSession();
  if (sessionUser) return sessionUser;

  const err = new Error("Not authenticated") as Error & { status?: number };
  err.status = 401;
  throw err;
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
  const accessToken = getClientAuthToken();
  const refreshTokenValue = getClientRefreshToken();

  await ofetch(`${getAuthBaseUrl()}/sign-out`, {
    method: "POST",
    credentials: "include",
    body: {},
  }).catch(() => null);

  if (accessToken || refreshTokenValue) {
    return apiClient<ApiResponse<null>>("/auth/sign-out", {
      method: "POST",
      body: refreshTokenValue ? { refreshToken: refreshTokenValue } : undefined,
    }).catch(() => ({
      success: true,
      message: "Signed out",
      data: null,
    }));
  }

  return {
    success: true,
    message: "Signed out",
    data: null,
  };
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
): Promise<{ url?: string; redirect?: boolean }> => {
  return ofetch<{ url?: string; redirect?: boolean }>(
    `${getAuthBaseUrl()}/sign-in/social`,
    {
      method: "POST",
      credentials: "include",
      body: {
        provider: "google",
        callbackURL: payload.callbackURL,
        ...(payload.errorCallbackURL
          ? { errorCallbackURL: payload.errorCallbackURL }
          : {}),
      },
    },
  );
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
