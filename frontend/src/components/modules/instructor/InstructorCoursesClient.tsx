"use client";

import { BookOpen, Plus, Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AdminPagination } from "@/components/admin/AdminPagination";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminSwitch,
  AdminTableSkeleton,
} from "@/components/admin/AdminStateViews";
import { DashboardHeader } from "@/components/layouts/dashboard";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getAdminApiError, useCategories } from "@/hooks/admin.hooks";
import {
  useInstructorCourses,
  useUpdateInstructorCourseStatus,
} from "@/hooks/instructor.hooks";
import { formatCurrency, getCourseMonogram } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type { CourseStatus } from "@/types/admin.types";
import type { InstructorCourse } from "@/types/instructor.types";
import { CreateInstructorCourseDialog } from "./CreateInstructorCourseDialog";

type StatusFilter = "ALL" | CourseStatus;

const STATUS_TABS: Array<{ value: StatusFilter; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "PUBLISHED", label: "Published" },
  { value: "DRAFT", label: "Draft" },
  { value: "ARCHIVED", label: "Archived" },
];

function getStatusPillClass(status: CourseStatus): string {
  if (status === "PUBLISHED") {
    return "bg-success/12 text-success";
  }
  if (status === "DRAFT") {
    return "bg-warning/12 text-warning";
  }
  return "bg-muted text-muted-foreground";
}

function getStatusDotClass(status: CourseStatus): string {
  if (status === "PUBLISHED") return "bg-success";
  if (status === "DRAFT") return "bg-warning";
  return "bg-muted-foreground";
}

function CourseThumbnailCell({ course }: { course: InstructorCourse }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(course.thumbnail && failedSrc !== course.thumbnail);

  return (
    <div className="flex h-[34px] w-[52px] shrink-0 items-center justify-center overflow-hidden rounded-[6px] border border-border bg-[#09090b] font-mono text-[10px] font-bold text-[#99f6e4]">
      {showImage ? (
        <Image
          src={course.thumbnail as string}
          alt={course.title}
          width={52}
          height={34}
          unoptimized
          onError={() => setFailedSrc(course.thumbnail ?? null)}
          className="h-full w-full object-cover"
        />
      ) : (
        getCourseMonogram(course.title, course.slug)
      )}
    </div>
  );
}

