import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  forgotPassword,
  getMe,
  getSessions,
  resendVerificationOtp,
  resetPassword,
  revokeSession,
  signInWithEmail,
  signInWithGoogle,
  signOut,
  signUpWithEmail,
  verifyEmailOtp,
} from "@/api/auth.api";
import {
  clearClientAuthCookie,
  syncClientAuthCookie,
  syncClientRefreshToken,
} from "@/lib/authUtils";
import type {
  ForgotPasswordPayload,
  GoogleAuthPayload,
  ResetPasswordPayload,
  SignInPayload,
  SignUpPayload,
  VerifyEmailOtpPayload,
} from "@/types/auth.types";

function getApiErrorMessage(error: unknown, fallback: string): string {
  const err = error as {
    data?: { message?: string; error?: { message?: string } };
    message?: string;
  };
  return (
    err?.data?.error?.message ||
    err?.data?.message ||
    err?.message ||
    fallback
  );
}

export const useGetME = (enabled = true) => {
  return useQuery({
    queryKey: ["user"],
    queryFn: getMe,
    enabled,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
};

export const useGetMe = useGetME;

export const useLogin = () => {
  return useMutation({
    mutationFn: (payload: SignInPayload) => signInWithEmail(payload),
  });
};

export const useRegister = () => {
  return useMutation({
    mutationFn: (payload: SignUpPayload) => signUpWithEmail(payload),
    onSuccess: (res) => {
      toast.success("Account Created", {
        description:
          res.message || "Check your email for the 6-digit verification code.",
      });
    },
    onError: (error) => {
      toast.error("Registration Failed", {
        description: getApiErrorMessage(error, "Unable to create account."),
      });
    },
  });
};

export const useVerifyEmailOtp = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: VerifyEmailOtpPayload) => verifyEmailOtp(payload),
    onSuccess: (res) => {
      const token = res?.data?.accessToken;
      if (token) syncClientAuthCookie(token);
      if (res?.data?.refreshToken) syncClientRefreshToken(res.data.refreshToken);
      if (res?.data?.user) {
        queryClient.setQueryData(["user"], {
          success: true,
          message: res.message,
          data: res.data.user,
        });
      }
      queryClient.invalidateQueries({ queryKey: ["user"] });
      toast.success("Email Verified", {
        description: res.message || "Your account has been verified.",
      });
    },
    onError: (error) => {
      toast.error("Verification Failed", {
        description: getApiErrorMessage(error, "Invalid or expired OTP."),
      });
    },
  });
};

export const useResendEmailOtp = () => {
  return useMutation({
    mutationFn: (payload: { email: string }) => resendVerificationOtp(payload),
    onSuccess: (res) => {
      toast.success("Verification Code Sent", {
        description:
          res.message || "Check your email for a new 6-digit code.",
      });
    },
    onError: (error) => {
      toast.error("Resend Failed", {
        description: getApiErrorMessage(
          error,
          "Could not resend verification code.",
        ),
      });
    },
  });
};

export const useGoogleLogin = () => {
  return useMutation({
    mutationFn: (payload: GoogleAuthPayload) => signInWithGoogle(payload),
    onSuccess: (res) => {
      if (res?.url && typeof window !== "undefined") {
        window.location.assign(res.url);
        return;
      }
      toast.error("Google Sign-In Failed", {
        description: "Could not start Google sign-in.",
      });
    },
    onError: (error) => {
      toast.error("Google Sign-In Failed", {
        description: getApiErrorMessage(error, "Could not sign in with Google."),
      });
    },
  });
};

export const useForgotPassword = () => {
  return useMutation({
    mutationFn: (payload: ForgotPasswordPayload) => forgotPassword(payload),
    onSuccess: (res) => {
      toast.success("Reset Instructions Sent", {
        description:
          res.message || "Check your email for password reset instructions.",
      });
    },
    onError: (error) => {
      toast.error("Request Failed", {
        description: getApiErrorMessage(error, "Unable to process request."),
      });
    },
  });
};

export const useResetPassword = () => {
  return useMutation({
    mutationFn: (payload: ResetPasswordPayload) => resetPassword(payload),
    onSuccess: (res) => {
      toast.success("Password Reset", {
        description:
          res.message || "You can now sign in with your new password.",
      });
    },
    onError: (error) => {
      toast.error("Reset Failed", {
        description: getApiErrorMessage(error, "Could not reset password."),
      });
    },
  });
};

export interface LogoutOptions {
  redirectTo?: string | null;
}

export const useLogout = () => {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation<
    Awaited<ReturnType<typeof signOut>>,
    Error,
    LogoutOptions | undefined
  >({
    mutationFn: () => signOut(),
    onSettled: (_data, _error, options) => {
      clearClientAuthCookie();
      queryClient.clear();
      queryClient.setQueryData(["user"], null);
      const redirectTo =
        options && "redirectTo" in options ? options.redirectTo : "/login";
      if (redirectTo) {
        router.replace(redirectTo);
      }
      router.refresh();
    },
    onSuccess: () => {
      toast.success("Signed Out", {
        description: "Your session has been closed.",
      });
    },
  });
};

export const useGetSessions = () => {
  return useQuery({
    queryKey: ["auth-sessions"],
    queryFn: getSessions,
  });
};

export const useRevokeSession = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (sessionId: string) => revokeSession(sessionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["auth-sessions"] });
      toast.success("Session Revoked", {
        description: "The selected device session has been signed out.",
      });
    },
    onError: (error) => {
      toast.error("Failed to Revoke Session", {
        description: getApiErrorMessage(error, "Could not revoke session."),
      });
    },
  });
};
