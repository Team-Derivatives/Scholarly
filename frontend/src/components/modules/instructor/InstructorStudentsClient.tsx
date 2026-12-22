"use client";

import { BookOpen, Search, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { AdminPagination } from "@/components/admin/AdminPagination";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminTableSkeleton,
} from "@/components/admin/AdminStateViews";
import { DashboardHeader } from "@/components/layouts/dashboard";
import { InstructorAvatar } from "@/components/modules/courses/PublicCourseCard";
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
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getAdminApiError } from "@/hooks/admin.hooks";
import {
  useCourseEnrollments,
  useInstructorCourses,
  useUpdateEnrollmentStatus,
} from "@/hooks/instructor.hooks";
import { formatDateShort, useDebouncedValue } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type { EnrollmentStatus } from "@/types/courses.types";
import type {
  CourseEnrollmentRecord,
  MutableEnrollmentStatus,
} from "@/types/instructor.types";

type StatusFilter = "ALL" | Exclude<EnrollmentStatus, "PENDING">;

const STATUS_TABS: Array<{ value: StatusFilter; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "ACTIVE", label: "Active" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

const STATUS_OPTIONS: Array<{ value: MutableEnrollmentStatus; label: string }> = [
  { value: "ACTIVE", label: "Active" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

const STATUS_META: Record<
  EnrollmentStatus,
  { label: string; pillClass: string; dotClass: string }
> = {
  ACTIVE: {
    label: "Active",
    pillClass: "bg-success/12 text-success",
    dotClass: "bg-success",
  },
  COMPLETED: {
    label: "Completed",
    pillClass: "bg-primary/12 text-primary",
    dotClass: "bg-primary",
  },
  PENDING: {
    label: "Pending",
    pillClass: "bg-warning/12 text-warning",
    dotClass: "bg-warning",
  },
  CANCELLED: {
    label: "Cancelled",
    pillClass: "bg-muted text-muted-foreground",
    dotClass: "bg-muted-foreground",
  },
};

export function InstructorStudentsClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [cancelTarget, setCancelTarget] =
    useState<CourseEnrollmentRecord | null>(null);

  const debouncedSearch = useDebouncedValue(searchInput, 300);

  const coursesQuery = useInstructorCourses({ limit: 50 });
  const courses = coursesQuery.data?.data ?? [];

  const urlCourseId = searchParams.get("courseId");
  const selectedCourse =
    courses.find((c) => c.id === urlCourseId) ?? courses[0] ?? null;
  const selectedCourseId = selectedCourse?.id ?? "";

  const enrollmentsQuery = useCourseEnrollments(selectedCourseId, {
    status: statusFilter === "ALL" ? undefined : statusFilter,
    search: debouncedSearch.trim() || undefined,
    page,
    limit,
  });

  const updateStatusMutation = useUpdateEnrollmentStatus(selectedCourseId);

  const enrollments = enrollmentsQuery.data?.data ?? [];
  const meta = enrollmentsQuery.data?.meta;
  const totalCount = meta?.total ?? enrollments.length;
  const totalPages =
    meta?.totalPages ?? Math.max(1, Math.ceil(totalCount / limit));
  const hasFilter = Boolean(debouncedSearch.trim() || statusFilter !== "ALL");

  const handleCourseChange = (nextCourseId: string) => {
    const next = new URLSearchParams(searchParams.toString());
    next.set("courseId", nextCourseId);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    setPage(1);
  };

  const handleStatusChange = (
    enrollment: CourseEnrollmentRecord,
    nextStatus: MutableEnrollmentStatus,
  ) => {
    if (nextStatus === enrollment.status) return;
    if (nextStatus === "CANCELLED") {
      setCancelTarget(enrollment);
      return;
    }
    updateStatusMutation.mutate({
      enrollmentId: enrollment.id,
      status: nextStatus,
    });
  };

  const handleConfirmCancel = () => {
    if (!cancelTarget) return;
    updateStatusMutation.mutate(
      { enrollmentId: cancelTarget.id, status: "CANCELLED" },
      { onSuccess: () => setCancelTarget(null) },
    );
  };

  return (
    <>
      <DashboardHeader
        title="Enrolled Students"
        badge={selectedCourseId ? totalCount : 0}
        actions={
          <div className="relative flex h-9 w-[240px] items-center rounded-[8px] border border-border bg-background px-3 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20 sm:w-[280px]">
            <Search
              aria-hidden="true"
              className="mr-2 size-3.5 shrink-0 text-muted-foreground"
            />
            <input
              type="search"
              value={searchInput}
              disabled={!selectedCourseId}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Search by student name or email..."
              aria-label="Search enrolled students"
              className="h-full w-full bg-transparent text-[12.5px] text-foreground placeholder:text-muted-foreground focus:outline-none disabled:opacity-50"
            />
          </div>
        }
      />

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-2.5 sm:px-7">
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={selectedCourseId}
            disabled={courses.length === 0}
            onValueChange={(value) => {
              if (value !== null) handleCourseChange(value);
            }}
          >
            <SelectTrigger
              aria-label="Select course"
              className="h-[32px] min-w-[210px] max-w-[320px] rounded-[8px] border-border bg-card px-2.5 text-[12px] font-medium text-foreground"
            >
              <SelectValue>
                {selectedCourse ? selectedCourse.title : "Select a course"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent align="start">
              {courses.map((course) => (
                <SelectItem key={course.id} value={course.id}>
                  {course.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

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
          </div>
        </div>

        <p className="font-mono text-[12px] font-medium text-muted-foreground tabular-nums">
          {selectedCourseId
            ? `${totalCount} student${totalCount === 1 ? "" : "s"}`
            : "0 students"}
        </p>
      </div>

      {/* Main Content */}
      <main className="flex flex-1 flex-col bg-card">
        {coursesQuery.isLoading ? (
          <AdminTableSkeleton rows={6} columns={4} />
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
        ) : courses.length === 0 ? (
          <AdminEmptyState
            icon={<BookOpen className="size-5" />}
            title="No courses yet"
            description="Create and publish a course before managing enrolled students."
            action={
              <Button
                size="sm"
                render={<Link href="/instructor/courses" />}
                nativeButton={false}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                Go to My Courses
              </Button>
            }
          />
        ) : enrollmentsQuery.isLoading ? (
          <AdminTableSkeleton rows={6} columns={4} />
        ) : enrollmentsQuery.isError ? (
          <div className="p-6">
            <AdminErrorState
              title="Could not load enrolled students"
              message={getAdminApiError(
                enrollmentsQuery.error,
                "Please check your connection and try again.",
              )}
              endpoint={`GET /api/v1/courses/${selectedCourseId}/enrollments`}
              onRetry={() => enrollmentsQuery.refetch()}
            />
          </div>
        ) : enrollments.length === 0 ? (
          <AdminEmptyState
            icon={<Users className="size-5" />}
            title={hasFilter ? "No matching students" : "No enrolled students yet"}
            description={
              hasFilter
                ? "Try clearing your search or switching to another status tab."
                : "Students who enroll in this course will appear here with live progress."
            }
            action={
              hasFilter ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearchInput("");
                    setStatusFilter("ALL");
                    setPage(1);
                  }}
                >
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto px-4 sm:px-7">
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead>
                <tr className="h-[42px] border-b border-border text-[11px] font-semibold tracking-[0.04em] text-muted-foreground uppercase">
                  <th className="w-[34%] pr-3 font-semibold">Student</th>
                  <th className="w-[24%] pr-3 font-semibold">Progress</th>
                  <th className="w-[18%] pr-3 font-semibold">Enrolled</th>
                  <th className="w-[24%] font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {enrollments.map((enrollment) => {
                  const pct = Math.max(
                    0,
                    Math.min(100, enrollment.progress?.progressPercentage ?? 0),
                  );
                  const completedLessons =
                    enrollment.progress?.completedLessons ?? 0;
                  const totalLessons = enrollment.progress?.totalLessons ?? 0;
                  const statusMeta =
                    STATUS_META[enrollment.status] ?? STATUS_META.ACTIVE;
                  const isUpdatingThisRow =
                    updateStatusMutation.isPending &&
                    updateStatusMutation.variables?.enrollmentId ===
                      enrollment.id;

                  return (
                    <tr
                      key={enrollment.id}
                      className="h-[68px] transition-colors hover:bg-muted/30"
                    >
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-3">
                          <InstructorAvatar
                            name={enrollment.student.name}
                            image={enrollment.student.image}
                            size="md"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-heading text-[13.5px] font-semibold text-foreground">
                              {enrollment.student.name}
                            </p>
                            <p className="truncate text-[12px] text-muted-foreground">
                              {enrollment.student.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 pr-3">
                        <div className="max-w-[200px] space-y-1.5">
                          <Progress value={pct} className="gap-0" />
                          <p className="font-mono text-[11.5px] text-muted-foreground tabular-nums">
                            {completedLessons}/{totalLessons} · {Math.round(pct)}%
                          </p>
                        </div>
                      </td>

                      <td className="py-3 pr-3">
                        <p className="text-[12.5px] font-medium text-foreground">
                          {formatDateShort(enrollment.enrolledAt)}
                        </p>
                        {enrollment.completedAt ? (
                          <p className="text-[11px] text-muted-foreground">
                            Completed {formatDateShort(enrollment.completedAt)}
                          </p>
                        ) : null}
                      </td>

                      <td className="py-3">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-[3px] text-[11px] font-semibold",
                              statusMeta.pillClass,
                            )}
                          >
                            <span
                              className={cn(
                                "size-1.5 rounded-full",
                                statusMeta.dotClass,
                              )}
                            />
                            {statusMeta.label}
                          </span>

                          <Select
                            value={
                              enrollment.status === "PENDING"
                                ? ""
                                : enrollment.status
                            }
                            disabled={isUpdatingThisRow}
                            onValueChange={(value) => {
                              if (
                                value === "ACTIVE" ||
                                value === "COMPLETED" ||
                                value === "CANCELLED"
                              ) {
                                handleStatusChange(enrollment, value);
                              }
                            }}
                          >
                            <SelectTrigger
                              aria-label={`Change enrollment status for ${enrollment.student.name}`}
                              className="h-8 w-[124px] rounded-[7px] border-border bg-background px-2.5 text-[12px] font-medium"
                            >
                              <SelectValue>
                                {statusMeta.label}
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent align="end">
                              {STATUS_OPTIONS.map((opt) => (
                                <SelectItem key={opt.value} value={opt.value}>
                                  {opt.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {selectedCourseId &&
        !enrollmentsQuery.isLoading &&
        !enrollmentsQuery.isError &&
        totalCount > 0 ? (
          <AdminPagination
            page={page}
            limit={limit}
            total={totalCount}
            totalPages={totalPages}
            itemLabel="students"
            onPageChange={setPage}
            onLimitChange={(nextLimit) => {
              setLimit(nextLimit);
              setPage(1);
            }}
          />
        ) : null}
      </main>

      <AlertDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel student enrollment?</AlertDialogTitle>
            <AlertDialogDescription>
              This will revoke{" "}
              <span className="font-medium text-foreground">
                {cancelTarget?.student.name || "this student"}
              </span>
              &apos;s active access to{" "}
              <span className="font-medium text-foreground">
                {selectedCourse?.title || "this course"}
              </span>
              . You can restore them to Active at any time.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep Active</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmCancel}
              disabled={updateStatusMutation.isPending}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {updateStatusMutation.isPending
                ? "Cancelling..."
                : "Cancel Enrollment"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
