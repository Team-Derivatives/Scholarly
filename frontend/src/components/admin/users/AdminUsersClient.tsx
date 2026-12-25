"use client";

import {
  Ban,
  Check,
  ChevronDown,
  LogOut,
  Plus,
  Search,
  Shield,
  Users as UsersIcon,
} from "lucide-react";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { DashboardHeader } from "@/components/layouts/dashboard";
import { AdminPagination } from "@/components/admin/AdminPagination";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminSwitch,
  AdminTableSkeleton,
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  getAdminApiError,
  useAdminUsers,
  useBulkUsersAction,
  useUpdateUserRole,
  useUpdateUserStatus,
} from "@/hooks/admin.hooks";
import {
  formatRelativeTime,
  getInitials,
  useDebouncedValue,
} from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type { AdminUser } from "@/types/admin.types";
import type { UserRole } from "@/types/auth.types";
import { BulkRoleDialog } from "./BulkRoleDialog";
import { InviteUserDialog } from "./InviteUserDialog";
import { UserDetailSheet } from "./UserDetailSheet";

const ROLE_OPTIONS: Array<{ value: UserRole; label: string }> = [
  { value: "STUDENT", label: "Student" },
  { value: "INSTRUCTOR", label: "Instructor" },
  { value: "ADMIN", label: "Admin" },
];

function getRoleBadgeClass(role: UserRole): string {
  if (role === "ADMIN") {
    return "bg-foreground text-card border-foreground";
  }
  if (role === "INSTRUCTOR") {
    return "bg-accent/55 text-accent-foreground border-primary/20";
  }
  return "bg-muted text-muted-foreground border-border";
}

function getAvatarTint(role: UserRole): string {
  if (role === "ADMIN") return "bg-accent text-accent-foreground";
  if (role === "INSTRUCTOR") return "bg-primary/15 text-primary";
  return "bg-muted text-muted-foreground border border-border";
}

