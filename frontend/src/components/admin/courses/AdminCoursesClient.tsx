"use client";

import {
  Archive,
  BookOpen,
  Check,
  ChevronDown,
  Eye,
  Plus,
  Search,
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
  useAdminCourses,
  useBulkCoursesStatus,
  useCategories,
  useUpdateCourseStatus,
} from "@/hooks/admin.hooks";
import {
  formatCurrency,
  formatRelativeTime,
  getCourseMonogram,
  useDebouncedValue,
} from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type { AdminCourse, Category, CourseStatus } from "@/types/admin.types";
import { CoursePreviewSheet } from "./CoursePreviewSheet";
import { CreateCourseDialog } from "./CreateCourseDialog";

function parseInitialStatus(raw: string | null): "ALL" | CourseStatus {
  if (raw === "DRAFT" || raw === "PUBLISHED" || raw === "ARCHIVED") {
    return raw;
  }
  return "ALL";
}

function getStatusBadgeClass(status: CourseStatus): string {
  if (status === "PUBLISHED") {
    return "bg-success/12 text-success border-success/25";
  }
  if (status === "DRAFT") {
    return "bg-warning/12 text-warning border-warning/25";
  }
  return "bg-destructive/12 text-destructive border-destructive/25";
}

function getStatusDotClass(status: CourseStatus): string {
  if (status === "PUBLISHED") return "bg-success";
  if (status === "DRAFT") return "bg-warning";
  return "bg-destructive";
}

const ALLOWED_STATUS_TRANSITIONS: Record<CourseStatus, CourseStatus[]> = {
  DRAFT: ["PUBLISHED"],
  PUBLISHED: ["ARCHIVED", "DRAFT"],
  ARCHIVED: ["PUBLISHED"],
};

function getStatusLabel(status: CourseStatus): string {
  return status[0] + status.slice(1).toLowerCase();
}

