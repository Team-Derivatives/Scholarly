"use client";

import { CheckCircle2, Mail, Shield, Trash2 } from "lucide-react";
import Image from "next/image";
import { AdminErrorState, AdminSwitch } from "@/components/admin/AdminStateViews";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getAdminApiError,
  useAdminUser,
  useDeleteUser,
  useUpdateUserRole,
  useUpdateUserStatus,
} from "@/hooks/admin.hooks";
import { formatDateShort, getInitials } from "@/lib/adminUtils";
import type { UserRole } from "@/types/auth.types";

interface UserDetailSheetProps {
  userId: string | null;
  onOpenChange: (open: boolean) => void;
}

export function UserDetailSheet({
  userId,
  onOpenChange,
}: UserDetailSheetProps) {
  const userQuery = useAdminUser(userId);
  const roleMutation = useUpdateUserRole();
  const statusMutation = useUpdateUserStatus();
  const deleteMutation = useDeleteUser();

  const detail = userQuery.data?.data;

  return (
    <Sheet open={Boolean(userId)} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-[420px] p-0 gap-0">
        <SheetHeader className="border-b border-border px-5 py-4">
          <SheetTitle>User details</SheetTitle>
          <SheetDescription className="font-mono text-[11px]">
            GET /users/{userId ? userId.slice(0, 8) : ""}
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto p-5">
          {userQuery.isLoading ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Skeleton className="size-12 rounded-full" />
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-52" />
                </div>
              </div>
              <Skeleton className="h-24 w-full rounded-[12px]" />
              <Skeleton className="h-32 w-full rounded-[12px]" />
            </div>
          ) : userQuery.isError ? (
            <AdminErrorState
              title="Unable to load user details"
              message={getAdminApiError(
                userQuery.error,
                "Could not fetch this user record.",
              )}
              endpoint="GET /api/v1/users/:userId"
              onRetry={() => userQuery.refetch()}
            />
          ) : detail ? (
            <div className="space-y-5">
              {/* Profile header */}
              <div className="flex items-center gap-3.5">
                {detail.image ? (
                  <Image
                    src={detail.image}
                    alt={detail.name}
                    width={48}
                    height={48}
                    unoptimized
                    className="size-12 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent font-heading text-[15px] font-bold text-accent-foreground">
                    {getInitials(detail.name)}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-heading text-[16px] font-bold text-foreground">
                    {detail.name}
                  </p>
                  <div className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
                    <Mail className="size-3.5 shrink-0" />
                    <span className="truncate">{detail.email}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[11px]">
                    {detail.emailVerified ? (
                      <span className="inline-flex items-center gap-1 font-medium text-success">
                        <CheckCircle2 className="size-3" /> Verified
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Unverified</span>
                    )}
                    <span className="text-border">•</span>
                    <span className="text-muted-foreground">
                      Joined {formatDateShort(detail.createdAt)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Stats grid */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-[10px] border border-border bg-muted/40 p-3 text-center">
                  <p className="font-heading text-[18px] font-bold text-foreground tabular-nums">
                    {detail.stats?.enrolledCourses ??
                      detail._count?.enrollments ??
                      0}
                  </p>
                  <p className="text-[11px] text-muted-foreground">Enrolled</p>
                </div>
                <div className="rounded-[10px] border border-border bg-muted/40 p-3 text-center">
                  <p className="font-heading text-[18px] font-bold text-foreground tabular-nums">
                    {detail.stats?.completedCourses ??
                      detail.stats?.certificatesEarned ??
                      0}
                  </p>
                  <p className="text-[11px] text-muted-foreground">Completed</p>
                </div>
                <div className="rounded-[10px] border border-border bg-muted/40 p-3 text-center">
                  <p className="font-heading text-[18px] font-bold text-foreground tabular-nums">
                    {detail.stats?.ordersCount ?? detail._count?.orders ?? 0}
                  </p>
                  <p className="text-[11px] text-muted-foreground">Orders</p>
                </div>
              </div>

              {/* Controls */}
              <div className="space-y-4 rounded-[12px] border border-border bg-card p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[13px] font-semibold text-foreground">
                      Account status
                    </p>
                    <p className="text-[11.5px] text-muted-foreground">
                      {detail.isActive !== false
                        ? "Active — can sign in normally"
                        : "Inactive — access blocked"}
                    </p>
                  </div>
                  <AdminSwitch
                    checked={detail.isActive !== false}
                    disabled={statusMutation.isPending}
                    ariaLabel="Toggle user active status"
                    onCheckedChange={(checked) =>
                      statusMutation.mutate({
                        userId: detail.id,
                        isActive: checked,
                      })
                    }
                  />
                </div>

                <div className="space-y-1.5 border-t border-border pt-3.5">
                  <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-foreground">
                    <Shield className="size-3.5 text-primary" />
                    <span>RBAC Role</span>
                  </div>
                  <Select
                    value={detail.role}
                    onValueChange={(value) => {
                      if (
                        value === "ADMIN" ||
                        value === "INSTRUCTOR" ||
                        value === "STUDENT"
                      ) {
                        roleMutation.mutate({
                          userId: detail.id,
                          role: value as UserRole,
                        });
                      }
                    }}
                  >
                    <SelectTrigger className="h-9 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="STUDENT">Student</SelectItem>
                      <SelectItem value="INSTRUCTOR">Instructor</SelectItem>
                      <SelectItem value="ADMIN">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Bio if present */}
              {detail.bio ? (
                <div className="space-y-1">
                  <p className="text-[12px] font-semibold text-muted-foreground uppercase tracking-wide">
                    Bio
                  </p>
                  <p className="rounded-[10px] border border-border bg-muted/30 p-3 text-[13px] leading-relaxed text-foreground">
                    {detail.bio}
                  </p>
                </div>
              ) : null}

              {/* Deactivate & revoke */}
              <div className="rounded-[12px] border border-destructive/25 bg-destructive/5 p-4 space-y-2.5">
                <p className="text-[12.5px] font-semibold text-foreground">
                  Revoke access
                </p>
                <p className="text-[12px] text-muted-foreground">
                  Soft-deletes this account (sets{" "}
                  <span className="font-mono text-[11px]">isActive: false</span>)
                  and revokes all active sessions.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
                  disabled={deleteMutation.isPending}
                  onClick={() =>
                    deleteMutation.mutate(detail.id, {
                      onSuccess: () => onOpenChange(false),
                    })
                  }
                >
                  <Trash2 className="size-3.5" />
                  <span>
                    {deleteMutation.isPending
                      ? "Deactivating..."
                      : "Deactivate & Revoke Sessions"}
                  </span>
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