export function AdminUsersClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [searchInput, setSearchInput] = useState(
    () => searchParams.get("search") ?? "",
  );
  const debouncedSearch = useDebouncedValue(searchInput, 300);
  const [roleFilter, setRoleFilter] = useState<"ALL" | UserRole>(() => {
    const raw = searchParams.get("role");
    return raw === "STUDENT" || raw === "INSTRUCTOR" || raw === "ADMIN"
      ? raw
      : "ALL";
  });
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "ACTIVE" | "INACTIVE"
  >(() => {
    const raw = searchParams.get("status");
    return raw === "ACTIVE" || raw === "INACTIVE" ? raw : "ALL";
  });
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">(() =>
    searchParams.get("sort") === "desc" ? "desc" : "asc",
  );
  const [page, setPage] = useState(() => {
    const parsed = Number(searchParams.get("page"));
    return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
  });
  const [limit, setLimit] = useState(() => {
    const parsed = Number(searchParams.get("limit"));
    return [10, 20, 50].includes(parsed) ? parsed : 10;
  });

  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (roleFilter !== "ALL") params.set("role", roleFilter);
    if (statusFilter !== "ALL") params.set("status", statusFilter);
    if (sortOrder !== "asc") params.set("sort", sortOrder);
    if (page > 1) params.set("page", String(page));
    if (limit !== 10) params.set("limit", String(limit));
    const qs = params.toString();
    const current = window.location.search.replace(/^\?/, "");
    if (qs !== current) {
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }
  }, [
    debouncedSearch,
    roleFilter,
    statusFilter,
    sortOrder,
    page,
    limit,
    pathname,
    router,
  ]);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [inviteOpen, setInviteOpen] = useState(false);
  const [bulkRoleOpen, setBulkRoleOpen] = useState(false);
  const [bulkRevokeOpen, setBulkRevokeOpen] = useState(false);
  const [detailUserId, setDetailUserId] = useState<string | null>(null);

  const query = useAdminUsers({
    role: roleFilter === "ALL" ? undefined : roleFilter,
    isActive:
      statusFilter === "ALL" ? undefined : statusFilter === "ACTIVE",
    search: debouncedSearch || undefined,
    page,
    limit,
    sortBy: "name",
    sortOrder,
  });

  const roleMutation = useUpdateUserRole();
  const statusMutation = useUpdateUserStatus();
  const bulkMutation = useBulkUsersAction();

  const users: AdminUser[] = useMemo(
    () => (Array.isArray(query.data?.data) ? query.data.data : []),
    [query.data],
  );
  const meta = query.data?.meta;
  const total = meta?.total ?? users.length;
  const totalPages = meta?.totalPages ?? Math.max(1, Math.ceil(total / limit));

  const summary = useMemo(() => {
    const activeCount = users.filter((u) => u.isActive !== false).length;
    const instructorCount = users.filter((u) => u.role === "INSTRUCTOR").length;
    const inactiveCount = users.length - activeCount;
    return { activeCount, instructorCount, inactiveCount };
  }, [users]);

  const allSelected =
    users.length > 0 && users.every((u) => selectedIds.has(u.id));

  const toggleAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(users.map((u) => u.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const toggleOne = (id: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const selectedArray = Array.from(selectedIds);
  const hasSelection = selectedArray.length > 0;

  const runBulkAction = (action: Parameters<typeof bulkMutation.mutate>[0]) => {
    bulkMutation.mutate(action, {
      onSuccess: () => {
        setSelectedIds(new Set());
        setBulkRoleOpen(false);
        setBulkRevokeOpen(false);
      },
    });
  };

  return (
    <>
      <DashboardHeader
        title="Users"
        badge={total}
        actions={
          <>
            <div className="relative w-full sm:w-[256px]">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-[15px] -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setPage(1);
                }}
                placeholder="Search users or email..."
                className="h-[38px] rounded-[9px] bg-background pl-9 text-[13px]"
              />
            </div>

            <Button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="h-[36px] rounded-[9px] px-3.5 text-[13px] font-semibold"
            >
              <Plus className="size-3.5" />
              <span>Invite user</span>
            </Button>
          </>
        }
      />

      {/* Filter & Bulk Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-2.5 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger className="inline-flex h-[29px] items-center gap-1.5 rounded-[7px] border border-border bg-background px-[11px] text-[12px] font-medium text-foreground transition-colors hover:bg-muted">
              <span>
                Role:{" "}
                {roleFilter === "ALL"
                  ? "All"
                  : roleFilter[0] + roleFilter.slice(1).toLowerCase()}
              </span>
              <ChevronDown className="size-3 text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-36">
              {(["ALL", "ADMIN", "INSTRUCTOR", "STUDENT"] as const).map((r) => (
                <DropdownMenuItem
                  key={r}
                  onClick={() => {
                    setRoleFilter(r);
                    setPage(1);
                  }}
                >
                  <span className="flex-1">
                    {r === "ALL" ? "All roles" : r[0] + r.slice(1).toLowerCase()}
                  </span>
                  {roleFilter === r ? <Check className="size-3.5 text-primary" /> : null}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger className="inline-flex h-[29px] items-center gap-1.5 rounded-[7px] border border-border bg-background px-[11px] text-[12px] font-medium text-foreground transition-colors hover:bg-muted">
              <span>
                Status:{" "}
                {statusFilter === "ALL"
                  ? "All"
                  : statusFilter === "ACTIVE"
                    ? "Active"
                    : "Inactive"}
              </span>
              <ChevronDown className="size-3 text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-36">
              {(["ALL", "ACTIVE", "INACTIVE"] as const).map((s) => (
                <DropdownMenuItem
                  key={s}
                  onClick={() => {
                    setStatusFilter(s);
                    setPage(1);
                  }}
                >
                  <span className="flex-1">
                    {s === "ALL"
                      ? "All statuses"
                      : s === "ACTIVE"
                        ? "Active"
                        : "Inactive"}
                  </span>
                  {statusFilter === s ? (
                    <Check className="size-3.5 text-primary" />
                  ) : null}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="mx-1 hidden h-[18px] w-px bg-border sm:block" />

          <button
            type="button"
            disabled={!hasSelection || bulkMutation.isPending}
            onClick={() => setBulkRoleOpen(true)}
            className="inline-flex h-[29px] items-center gap-1.5 rounded-[7px] px-2 text-[12px] font-medium text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-45"
          >
            <Shield className="size-[13px] text-muted-foreground" />
            <span>Change role</span>
          </button>

          <button
            type="button"
            disabled={!hasSelection || bulkMutation.isPending}
            onClick={() =>
              runBulkAction({ type: "activate", userIds: selectedArray })
            }
            className="inline-flex h-[29px] items-center gap-1.5 rounded-[7px] px-2 text-[12px] font-medium text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-45"
          >
            <Check className="size-[13px] text-muted-foreground" />
            <span>Activate</span>
          </button>

          <button
            type="button"
            disabled={!hasSelection || bulkMutation.isPending}
            onClick={() =>
              runBulkAction({ type: "deactivate", userIds: selectedArray })
            }
            className="inline-flex h-[29px] items-center gap-1.5 rounded-[7px] px-2 text-[12px] font-medium text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-45"
          >
            <Ban className="size-[13px] text-muted-foreground" />
            <span>Deactivate</span>
          </button>

          <button
            type="button"
            disabled={!hasSelection || bulkMutation.isPending}
            onClick={() => setBulkRevokeOpen(true)}
            className="inline-flex h-[29px] items-center gap-1.5 rounded-[7px] px-2 text-[12px] font-medium text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-45"
          >
            <LogOut className="size-[13px] text-muted-foreground" />
            <span>Revoke sessions</span>
          </button>
        </div>

        <p className="text-[12px] text-muted-foreground tabular-nums">
          {hasSelection ? (
            <span className="font-semibold text-primary">
              {selectedArray.length} selected ·{" "}
            </span>
          ) : null}
          {summary.activeCount} active · {summary.instructorCount} instructors ·{" "}
          {summary.inactiveCount} inactive
        </p>
      </div>

      {/* Data Table */}
      <div className="flex-1 overflow-x-auto">
        {query.isLoading ? (
          <AdminTableSkeleton rows={8} columns={7} />
        ) : query.isError ? (
          <div className="p-6">
            <AdminErrorState
              title="Users endpoint unavailable"
              message={getAdminApiError(
                query.error,
                "Could not load users from GET /api/v1/users.",
              )}
              endpoint="GET /api/v1/users"
              onRetry={() => query.refetch()}
            />
          </div>
        ) : users.length === 0 ? (
          <AdminEmptyState
            icon={<UsersIcon className="size-5" />}
            title="No users match your filters"
            description="Try clearing search or role filters, or invite a new user."
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchInput("");
                  setRoleFilter("ALL");
                  setStatusFilter("ALL");
                }}
              >
                Reset filters
              </Button>
            }
          />
        ) : (
          <table className="w-full min-w-[900px] border-collapse text-left">
            <thead>
              <tr className="h-[40px] border-b border-border bg-background/50 text-[12px] font-medium text-muted-foreground">
                <th className="w-[52px] pl-6 pr-2">
                  <Checkbox
                    checked={allSelected}
                    onCheckedChange={(checked) => toggleAll(Boolean(checked))}
                    aria-label="Select all users"
                  />
                </th>
                <th className="px-2">
                  <button
                    type="button"
                    onClick={() =>
                      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
                    }
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    <span>User</span>
                    <span>{sortOrder === "asc" ? "↓" : "↑"}</span>
                  </button>
                </th>
                <th className="w-[152px] px-2">Status</th>
                <th className="w-[245px] px-2">Email</th>
                <th className="w-[140px] px-2">Role</th>
                <th className="w-[90px] px-2">Verified</th>
                <th className="w-[110px] px-2">Sessions</th>
                <th className="w-[130px] pl-2 pr-6">Last activity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-[13px]">
              {users.map((user) => {
                const isSelected = selectedIds.has(user.id);
                const isActive = user.isActive !== false;
                const sessionCount =
                  user.activeSessionsCount ?? user._count?.sessions ?? 0;

                return (
                  <tr
                    key={user.id}
                    className={cn(
                      "h-[64px] transition-colors",
                      isSelected ? "bg-muted/80" : "hover:bg-muted/35",
                    )}
                  >
                    <td className="pl-6 pr-2">
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={(checked) =>
                          toggleOne(user.id, Boolean(checked))
                        }
                        aria-label={`Select ${user.name}`}
                      />
                    </td>

                    <td className="px-2">
                      <button
                        type="button"
                        onClick={() => setDetailUserId(user.id)}
                        className="flex items-center gap-3 text-left hover:underline"
                      >
                        {user.image ? (
                          <Image
                            src={user.image}
                            alt={user.name}
                            width={32}
                            height={32}
                            unoptimized
                            className="size-8 shrink-0 rounded-full object-cover"
                          />
                        ) : (
                          <span
                            className={cn(
                              "flex size-8 shrink-0 items-center justify-center rounded-full font-heading text-[11px] font-bold",
                              getAvatarTint(user.role),
                            )}
                          >
                            {getInitials(user.name)}
                          </span>
                        )}
                        <span className="truncate font-semibold text-foreground">
                          {user.name}
                        </span>
                      </button>
                    </td>

                    <td className="px-2">
                      <div className="flex items-center gap-2.5">
                        <AdminSwitch
                          checked={isActive}
                          disabled={statusMutation.isPending}
                          ariaLabel={`Toggle status for ${user.name}`}
                          onCheckedChange={(checked) =>
                            statusMutation.mutate({
                              userId: user.id,
                              isActive: checked,
                            })
                          }
                        />
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                            isActive
                              ? "bg-success/10 text-success"
                              : "bg-destructive/10 text-destructive",
                          )}
                        >
                          {isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </td>

                    <td className="px-2 text-muted-foreground">
                      <span className="block truncate">{user.email}</span>
                    </td>

                    <td className="px-2">
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          className={cn(
                            "inline-flex h-[26px] items-center gap-1 rounded-[7px] border px-2.5 text-[11.5px] font-semibold transition-colors",
                            getRoleBadgeClass(user.role),
                          )}
                        >
                          <span>
                            {user.role[0] + user.role.slice(1).toLowerCase()}
                          </span>
                          <ChevronDown className="size-3 opacity-80" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="w-[180px]">
                          {ROLE_OPTIONS.map((opt) => (
                            <DropdownMenuItem
                              key={opt.value}
                              disabled={roleMutation.isPending}
                              onClick={() => {
                                if (opt.value !== user.role) {
                                  roleMutation.mutate({
                                    userId: user.id,
                                    role: opt.value,
                                  });
                                }
                              }}
                            >
                              <span className="flex-1 font-medium">
                                {opt.label}
                              </span>
                              {user.role === opt.value ? (
                                <Check className="size-3.5 text-primary" />
                              ) : null}
                            </DropdownMenuItem>
                          ))}
                          <DropdownMenuSeparator />
                          <p className="px-2 py-1 text-[10.5px] text-muted-foreground">
                            Updates RBAC immediately
                          </p>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>

                    <td className="px-2">
                      {user.emailVerified ? (
                        <Check className="size-4 text-success" />
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>

                    <td className="px-2 font-mono text-[12px] tabular-nums">
                      {sessionCount > 0 ? (
                        <span className="font-semibold text-foreground">
                          {sessionCount} active
                        </span>
                      ) : (
                        <span className="text-muted-foreground">0</span>
                      )}
                    </td>

                    <td className="pl-2 pr-6 text-[12.5px] text-muted-foreground tabular-nums">
                      {formatRelativeTime(
                        user.lastActiveAt || user.updatedAt || user.createdAt,
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <AdminPagination
        page={page}
        limit={limit}
        total={total}
        totalPages={totalPages}
        itemLabel="users"
        onPageChange={setPage}
        onLimitChange={(next) => {
          setLimit(next);
          setPage(1);
        }}
      />

      <InviteUserDialog open={inviteOpen} onOpenChange={setInviteOpen} />

      <BulkRoleDialog
        open={bulkRoleOpen}
        count={selectedArray.length}
        isPending={bulkMutation.isPending}
        onOpenChange={setBulkRoleOpen}
        onConfirm={(role) =>
          runBulkAction({ type: "role", userIds: selectedArray, role })
        }
      />

      <AlertDialog open={bulkRevokeOpen} onOpenChange={setBulkRevokeOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Revoke sessions for {selectedArray.length} user
              {selectedArray.length === 1 ? "" : "s"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Per the API contract,{" "}
              <span className="font-mono text-[11px]">DELETE /users/:userId</span>{" "}
              soft-deletes each selected user (sets{" "}
              <span className="font-mono text-[11px]">isActive: false</span>) and
              revokes all of their active sessions.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={bulkMutation.isPending}
              onClick={() =>
                runBulkAction({ type: "revoke", userIds: selectedArray })
              }
            >
              {bulkMutation.isPending ? "Revoking..." : "Revoke & Deactivate"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <UserDetailSheet
        userId={detailUserId}
        onOpenChange={(open) => {
          if (!open) setDetailUserId(null);
        }}
      />
    </>
  );
}