export function AdminCoursesClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [searchInput, setSearchInput] = useState(
    () => searchParams.get("search") ?? "",
  );
  const debouncedSearch = useDebouncedValue(searchInput, 300);
  const [statusFilter, setStatusFilter] = useState<"ALL" | CourseStatus>(() =>
    parseInitialStatus(searchParams.get("status")),
  );
  const [categoryFilter, setCategoryFilter] = useState<string>(
    () => searchParams.get("categoryId") || "ALL",
  );
  const [instructorFilter, setInstructorFilter] = useState<string>(
    () => searchParams.get("instructorId") || "ALL",
  );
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
    if (statusFilter !== "ALL") params.set("status", statusFilter);
    if (categoryFilter !== "ALL") params.set("categoryId", categoryFilter);
    if (instructorFilter !== "ALL") params.set("instructorId", instructorFilter);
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
    statusFilter,
    categoryFilter,
    instructorFilter,
    sortOrder,
    page,
    limit,
    pathname,
    router,
  ]);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [createOpen, setCreateOpen] = useState(false);
  const [previewCourseId, setPreviewCourseId] = useState<string | null>(null);

  const categoriesQuery = useCategories();
  // Live GET /api/v1/courses (PR #14) accepts categoryId, search, page, limit.
  const coursesQuery = useAdminCourses({
    categoryId: categoryFilter === "ALL" ? undefined : categoryFilter,
    search: debouncedSearch || undefined,
    page,
    limit,
  });

  const statusMutation = useUpdateCourseStatus();
  const bulkStatusMutation = useBulkCoursesStatus();

  const categories: Category[] = useMemo(
    () =>
      Array.isArray(categoriesQuery.data?.data)
        ? categoriesQuery.data.data
        : [],
    [categoriesQuery.data],
  );

  const rawCourses: AdminCourse[] = useMemo(
    () =>
      Array.isArray(coursesQuery.data?.data) ? coursesQuery.data.data : [],
    [coursesQuery.data],
  );

  const courses: AdminCourse[] = useMemo(() => {
    const filtered = rawCourses.filter((c) => {
      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
      if (instructorFilter !== "ALL" && c.instructorId !== instructorFilter) {
        return false;
      }
      return true;
    });
    return [...filtered].sort((a, b) =>
      sortOrder === "asc"
        ? a.title.localeCompare(b.title)
        : b.title.localeCompare(a.title),
    );
  }, [rawCourses, statusFilter, instructorFilter, sortOrder]);

  const instructorOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of rawCourses) {
      if (c.instructor?.id && c.instructor?.name) {
        map.set(c.instructor.id, c.instructor.name);
      }
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [rawCourses]);

  const meta = coursesQuery.data?.meta;
  const total = meta?.total ?? courses.length;
  const totalPages = meta?.totalPages ?? Math.max(1, Math.ceil(total / limit));

  const summary = useMemo(() => {
    const published = courses.filter((c) => c.status === "PUBLISHED").length;
    const draft = courses.filter((c) => c.status === "DRAFT").length;
    const archived = courses.filter((c) => c.status === "ARCHIVED").length;
    return { published, draft, archived };
  }, [courses]);

  const allSelected =
    courses.length > 0 && courses.every((c) => selectedIds.has(c.id));

  const toggleAll = (checked: boolean) => {
    if (checked) setSelectedIds(new Set(courses.map((c) => c.id)));
    else setSelectedIds(new Set());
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

  const selectedCategoryName =
    categoryFilter === "ALL"
      ? "All"
      : categories.find((c) => c.id === categoryFilter)?.name ?? "Selected";

  const selectedInstructorName =
    instructorFilter === "ALL"
      ? "All"
      : instructorOptions.find((i) => i.id === instructorFilter)?.name ??
        "Selected";

  const handleBulkStatus = (status: CourseStatus) => {
    bulkStatusMutation.mutate(
      { courseIds: selectedArray, status },
      { onSuccess: () => setSelectedIds(new Set()) },
    );
  };

  return (
    <>
      <DashboardHeader
        title="Courses"
        badge={total}
        actions={
          <>
            <div className="relative w-full sm:w-[270px]">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-[15px] -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setPage(1);
                }}
                placeholder="Search course title or instructor..."
                className="h-[38px] rounded-[9px] bg-background pl-9 text-[13px]"
              />
            </div>

            <Button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="h-[36px] rounded-[9px] px-3.5 text-[13px] font-semibold"
            >
              <Plus className="size-3.5" />
              <span>New course</span>
            </Button>
          </>
        }
      />

      {/* Filter & Bulk Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-2.5 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger className="inline-flex h-[29px] items-center gap-1.5 rounded-[7px] border border-border bg-background px-[11px] text-[12px] font-medium text-foreground transition-colors hover:bg-muted">
              <span>
                Status:{" "}
                {statusFilter === "ALL" ? "All" : getStatusLabel(statusFilter)}
              </span>
              <ChevronDown className="size-3 text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-36">
              {(["ALL", "PUBLISHED", "DRAFT", "ARCHIVED"] as const).map((s) => (
                <DropdownMenuItem
                  key={s}
                  onClick={() => {
                    setStatusFilter(s);
                    setPage(1);
                  }}
                >
                  <span className="flex-1">
                    {s === "ALL" ? "All statuses" : getStatusLabel(s)}
                  </span>
                  {statusFilter === s ? (
                    <Check className="size-3.5 text-primary" />
                  ) : null}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger className="inline-flex h-[29px] items-center gap-1.5 rounded-[7px] border border-border bg-background px-[11px] text-[12px] font-medium text-foreground transition-colors hover:bg-muted">
              <span className="max-w-[140px] truncate">
                Category: {selectedCategoryName}
              </span>
              <ChevronDown className="size-3 text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              <DropdownMenuItem
                onClick={() => {
                  setCategoryFilter("ALL");
                  setPage(1);
                }}
              >
                <span className="flex-1">All categories</span>
                {categoryFilter === "ALL" ? (
                  <Check className="size-3.5 text-primary" />
                ) : null}
              </DropdownMenuItem>
              {categories.map((cat) => (
                <DropdownMenuItem
                  key={cat.id}
                  onClick={() => {
                    setCategoryFilter(cat.id);
                    setPage(1);
                  }}
                >
                  <span className="flex-1 truncate">{cat.name}</span>
                  {categoryFilter === cat.id ? (
                    <Check className="size-3.5 text-primary" />
                  ) : null}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger className="inline-flex h-[29px] items-center gap-1.5 rounded-[7px] border border-border bg-background px-[11px] text-[12px] font-medium text-foreground transition-colors hover:bg-muted">
              <span className="max-w-[140px] truncate">
                Instructor: {selectedInstructorName}
              </span>
              <ChevronDown className="size-3 text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              <DropdownMenuItem
                onClick={() => {
                  setInstructorFilter("ALL");
                  setPage(1);
                }}
              >
                <span className="flex-1">All instructors</span>
                {instructorFilter === "ALL" ? (
                  <Check className="size-3.5 text-primary" />
                ) : null}
              </DropdownMenuItem>
              {instructorOptions.map((inst) => (
                <DropdownMenuItem
                  key={inst.id}
                  onClick={() => {
                    setInstructorFilter(inst.id);
                    setPage(1);
                  }}
                >
                  <span className="flex-1 truncate">{inst.name}</span>
                  {instructorFilter === inst.id ? (
                    <Check className="size-3.5 text-primary" />
                  ) : null}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="mx-1 hidden h-[18px] w-px bg-border sm:block" />

          <button
            type="button"
            disabled={!hasSelection || bulkStatusMutation.isPending}
            onClick={() => handleBulkStatus("PUBLISHED")}
            className="inline-flex h-[29px] items-center gap-1.5 rounded-[7px] px-2 text-[12px] font-medium text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-45"
          >
            <Check className="size-[13px] text-muted-foreground" />
            <span>Publish</span>
          </button>

          <button
            type="button"
            disabled={!hasSelection || bulkStatusMutation.isPending}
            onClick={() => handleBulkStatus("ARCHIVED")}
            className="inline-flex h-[29px] items-center gap-1.5 rounded-[7px] px-2 text-[12px] font-medium text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-45"
          >
            <Archive className="size-[13px] text-muted-foreground" />
            <span>Archive</span>
          </button>

          <button
            type="button"
            disabled={selectedArray.length !== 1}
            onClick={() => {
              if (selectedArray.length === 1) {
                setPreviewCourseId(selectedArray[0]);
              }
            }}
            className="inline-flex h-[29px] items-center gap-1.5 rounded-[7px] px-2 text-[12px] font-medium text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-45"
          >
            <Eye className="size-[13px] text-muted-foreground" />
            <span>Preview</span>
          </button>
        </div>

        <p className="text-[12px] text-muted-foreground tabular-nums">
          {hasSelection ? (
            <span className="font-semibold text-primary">
              {selectedArray.length} selected ·{" "}
            </span>
          ) : null}
          {summary.published} published · {summary.draft} draft ·{" "}
          {summary.archived} archived
        </p>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-x-auto">
        {coursesQuery.isLoading ? (
          <AdminTableSkeleton rows={8} columns={7} />
        ) : coursesQuery.isError ? (
          <div className="p-6">
            <AdminErrorState
              title="Courses endpoint unavailable"
              message={getAdminApiError(
                coursesQuery.error,
                "Could not load courses from GET /api/v1/courses.",
              )}
              endpoint="GET /api/v1/courses"
              onRetry={() => coursesQuery.refetch()}
            />
          </div>
        ) : courses.length === 0 ? (
          <AdminEmptyState
            icon={<BookOpen className="size-5" />}
            title="No courses match your filters"
            description={
              statusFilter === "DRAFT" || statusFilter === "ARCHIVED"
                ? "Live GET /api/v1/courses currently returns only PUBLISHED courses until backend admin filtering is added."
                : "Adjust the status, category, or search filter, or create a new draft course."
            }
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchInput("");
                  setStatusFilter("ALL");
                  setCategoryFilter("ALL");
                  setInstructorFilter("ALL");
                }}
              >
                Reset filters
              </Button>
            }
          />
        ) : (
          <table className="w-full min-w-[960px] border-collapse text-left">
            <thead>
              <tr className="h-[40px] border-b border-border bg-background/50 text-[12px] font-medium text-muted-foreground">
                <th className="w-[52px] pl-6 pr-2">
                  <Checkbox
                    checked={allSelected}
                    onCheckedChange={(checked) => toggleAll(Boolean(checked))}
                    aria-label="Select all courses"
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
                    <span>Course</span>
                    <span>{sortOrder === "asc" ? "↓" : "↑"}</span>
                  </button>
                </th>
                <th className="w-[175px] px-2">Instructor</th>
                <th className="w-[100px] px-2">Students</th>
                <th className="w-[90px] px-2">Price</th>
                <th className="w-[140px] px-2">Status</th>
                <th className="w-[155px] px-2">Moderation</th>
                <th className="w-[125px] pl-2 pr-6">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-[13px]">
              {courses.map((course) => {
                const isSelected = selectedIds.has(course.id);
                const isPublished = course.status === "PUBLISHED";
                const studentsCount =
                  course.enrolledCount ?? course._count?.enrollments ?? 0;

                return (
                  <tr
                    key={course.id}
                    className={cn(
                      "h-[68px] transition-colors",
                      isSelected ? "bg-muted/80" : "hover:bg-muted/35",
                    )}
                  >
                    <td className="pl-6 pr-2">
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={(checked) =>
                          toggleOne(course.id, Boolean(checked))
                        }
                        aria-label={`Select ${course.title}`}
                      />
                    </td>

                    <td className="px-2">
                      <button
                        type="button"
                        onClick={() => setPreviewCourseId(course.id)}
                        className="flex items-center gap-3 text-left group"
                      >
                        {course.thumbnail ? (
                          <Image
                            src={course.thumbnail}
                            alt={course.title}
                            width={36}
                            height={36}
                            unoptimized
                            className="size-9 shrink-0 rounded-[8px] border border-border object-cover"
                          />
                        ) : (
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-[8px] border border-border bg-muted font-mono text-[11px] font-bold text-foreground">
                            {getCourseMonogram(course.title, course.slug)}
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground group-hover:underline">
                            {course.title}
                          </p>
                          <p className="truncate font-mono text-[11px] text-muted-foreground">
                            {course.slug}
                            {course.category?.name
                              ? ` · ${course.category.name}`
                              : ""}
                          </p>
                        </div>
                      </button>
                    </td>

                    <td className="px-2 text-muted-foreground">
                      <span className="block truncate">
                        {course.instructor?.name || "—"}
                      </span>
                    </td>

                    <td className="px-2 font-mono text-[12.5px] font-semibold text-foreground tabular-nums">
                      {studentsCount.toLocaleString()}
                    </td>

                    <td className="px-2 text-[13px] font-medium text-foreground tabular-nums">
                      {Number(course.price) === 0
                        ? "Free"
                        : formatCurrency(course.price)}
                    </td>

                    <td className="px-2">
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          className={cn(
                            "inline-flex h-[26px] items-center gap-1.5 rounded-[7px] border px-2.5 text-[11.5px] font-semibold transition-colors",
                            getStatusBadgeClass(course.status),
                          )}
                        >
                          <span
                            className={cn(
                              "size-1.5 rounded-full",
                              getStatusDotClass(course.status),
                            )}
                          />
                          <span>{getStatusLabel(course.status)}</span>
                          <ChevronDown className="size-3 opacity-75" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="w-[172px]">
                          {[
                            course.status,
                            ...ALLOWED_STATUS_TRANSITIONS[course.status],
                          ].map(
                            (st) => (
                              <DropdownMenuItem
                                key={st}
                                disabled={statusMutation.isPending}
                                onClick={() => {
                                  if (st !== course.status) {
                                    statusMutation.mutate({
                                      courseId: course.id,
                                      status: st,
                                    });
                                  }
                                }}
                              >
                                <span
                                  className={cn(
                                    "size-2 rounded-full",
                                    getStatusDotClass(st),
                                  )}
                                />
                                <span className="flex-1 font-medium">
                                  {getStatusLabel(st)}
                                </span>
                                {course.status === st ? (
                                  <Check className="size-3.5 text-primary" />
                                ) : null}
                              </DropdownMenuItem>
                            ),
                          )}
                          <DropdownMenuSeparator />
                          <p className="px-2 py-1 text-[10.5px] text-muted-foreground">
                            Archived hides from catalog
                          </p>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>

                    <td className="px-2">
                      <div className="flex items-center gap-2.5">
                        <AdminSwitch
                          checked={isPublished}
                          disabled={statusMutation.isPending}
                          ariaLabel={`Toggle publish for ${course.title}`}
                          onCheckedChange={(checked) =>
                            statusMutation.mutate({
                              courseId: course.id,
                              status: checked ? "PUBLISHED" : "ARCHIVED",
                            })
                          }
                        />
                        <button
                          type="button"
                          disabled={statusMutation.isPending}
                          onClick={() =>
                            statusMutation.mutate({
                              courseId: course.id,
                              status: isPublished ? "ARCHIVED" : "PUBLISHED",
                            })
                          }
                          className={cn(
                            "rounded-[7px] border px-2.5 py-1 text-[11.5px] font-semibold transition-colors",
                            isPublished
                              ? "border-border bg-card text-foreground hover:bg-muted"
                              : "border-primary/30 bg-muted text-primary hover:bg-accent/40",
                          )}
                        >
                          {isPublished ? "Archive" : "Publish"}
                        </button>
                      </div>
                    </td>

                    <td className="pl-2 pr-6 text-[12.5px] text-muted-foreground tabular-nums">
                      {formatRelativeTime(course.updatedAt || course.createdAt)}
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
        itemLabel="courses"
        onPageChange={setPage}
        onLimitChange={(next) => {
          setLimit(next);
          setPage(1);
        }}
      />

      <CreateCourseDialog
        open={createOpen}
        categories={categories}
        onOpenChange={setCreateOpen}
      />

      <CoursePreviewSheet
        courseId={previewCourseId}
        categories={categories}
        onOpenChange={(open) => {
          if (!open) setPreviewCourseId(null);
        }}
      />
    </>
  );
}
