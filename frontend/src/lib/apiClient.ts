import { type FetchOptions, ofetch } from "ofetch";
import {
  clearClientAuthCookie,
  getClientAuthToken,
  getClientRefreshToken,
  syncClientAuthCookie,
  syncClientRefreshToken,
} from "./authUtils";

export const getApiBaseUrl = (): string => {
  const envUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();

  if (typeof window !== "undefined") {
    const isLocalhost =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";

    // In deployed environments, route via relative "/api/v1" to leverage Next.js rewrites
    if (!isLocalhost) {
      if (
        !envUrl ||
        envUrl.includes("localhost") ||
        envUrl.includes("127.0.0.1") ||
        envUrl === "/api/v1"
      ) {
        return "/api/v1";
      }
    }
  }

  const raw = envUrl || "/api/v1";
  const clean = raw.replace(/\/+$/, "");
  return clean.endsWith("/api/v1") ? clean : `${clean}/api/v1`;
};

export const getAuthBaseUrl = (): string => {
  return `${getApiBaseUrl().replace(/\/api\/v1$/, "")}/auth`;
};

const rawApiClient = ofetch.create({
  baseURL: getApiBaseUrl(),
  credentials: "include",
  onRequest({ options }) {
    const token = getClientAuthToken();
    if (token) {
      const headers = new Headers(options.headers);
      if (!headers.has("Authorization")) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      options.headers = headers;
    }
  },
});

const SKIP_REFRESH_AUTH_PATHS = new Set([
  "/auth/sign-in/email",
  "/auth/sign-up/email",
  "/auth/verify-otp",
  "/auth/resend-otp",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/auth/refresh-token",
  "/auth/sign-out",
]);

export function shouldAttemptRefresh(request: string): boolean {
  const path = (request.startsWith("/") ? request : `/${request}`).split("?")[0];
  return !SKIP_REFRESH_AUTH_PATHS.has(path);
}

let refreshPromise: Promise<string | null> | null = null;

export async function tryRefreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    const currentRefreshToken = getClientRefreshToken();
    if (!currentRefreshToken) {
      clearClientAuthCookie();
      return null;
    }

    refreshPromise = ofetch<{
      data?: { accessToken?: string; refreshToken?: string };
    }>("/auth/refresh-token", {
      baseURL: getApiBaseUrl(),
      credentials: "include",
      method: "POST",
      body: { refreshToken: currentRefreshToken },
    })
      .then((res) => {
        const nextToken = res?.data?.accessToken;
        if (nextToken) {
          syncClientAuthCookie(nextToken);
          if (res?.data?.refreshToken) {
            syncClientRefreshToken(res.data.refreshToken);
          }
          return nextToken;
        }
        clearClientAuthCookie();
        return null;
      })
      .catch(() => {
        clearClientAuthCookie();
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

async function apiClient<T = unknown>(
  request: string,
  options?: FetchOptions<"json">,
): Promise<T> {
  try {
    return await rawApiClient<T>(request, options);
  } catch (err: unknown) {
    const status =
      (err as { response?: { status?: number }; status?: number })?.response
        ?.status ?? (err as { status?: number })?.status;

    if (
      status === 401 &&
      typeof window !== "undefined" &&
      shouldAttemptRefresh(request)
    ) {
      const newToken = await tryRefreshAccessToken();
      if (newToken) {
        const headers = new Headers(options?.headers);
        headers.set("Authorization", `Bearer ${newToken}`);
        return rawApiClient<T>(request, { ...options, headers });
      }
    }

    throw err;
  }
}

export default apiClient;
