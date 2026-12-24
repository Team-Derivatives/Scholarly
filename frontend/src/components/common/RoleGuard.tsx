"use client";

import { ArrowRight, LogOut, ShieldAlert } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { clearClientAuthCookie, getRoleDashboardUrl } from "@/lib/authUtils";
import { useAuth } from "@/providers/authProvider";
import type { UserRole } from "@/types/auth.types";

interface RoleGuardProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function RoleGuard({
  allowedRoles,
  children,
  fallback,
}: RoleGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, role, isAuthenticated, isLoading, logout, logoutPending } =
    useAuth();

  const hasRequiredRole = Boolean(role && allowedRoles.includes(role));

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated || !user) {
      clearClientAuthCookie();
      const search =
        typeof window !== "undefined" ? window.location.search : "";
      const target = encodeURIComponent(`${pathname}${search}`);
      router.replace(`/login?redirect=${target}`);
      return;
    }

    if (!hasRequiredRole && role) {
      const targetPortal = getRoleDashboardUrl(role);
      const timer = setTimeout(() => {
        router.replace(targetPortal);
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [
    isLoading,
    isAuthenticated,
    user,
    hasRequiredRole,
    role,
    pathname,
    router,
  ]);

  if (isLoading) {
    if (fallback) return <>{fallback}</>;

    return (
      <div className="flex min-h-[60vh] w-full items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner className="size-4 text-primary" />
          <span>Loading...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="flex min-h-[60vh] w-full items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner className="size-4 text-primary" />
          <span>Redirecting...</span>
        </div>
      </div>
    );
  }

  if (!hasRequiredRole) {
    const designatedPortal = getRoleDashboardUrl(role);
    return (
      <div className="flex min-h-[70vh] w-full items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-destructive/20 bg-card p-6 text-center shadow-sm sm:p-8">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <ShieldAlert className="size-6" />
          </div>

          <h2 className="text-lg font-bold text-foreground">
            Clearance Restricted
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Your account is assigned the{" "}
            <span className="font-semibold text-foreground uppercase">
              {role || "UNKNOWN"}
            </span>{" "}
            role, which is not permitted to access this portal section.
          </p>

          <div className="mt-6 flex flex-col gap-2.5">
            <Button
              variant="default"
              size="sm"
              onClick={() => router.replace(designatedPortal)}
              className="w-full justify-center gap-2"
            >
              <span>Go to Your Designated Portal</span>
              <ArrowRight className="size-3.5" />
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => logout()}
              disabled={logoutPending}
              className="w-full justify-center gap-2 text-muted-foreground hover:text-destructive"
            >
              <LogOut className="size-3.5" />
              <span>Sign in with different account</span>
            </Button>
          </div>

          {role && (
            <p className="mt-4 animate-pulse text-[11px] text-muted-foreground">
              Automatically redirecting to your portal...
            </p>
          )}
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
