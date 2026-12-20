import { type NextRequest, NextResponse } from "next/server";
import { AUTH_ROUTES } from "@/constants/roles";
import {
  DEV_ROLE_COOKIE,
  decodeJwtPayload,
  getRoleDashboardUrl,
  isDevAuthBypassEnabled,
  parseDevRole,
  resolvePostAuthUrl,
} from "@/lib/authUtils";

const VALID_ROLES = new Set(["STUDENT", "INSTRUCTOR", "ADMIN"]);

const ROLE_PREFIX_MAP: Array<{ prefix: string; role: string }> = [
  { prefix: "/student", role: "STUDENT" },
  { prefix: "/instructor", role: "INSTRUCTOR" },
  { prefix: "/admin", role: "ADMIN" },
];

export function proxy(request: NextRequest) {
  if (isDevAuthBypassEnabled()) {
    return NextResponse.next();
  }

  const devOverrideRole =
    process.env.NODE_ENV !== "production"
      ? parseDevRole(request.cookies.get(DEV_ROLE_COOKIE)?.value)
      : null;

  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get("accessToken")?.value;
  const decoded = decodeJwtPayload(token);

  // shortcut: proxy.ts decodes JWT without signature check (no shared secret in frontend); upgrade to backend HttpOnly session verification once backend auth is live.
  const isExpired =
    typeof decoded?.exp !== "number" || decoded.exp * 1000 <= Date.now();
  const normalizedRole =
    typeof decoded?.role === "string" ? decoded.role.toUpperCase() : null;
  const validRole =
    devOverrideRole ??
    (!isExpired && normalizedRole && VALID_ROLES.has(normalizedRole)
      ? normalizedRole
      : null);
  const isAuthenticated = Boolean(validRole);

  const isAuthPage = AUTH_ROUTES.some(
    (page) => pathname === page || pathname.startsWith(`${page}/`),
  );

  // 1. Authenticated users visiting auth pages are redirected to their dashboard
  if (isAuthPage && isAuthenticated && validRole) {
    const redirectParam = request.nextUrl.searchParams.get("redirect");
    const targetUrl = resolvePostAuthUrl({
      userRole: validRole,
      redirectUrl: redirectParam,
    });
    return NextResponse.redirect(new URL(targetUrl, request.url));
  }

  // 2. Role-based prefix protection
  for (const { prefix, role } of ROLE_PREFIX_MAP) {
    if (pathname.startsWith(prefix)) {
      if (!isAuthenticated) {
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("redirect", `${pathname}${search}`);
        return NextResponse.redirect(loginUrl);
      }

      if (validRole !== role) {
        const properUrl = getRoleDashboardUrl(validRole);
        return NextResponse.redirect(new URL(properUrl, request.url));
      }
    }
  }

  return NextResponse.next();
}

export const middleware = proxy;
export default proxy;

export const config = {
  matcher: [
    "/student/:path*",
    "/instructor/:path*",
    "/admin/:path*",
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
    "/account-verify",
  ],
};
