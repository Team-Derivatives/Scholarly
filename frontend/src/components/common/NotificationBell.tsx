"use client";

import { Bell, CheckCheck, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useDeleteNotification,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useMyNotifications,
} from "@/hooks/notification.hooks";
import { formatRelativeTime } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/authProvider";
import { useSocket } from "@/providers/socketProvider";
import type { UserRole } from "@/types/auth.types";
import type { NotificationRecord, NotificationType } from "@/types/notification.types";

function getNotificationHref(
  type: NotificationType | null | undefined,
  role: UserRole | undefined,
): string | null {
  switch (type) {
    case "GRADE":
      if (role === "STUDENT") return "/student/grades";
      if (role === "INSTRUCTOR") return "/instructor/grading";
      return "/admin";
    case "ASSIGNMENT":
      if (role === "INSTRUCTOR") return "/instructor/grading";
      if (role === "STUDENT") return "/student/courses";
      return "/admin/courses";
    case "AI":
      if (role === "STUDENT") return "/student";
      if (role === "INSTRUCTOR") return "/instructor/grading";
      return "/admin";
    case "COURSE":
      if (role === "STUDENT") return "/student/courses";
      if (role === "INSTRUCTOR") return "/instructor/courses";
      return "/admin/courses";
    case "PAYMENT":
      if (role === "ADMIN") return "/admin/orders";
      return "/student/courses";
    default:
      return null;
  }
}

function getTypeBadgeClass(type?: NotificationType | null): string {
  switch (type) {
    case "GRADE":
      return "bg-success/12 text-success";
    case "ASSIGNMENT":
      return "bg-warning/15 text-warning";
    case "AI":
      return "bg-primary/12 text-primary";
    case "PAYMENT":
      return "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400";
    default:
      return "bg-muted text-muted-foreground";
  }
}

export function NotificationBell({ className }: { className?: string }) {
  const router = useRouter();
  const { isAuthenticated, role } = useAuth();
  const { isConnected } = useSocket();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"ALL" | "UNREAD">("ALL");

  const notificationsQuery = useMyNotifications(
    { page: 1, limit: 20 },
    isAuthenticated,
    isConnected ? false : 30_000,
  );
  const markReadMutation = useMarkNotificationRead();
  const markAllReadMutation = useMarkAllNotificationsRead();
  const deleteMutation = useDeleteNotification();

  const rawNotifications = useMemo(
    () => notificationsQuery.data?.data?.notifications ?? [],
    [notificationsQuery.data?.data?.notifications],
  );
  const unreadCount = notificationsQuery.data?.data?.unreadCount ?? 0;

  const displayed = useMemo(
    () =>
      tab === "UNREAD"
        ? rawNotifications.filter((n) => !n.isRead)
        : rawNotifications,
    [rawNotifications, tab],
  );

  if (!isAuthenticated) {
    return null;
  }

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) {
      notificationsQuery.refetch();
    }
  };

  const handleClickItem = (notif: NotificationRecord) => {
    if (!notif.isRead) {
      markReadMutation.mutate(notif.id);
    }
    const href = getNotificationHref(notif.type, role);
    setOpen(false);
    if (href) {
      router.push(href);
    }
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : "Notifications"
        }
        className={cn(
          "relative flex size-[38px] shrink-0 cursor-pointer items-center justify-center rounded-[9px] border border-border bg-background text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
          className,
        )}
      >
        <Bell className="size-4" />
        {unreadCount > 0 ? (
          <span className="absolute -top-1 -right-1 flex min-w-[18px] items-center justify-center rounded-full bg-destructive px-1 py-0.5 font-mono text-[10px] font-bold leading-none text-white shadow-xs">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : null}
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-[360px] max-w-[calc(100vw-24px)] gap-0 overflow-hidden p-0"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border bg-background/70 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="font-heading text-[14px] font-bold text-foreground">
              Notifications
            </span>
            {unreadCount > 0 ? (
              <span className="rounded-full bg-primary/12 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-primary">
                {unreadCount} new
              </span>
            ) : null}
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={unreadCount === 0 || markAllReadMutation.isPending}
            onClick={() => markAllReadMutation.mutate()}
            className="h-7 rounded-[6px] px-2 text-[11.5px] font-semibold text-primary hover:bg-primary/10"
          >
            <CheckCheck className="size-3.5" />
            <span>Mark all read</span>
          </Button>
        </div>

        {/* Filter pills */}
        <div className="flex items-center gap-1.5 border-b border-border px-4 py-2">
          {(["ALL", "UNREAD"] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setTab(value)}
              className={cn(
                "cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors",
                tab === value
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-transparent bg-muted/60 text-muted-foreground hover:bg-muted",
              )}
            >
              {value === "ALL" ? "All" : `Unread (${unreadCount})`}
            </button>
          ))}
        </div>

        {/* Notification List */}
        <div className="max-h-[380px] overflow-y-auto">
          {notificationsQuery.isLoading ? (
            <div className="space-y-2 p-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full rounded-[8px]" />
              ))}
            </div>
          ) : displayed.length === 0 ? (
            <div className="flex flex-col items-center gap-1.5 px-6 py-10 text-center">
              <Bell className="size-5 text-muted-foreground/70" />
              <p className="text-[13px] font-semibold text-foreground">
                {tab === "UNREAD" ? "All caught up" : "No notifications yet"}
              </p>
              <p className="text-[12px] text-muted-foreground">
                {tab === "UNREAD"
                  ? "You have no unread notifications."
                  : "Live updates for grades, submissions, and AI insights will show up here."}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {displayed.map((notif) => (
                <div
                  key={notif.id}
                  onClick={() => handleClickItem(notif)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleClickItem(notif);
                    }
                  }}
                  className={cn(
                    "group flex cursor-pointer items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-muted/50",
                    !notif.isRead && "bg-primary/[0.04]",
                  )}
                >
                  <span
                    className={cn(
                      "mt-1.5 size-2 shrink-0 rounded-full",
                      notif.isRead ? "bg-transparent" : "bg-primary",
                    )}
                  />

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5">
                      {notif.type ? (
                        <span
                          className={cn(
                            "rounded px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase",
                            getTypeBadgeClass(notif.type),
                          )}
                        >
                          {notif.type}
                        </span>
                      ) : null}
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {formatRelativeTime(notif.createdAt)}
                      </span>
                    </div>

                    <p
                      className={cn(
                        "text-[12.5px] leading-snug text-foreground",
                        !notif.isRead ? "font-semibold" : "font-medium",
                      )}
                    >
                      {notif.title}
                    </p>

                    {notif.message ? (
                      <p className="line-clamp-2 text-[11.5px] leading-relaxed text-muted-foreground">
                        {notif.message}
                      </p>
                    ) : null}
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteMutation.mutate(notif.id);
                    }}
                    disabled={deleteMutation.isPending}
                    aria-label={`Delete "${notif.title}"`}
                    className="size-7 shrink-0 text-muted-foreground opacity-70 hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
