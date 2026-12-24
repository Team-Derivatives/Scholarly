"use client";

import {
  ArrowRight,
  Monitor,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { DashboardHeader } from "@/components/layouts/dashboard";
import {
  AdminEmptyState,
  AdminErrorState,
} from "@/components/admin/AdminStateViews";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getAdminApiError,
  useRevokeAllOtherSessions,
} from "@/hooks/admin.hooks";
import { useGetSessions, useRevokeSession } from "@/hooks/auth.hooks";
import { formatRelativeTime, parseUserAgent } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type { SessionRecord } from "@/types/auth.types";

export function AdminSessionsClient() {
  const sessionsQuery = useGetSessions();
  const revokeMutation = useRevokeSession();
  const revokeAllMutation = useRevokeAllOtherSessions();
  const [confirmSignOutAll, setConfirmSignOutAll] = useState(false);

  const sessions: SessionRecord[] = useMemo(
    () =>
      Array.isArray(sessionsQuery.data?.data) ? sessionsQuery.data.data : [],
    [sessionsQuery.data],
  );

  const { currentSession, otherSessions } = useMemo(() => {
    if (sessions.length === 0) {
      return { currentSession: null, otherSessions: [] as SessionRecord[] };
    }
    const flaggedIndex = sessions.findIndex(
      (s) => s.isCurrent === true || s.current === true,
    );
    const idx = flaggedIndex >= 0 ? flaggedIndex : 0;
    return {
      currentSession: sessions[idx],
      otherSessions: sessions.filter((_, i) => i !== idx),
    };
  }, [sessions]);

  const handleRevokeAll = () => {
    const ids = otherSessions.map((s) => s.id);
    if (ids.length === 0) return;
    revokeAllMutation.mutate(ids, {
      onSuccess: () => setConfirmSignOutAll(false),
    });
  };

  const renderDeviceIcon = (ua?: string | null, isCurrent = false) => {
    const { deviceType } = parseUserAgent(ua);
    const Icon = deviceType === "mobile" ? Smartphone : Monitor;
    return (
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-[10px]",
          isCurrent
            ? "bg-muted text-primary"
            : "border border-border bg-background text-muted-foreground",
        )}
      >
        <Icon className="size-[18px]" />
      </span>
    );
  };

  return (
    <>
      <DashboardHeader
        title="Active Sessions"
        badge={`${sessions.length} device${sessions.length === 1 ? "" : "s"}`}
        actions={
          <Button
            type="button"
            variant="outline"
            disabled={
              otherSessions.length === 0 || revokeAllMutation.isPending
            }
            onClick={() => setConfirmSignOutAll(true)}
            className="h-[36px] rounded-[9px] border-destructive/35 bg-destructive/5 px-3.5 text-[12.5px] font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            Sign out all other devices
          </Button>
        }
      />

      <main className="mx-auto w-full max-w-[760px] flex-1 space-y-5 px-4 py-8 sm:px-6">
        <p className="text-[13.5px] leading-relaxed text-muted-foreground">
          Every active BetterAuth session stored in Redis. Revoking a device
          signs it out immediately on the next request.
        </p>

        {sessionsQuery.isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-[88px] w-full rounded-[12px]" />
            <Skeleton className="h-[220px] w-full rounded-[12px]" />
          </div>
        ) : sessionsQuery.isError ? (
          <AdminErrorState
            title="Active sessions endpoint unavailable"
            message={getAdminApiError(
              sessionsQuery.error,
              "Could not retrieve device sessions from GET /api/v1/auth/sessions.",
            )}
            endpoint="GET /api/v1/auth/sessions"
            onRetry={() => sessionsQuery.refetch()}
          />
        ) : !currentSession ? (
          <AdminEmptyState
            icon={<Monitor className="size-5" />}
            title="No active sessions returned"
            description="Your active device sessions will be listed here once returned by the auth service."
          />
        ) : (
          <>
            {/* Current Session Card */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border-[1.5px] border-primary bg-card p-5">
              <div className="flex min-w-0 items-center gap-3.5">
                {renderDeviceIcon(currentSession.userAgent, true)}
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold text-foreground">
                    {parseUserAgent(currentSession.userAgent).title}
                  </p>
                  <p className="truncate text-[12px] text-muted-foreground">
                    {currentSession.location
                      ? `${currentSession.location} · `
                      : ""}
                    {currentSession.ipAddress || "IP unavailable"} · Signed in{" "}
                    {formatRelativeTime(currentSession.createdAt)}
                  </p>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <span className="inline-flex rounded-full bg-success/12 px-2.5 py-0.5 text-[11px] font-semibold text-success">
                  Current session
                </span>
                <p className="mt-1 text-[11.5px] font-medium text-success">
                  Active now
                </p>
              </div>
            </div>

            {/* Other Active Devices Card */}
            <div className="overflow-hidden rounded-[12px] border border-border bg-card">
              <div className="flex items-center justify-between border-b border-border bg-background/60 px-5 py-3">
                <p className="font-mono text-[11px] font-semibold tracking-[0.05em] text-muted-foreground uppercase">
                  Other active devices ({otherSessions.length})
                </p>
                <p className="font-mono text-[11px] text-muted-foreground uppercase">
                  Redis TTL: 14 days
                </p>
              </div>

              {otherSessions.length === 0 ? (
                <div className="px-5 py-8 text-center text-[13px] text-muted-foreground">
                  No other active device sessions found.
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {otherSessions.map((session, idx) => {
                    const isOldest = idx === otherSessions.length - 1 && otherSessions.length >= 2;
                    return (
                      <div
                        key={session.id}
                        className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          {renderDeviceIcon(session.userAgent)}
                          <div className="min-w-0">
                            <p className="truncate text-[13.5px] font-semibold text-foreground">
                              {parseUserAgent(session.userAgent).title}
                            </p>
                            <p className="truncate text-[12px] text-muted-foreground">
                              {session.location ? `${session.location} · ` : ""}
                              {session.ipAddress || "IP unavailable"} · Last
                              active{" "}
                              {formatRelativeTime(
                                session.updatedAt || session.createdAt,
                              )}
                            </p>
                          </div>
                        </div>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={revokeMutation.isPending}
                          onClick={() => revokeMutation.mutate(session.id)}
                          className={cn(
                            "h-8 rounded-[8px] px-3 text-[12px] font-semibold",
                            isOldest &&
                              "border-destructive/35 bg-destructive/5 text-destructive hover:bg-destructive/10 hover:text-destructive",
                          )}
                        >
                          Revoke
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}

        {/* Security Recommendation Banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-border bg-muted/60 px-4 py-3.5 text-[12.5px]">
          <div className="flex items-center gap-2.5 text-muted-foreground">
            <ShieldCheck className="size-4 shrink-0 text-primary" />
            <span>
              Notice an unfamiliar device? Revoke it and update your password.
            </span>
          </div>
          <Link
            href="/forgot-password"
            className="inline-flex shrink-0 items-center gap-1 font-semibold text-primary hover:underline"
          >
            <span>Reset password</span>
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </main>

      <AlertDialog
        open={confirmSignOutAll}
        onOpenChange={setConfirmSignOutAll}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Sign out all other devices?</AlertDialogTitle>
            <AlertDialogDescription>
              This revokes {otherSessions.length} other active session
              {otherSessions.length === 1 ? "" : "s"} immediately while keeping
              your current session signed in.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={revokeAllMutation.isPending}
              onClick={handleRevokeAll}
            >
              {revokeAllMutation.isPending
                ? "Signing out..."
                : "Sign Out Others"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
