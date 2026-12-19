import { type FetchOptions, ofetch } from "ofetch";
import {
  clearClientAuthCookie,
  getClientAuthToken,
  syncClientAuthCookie,
} from "./authUtils";

const getBaseUrl = (): string => {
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

const rawApiClient = ofetch.create({
  baseURL: getBaseUrl(),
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

let refreshPromise: Promise<string | null> | null = null;

async function tryRefreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = rawApiClient<{ data?: { accessToken?: string } }>(
      "/auth/refresh-token",
      { method: "POST" },
    )
      .then((res) => {
        const nextToken = res?.data?.accessToken;
        if (nextToken) {
          syncClientAuthCookie(nextToken);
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
      !request.startsWith("/auth/")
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
