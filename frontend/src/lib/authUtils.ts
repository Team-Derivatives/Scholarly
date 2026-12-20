import { AUTH_ROUTES } from "@/constants/roles";
import type { JWTPayload, User, UserRole } from "@/types/auth.types";

/**
 * shortcut: dev-only auth bypass for inspecting dashboard UI without logging in; guarded by NODE_ENV !== "production" so it is dead code in production builds.
 */
export function isDevAuthBypassEnabled(): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.NEXT_PUBLIC_DEV_AUTH_BYPASS === "true"
  );
}

/**
 * shortcut: dev-only runtime mock data loader backed by gitignored public/dev-mocks/admin.json; guarded by NODE_ENV !== "production".
 */
export function isDevMockDataEnabled(): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.NEXT_PUBLIC_DEV_MOCK_DATA === "true"
  );
}

export const DEV_ROLE_COOKIE = "dev_role_override";
const DEV_ROLE_EVENT = "scholarly-dev-role-change";

export function parseDevRole(raw?: string | null): UserRole | null {
  const upper = raw?.trim().toUpperCase();
  if (upper === "ADMIN" || upper === "INSTRUCTOR" || upper === "STUDENT") {
    return upper;
  }
  return null;
}

export function getDevRoleOverride(): UserRole | null {
  if (process.env.NODE_ENV === "production" || typeof document === "undefined") {
    return null;
  }
  const match = document.cookie.match(/(?:^|;\s*)dev_role_override=([^;]*)/);
  return parseDevRole(match ? decodeURIComponent(match[1]) : null);
}

export function setDevRoleOverride(role: UserRole | null): void {
  if (process.env.NODE_ENV === "production" || typeof document === "undefined") {
    return;
  }
  if (role) {
    document.cookie = `${DEV_ROLE_COOKIE}=${encodeURIComponent(role)}; path=/; max-age=86400; SameSite=Lax`;
  } else {
    document.cookie = `${DEV_ROLE_COOKIE}=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT;`;
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(DEV_ROLE_EVENT));
  }
}

export function subscribeDevRoleOverride(callback: () => void): () => void {
  if (process.env.NODE_ENV === "production" || typeof window === "undefined") {
    return () => {};
  }
  window.addEventListener(DEV_ROLE_EVENT, callback);
  return () => window.removeEventListener(DEV_ROLE_EVENT, callback);
}

/**
 * Returns a stub user whose role matches overrideRole, the active dashboard prefix,
 * or NEXT_PUBLIC_DEV_AUTH_ROLE (defaulting to ADMIN).
 */
export function getDevBypassUser(
  pathname?: string | null,
  overrideRole?: UserRole | null,
): User {
  let role: UserRole = "ADMIN";
  if (overrideRole) {
    role = overrideRole;
  } else if (pathname?.startsWith("/instructor")) {
    role = "INSTRUCTOR";
  } else if (pathname?.startsWith("/student")) {
    role = "STUDENT";
  } else if (pathname?.startsWith("/admin")) {
    role = "ADMIN";
  } else {
    const envRole = parseDevRole(process.env.NEXT_PUBLIC_DEV_AUTH_ROLE);
    if (envRole) {
      role = envRole;
    }
  }

  return {
    id: `dev-bypass-${role.toLowerCase()}`,
    name: role === "ADMIN" ? "Asif Shahriar Tauhid" : `Dev ${role[0] + role.slice(1).toLowerCase()}`,
    email: role === "ADMIN" ? "admin@scholarly.edu" : `dev.${role.toLowerCase()}@scholarly.edu`,
    role,
    bio:
      role === "ADMIN"
        ? "Platform administrator overseeing instructor onboarding, AI grading policies, and cohort access across Scholarly."
        : null,
    emailVerified: true,
    isActive: true,
  };
}

/**
 * Safely decodes a base64url encoded JWT payload in browser or edge environments.
 */
export function decodeJwtPayload(token?: string | null): JWTPayload | null {
  if (!token || typeof token !== "string") return null;

  try {
    let cleanToken = token.trim();
    try {
      cleanToken = decodeURIComponent(cleanToken);
    } catch {
      // Keep original if not URI-encoded
    }
    const parts = cleanToken.split(".");
    if (parts.length < 2) return null;

    let base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    while (base64.length % 4) {
      base64 += "=";
    }

    const decodedString = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => `%${(`00${c.charCodeAt(0).toString(16)}`).slice(-2)}`)
        .join(""),
    );

    const parsed = JSON.parse(decodedString) as JWTPayload;
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