export function InstructorCoursesClient() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [createOpen, setCreateOpen] = useState(false);

  const categoriesQuery = useCategories();
  const categories = useMemo(
    () => categoriesQuery.data?.data ?? [],
    [categoriesQuery.data],
  );

  const trimmedSearch = searchQuery.trim();
  const coursesQuery = useInstructorCourses({
    status: statusFilter === "ALL" ? undefined : statusFilter,
    categoryId: categoryFilter === "ALL" ? undefined : categoryFilter,
    search: trimmedSearch || undefined,
    page,
    limit,
  });

  const statusMutation = useUpdateInstructorCourseStatus();

  const filteredCourses = useMemo(
    () => coursesQuery.data?.data ?? [],
    [coursesQuery.data],
  );

  const meta = coursesQuery.data?.meta;
  const totalCount = meta?.total ?? filteredCourses.length;
  const totalPages = meta?.totalPages ?? Math.max(1, Math.ceil(totalCount / limit));

  const summary = useMemo(() => {
    const totalStudents = filteredCourses.reduce(
      (sum, c) => sum + (c.enrolledCount ?? c._count?.enrollments ?? 0),
      0,
    );
    const hasStudents = filteredCourses.some(
      (c) =>
        typeof c.enrolledCount === "number" ||
        typeof c._count?.enrollments === "number",
    );
    const totalGross = filteredCourses.reduce(
      (sum, c) => sum + (typeof c.grossRevenue === "number" ? c.grossRevenue : 0),
      0,
    );
    const hasGross = filteredCourses.some((c) => typeof c.grossRevenue === "number");

    if (hasStudents && hasGross) {
      return `${totalStudents.toLocaleString()} students · ${formatCurrency(totalGross)} gross`;
    }
    if (hasStudents) {
      return `${totalStudents.toLocaleString()} students`;
    }
    return `${totalCount} course${totalCount === 1 ? "" : "s"}`;
  }, [filteredCourses, totalCount]);

  const selectedCategoryLabel =
    categoryFilter === "ALL"
      ? "Category: All"
      : `Category: ${categories.find((c) => c.id === categoryFilter)?.name ?? "Selected"}`;

  const hasLocalFilter = Boolean(searchQuery.trim() || categoryFilter !== "ALL");

  return (
    <>
      <DashboardHeader
        title="My Courses"
        badge={totalCount}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex h-9 w-[220px] items-center rounded-[8px] border border-border bg-background px-3 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20 sm:w-[260px]">
              <Search
                aria-hidden="true"
                className="mr-2 size-3.5 shrink-0 text-muted-foreground"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search your courses..."
                aria-label="Search your courses"
                className="h-full w-full bg-transparent text-[12.5px] text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
            </div>

            <Button
              type="button"
              size="sm"
              onClick={() => setCreateOpen(true)}
              className="h-9 rounded-[8px] bg-primary px-3.5 text-[12.5px] font-semibold text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="size-3.5" />
              <span>Create Course</span>
            </Button>
          </div>
        }
      />

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-2.5 sm:px-7">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setStatusFilter(tab.value);
                  setPage(1);
                }}
                className={cn(
                  "cursor-pointer rounded-[8px] border px-3 py-1.5 text-[12px] transition-colors",
                  active
                    ? "border-primary bg-muted font-semibold text-primary"
                    : "border-border bg-card font-medium text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
              </button>
            );
          })}

          <Select
            value={categoryFilter}
            onValueChange={(value) => {
              if (value !== null) {
                setCategoryFilter(value);
                setPage(1);
              }
            }}
          >
            <SelectTrigger
              aria-label="Filter by category"
              className="h-[32px] rounded-[8px] border-border bg-card px-2.5 text-[12px] font-medium text-foreground"
            >
              <SelectValue>{selectedCategoryLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent align="start">
              <SelectItem value="ALL">All categories</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <p className="font-mono text-[12px] font-medium text-muted-foreground tabular-nums">
          {summary}
        </p>
      </div>

      {/* Main Table */}
      <main className="flex flex-1 flex-col bg-card">
        {coursesQuery.isLoading ? (
          <AdminTableSkeleton rows={6} columns={7} />
        ) : coursesQuery.isError ? (
          <div className="p-6">
            <AdminErrorState
              title="Could not load your courses"
              message={getAdminApiError(
                coursesQuery.error,
                "Please check your connection and try again.",
              )}
              endpoint="GET /api/v1/courses/instructor/my"
              onRetry={() => coursesQuery.refetch()}
            />
          </div>
        ) : filteredCourses.length === 0 ? (
          <AdminEmptyState
            icon={<BookOpen className="size-5" />}
            title={
              hasLocalFilter || statusFilter !== "ALL"
                ? "No matching courses"
                : "No courses yet"
            }
            description={
              hasLocalFilter || statusFilter !== "ALL"
                ? "Try clearing your search or switching status/category filters."
                : "Create your first course to author modules, lessons, and publish cohorts."
            }
            action={
              hasLocalFilter || statusFilter !== "ALL" ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearchQuery("");
                    setCategoryFilter("ALL");
                    setStatusFilter("ALL");
                    setPage(1);
                  }}
                >
                  Clear filters
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setCreateOpen(true)}
                  className="bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  <Plus className="size-3.5" />
                  <span>Create Course</span>
                </Button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto px-4 sm:px-7">
            <table className="w-full min-w-[920px] border-collapse text-left">
              <thead>
                <tr className="h-[42px] border-b border-border text-[11px] font-semibold tracking-[0.04em] text-muted-foreground uppercase">
                  <th className="w-[34%] pr-3 font-semibold">Course</th>
                  <th className="w-[13%] pr-3 font-semibold">Category</th>
                  <th className="w-[10%] pr-3 font-semibold">Price</th>
                  <th className="w-[14%] pr-3 font-semibold">Structure</th>
                  <th className="w-[8%] pr-3 font-semibold">Students</th>
                  <th className="w-[13%] pr-3 font-semibold">Status</th>
                  <th className="w-[12%] text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredCourses.map((course) => {
                  const priceNum = Number(course.price ?? 0);
                  const isFree = Number.isFinite(priceNum) && priceNum === 0;
                  const modCount = course._count?.modules;
                  const lessonCount = course.lessonsCount;
                  const enrolled =
                    course.enrolledCount ?? course._count?.enrollments;
                  const isPublished = course.status === "PUBLISHED";
                  const isArchived = course.status === "ARCHIVED";

                  const structureParts: string[] = [];
                  if (typeof modCount === "number") {
                    structureParts.push(`${modCount} mod`);
                  }
                  if (typeof lessonCount === "number") {
                    structureParts.push(`${lessonCount} lessons`);
                  }

                  return (
                    <tr
                      key={course.id}
                      className="h-[68px] transition-colors hover:bg-muted/30"
                    >
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-3">
                          <CourseThumbnailCell course={course} />
                          <div className="min-w-0">
                            <Link
                              href={`/instructor/courses/${course.id}`}
                              className="block truncate font-heading text-[13.5px] font-semibold text-foreground transition-colors hover:text-primary"
                            >
                              {course.title}
                            </Link>
                            <p className="truncate font-mono text-[11px] text-muted-foreground">
                              {course.slug}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 pr-3">
                        <span className="inline-block max-w-[120px] truncate rounded-[6px] border border-border bg-muted/60 px-2 py-0.5 text-[11.5px] font-medium text-foreground">
                          {course.category?.name || "Uncategorized"}
                        </span>
                      </td>

                      <td className="py-3 pr-3">
                        <span
                          className={cn(
                            "font-mono text-[12.5px] font-semibold tabular-nums",
                            isFree ? "text-success" : "text-foreground",
                          )}
                        >
                          {isFree ? "Free" : formatCurrency(course.price)}
                        </span>
                      </td>

                      <td className="py-3 pr-3 font-mono text-[12px] text-muted-foreground tabular-nums">
                        {structureParts.length > 0
                          ? structureParts.join(" · ")
                          : "—"}
                      </td>

                      <td className="py-3 pr-3 font-mono text-[12.5px] font-semibold text-foreground tabular-nums">
                        {typeof enrolled === "number" ? (
                          <Link
                            href={`/instructor/students?courseId=${course.id}`}
                            className="transition-colors hover:text-primary hover:underline"
                          >
                            {enrolled.toLocaleString()}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>

                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2.5">
                          {!isArchived ? (
                            <AdminSwitch
                              checked={isPublished}
                              disabled={statusMutation.isPending}
                              ariaLabel={`Toggle publish status for ${course.title}`}
                              onCheckedChange={(nextChecked) => {
                                statusMutation.mutate({
                                  courseId: course.id,
                                  status: nextChecked ? "PUBLISHED" : "DRAFT",
                                });
                              }}
                            />
                          ) : null}

                          <span
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-[3px] text-[11px] font-semibold",
                              getStatusPillClass(course.status),
                            )}
                          >
                            <span
                              className={cn(
                                "size-1.5 rounded-full",
                                getStatusDotClass(course.status),
                              )}
                            />
                            {course.status[0] +
                              course.status.slice(1).toLowerCase()}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 text-right">
                        {isArchived ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={statusMutation.isPending}
                            onClick={() =>
                              statusMutation.mutate({
                                courseId: course.id,
                                status: "PUBLISHED",
                              })
                            }
                            className="h-8 rounded-[7px] px-3 text-[12px] font-semibold"
                          >
                            Restore
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            render={
                              <Link
                                href={`/instructor/courses/${course.id}`}
                              />
                            }
                            nativeButton={false}
                            className="h-8 rounded-[7px] px-3 text-[12px] font-semibold"
                          >
                            Open Studio →
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border py-3 text-[11.5px] text-muted-foreground">
              <span>Inline toggle updates course visibility immediately</span>
              <span>Draft courses remain private until published</span>
            </div>
          </div>
        )}

        {!coursesQuery.isLoading && !coursesQuery.isError && totalCount > 0 ? (
          <AdminPagination
            page={page}
            limit={limit}
            total={totalCount}
            totalPages={totalPages}
            itemLabel="courses"
            onPageChange={setPage}
            onLimitChange={(nextLimit) => {
              setLimit(nextLimit);
              setPage(1);
            }}
          />
        ) : null}
      </main>

      <CreateInstructorCourseDialog
        open={createOpen}
        categories={categories}
        onOpenChange={setCreateOpen}
      />
    </>
  );
}