const REFRESH_TOKEN_STORAGE_KEY = "refreshToken";

/**
 * Synchronizes accessToken to document.cookie on the frontend domain so
 * Next.js proxy.ts detects the session across cross-origin deployments.
 */
export function syncClientAuthCookie(
  token?: string | null,
  maxAgeSeconds = 86400,
) {
  if (typeof document === "undefined" || !token) return;
  const isHttps =
    typeof window !== "undefined" && window.location.protocol === "https:";
  const secureFlag = isHttps ? "; Secure" : "";
  document.cookie = `accessToken=${encodeURIComponent(token)}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax${secureFlag}`;
}

export function syncClientRefreshToken(token?: string | null) {
  if (typeof window === "undefined" || !token) return;
  try {
    window.localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function getClientRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function clearClientAuthCookie() {
  if (typeof document !== "undefined") {
    document.cookie =
      "accessToken=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT;";
  }
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
  }
}

export function getClientAuthToken(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|;\s*)accessToken=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : null;
}

/**
 * Maps each Scholarly application role to its base portal path.
 */
export function getRoleDashboardUrl(role?: UserRole | string | null): string {
  const normalized = role?.toUpperCase();
  switch (normalized) {
    case "ADMIN":
      return "/admin";
    case "INSTRUCTOR":
      return "/instructor";
    case "STUDENT":
    default:
      return "/student";
  }
}

/**
 * Resolves the post-authentication redirect URL safely (prevents open redirects
 * and enforces role path boundaries).
 */
export function resolvePostAuthUrl(options: {
  accessToken?: string | null;
  userRole?: string | null;
  redirectUrl?: string | null;
}): string {
  const { accessToken, userRole, redirectUrl } = options;

  let role = userRole;
  if (!role && accessToken) {
    const decoded = decodeJwtPayload(accessToken);
    if (decoded?.role) role = decoded.role;
  }

  const defaultDashboard = getRoleDashboardUrl(role);
  if (!redirectUrl) return defaultDashboard;

  let cleanRedirect = redirectUrl.trim();
  try {
    cleanRedirect = decodeURIComponent(cleanRedirect);
  } catch {
    // preserve if malformed
  }

  if (
    cleanRedirect.startsWith("http://") ||
    cleanRedirect.startsWith("https://")
  ) {
    try {
      const parsed = new URL(cleanRedirect);
      cleanRedirect = `${parsed.pathname}${parsed.search}`;
    } catch {
      return defaultDashboard;
    }
  }

  const isSafeRelative =
    cleanRedirect.startsWith("/") &&
    !cleanRedirect.startsWith("//") &&
    !AUTH_ROUTES.some((route) => cleanRedirect.startsWith(route));

  if (!isSafeRelative) return defaultDashboard;

  const normalizedRole = role?.toUpperCase();
  if (normalizedRole === "STUDENT") {
    if (
      cleanRedirect.startsWith("/admin") ||
      cleanRedirect.startsWith("/instructor")
    ) {
      return "/student";
    }
    return cleanRedirect;
  }

  if (normalizedRole === "INSTRUCTOR") {
    if (cleanRedirect.startsWith("/admin")) {
      return "/instructor";
    }
    return cleanRedirect;
  }

  return cleanRedirect;
}

/**
 * Evaluates password strength across length, mixed case, digits, and symbols.
 */
export function getPasswordStrength(password: string) {
  if (!password) {
    return {
      score: 0,
      barClass: "bg-border",
      textClass: "text-muted-foreground",
      label: "Use 8+ chars, a number & a symbol",
    };
  }

  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  if (score === 0) score = 1;

  if (score === 1) {
    return {
      score,
      barClass: "bg-destructive",
      textClass: "text-destructive",
      label: "Weak · Use at least 8 characters",
    };
  }
  if (score === 2) {
    return {
      score,
      barClass: "bg-amber-500",
      textClass: "text-amber-600 dark:text-amber-400",
      label: "Fair · Add a number or symbol",
    };
  }
  if (score === 3) {
    return {
      score,
      barClass: "bg-primary",
      textClass: "text-primary",
      label: "Good · Add a symbol for a strong password",
    };
  }
  return {
    score,
    barClass: "bg-success",
    textClass: "text-success",
    label: "Strong · 8+ chars, number & symbol",
  };
}
