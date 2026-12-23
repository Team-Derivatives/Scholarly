"use client";

import { BookOpen, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  AdminEmptyState,
  AdminErrorState,
} from "@/components/admin/AdminStateViews";
import { DashboardHeader } from "@/components/layouts/dashboard";
import { CourseCoverMedia } from "@/components/modules/courses/PublicCourseCard";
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
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminApiError } from "@/hooks/admin.hooks";
import {
  useCancelEnrollment,
  useEnrollFreeCourse,
  useMyEnrollments,
} from "@/hooks/courses.hooks";
import { formatDateShort } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type {
  EnrollmentStatus,
  StudentEnrollment,
} from "@/types/courses.types";

type StatusFilter = "ALL" | Exclude<EnrollmentStatus, "PENDING">;

const STATUS_TABS: Array<{ value: StatusFilter; label: string }> = [
  { value: "ALL", label: "All" },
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

function EnrollmentCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-[12px] border border-border bg-card">
      <Skeleton className="h-[168px] w-full rounded-none" />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <Skeleton className="h-5 w-4/5" />
        <Skeleton className="h-3.5 w-1/2" />
        <div className="mt-2 space-y-2">
          <Skeleton className="h-1.5 w-full rounded-full" />
          <Skeleton className="h-3.5 w-2/5" />
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-border px-5 py-3.5">
        <Skeleton className="h-9 flex-1 rounded-[8px]" />
        <Skeleton className="h-9 w-20 rounded-[8px]" />
      </div>
    </div>
  );
}

export function StudentCoursesClient() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [cancelTarget, setCancelTarget] = useState<StudentEnrollment | null>(
    null,
  );

  const enrollmentsQuery = useMyEnrollments(
    true,
    statusFilter === "ALL" ? undefined : statusFilter,
  );
  const cancelMutation = useCancelEnrollment();
  const reenrollMutation = useEnrollFreeCourse();

  const allEnrollments = enrollmentsQuery.data?.data ?? [];
  const trimmedSearch = searchQuery.trim().toLowerCase();
  const visibleEnrollments = trimmedSearch
    ? allEnrollments.filter((enrollment) => {
        const title = enrollment.course?.title?.toLowerCase() ?? "";
        const instructor =
          enrollment.course?.instructor?.name?.toLowerCase() ?? "";
        return title.includes(trimmedSearch) || instructor.includes(trimmedSearch);
      })
    : allEnrollments;

  const hasFilter = Boolean(trimmedSearch || statusFilter !== "ALL");

  const handleConfirmCancel = () => {
    if (!cancelTarget) return;
    cancelMutation.mutate(cancelTarget.id, {
      onSuccess: () => setCancelTarget(null),
    });
  };

  return (
    <>
      <DashboardHeader
        title="My Courses"
        badge={allEnrollments.length}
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
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search enrolled courses..."
                aria-label="Search enrolled courses"
                className="h-full w-full bg-transparent text-[12.5px] text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
            </div>

            <Button
              variant="outline"
              size="sm"
              render={<Link href="/courses" />}
              nativeButton={false}
              className="h-9 rounded-[8px] px-3.5 text-[12.5px] font-semibold"
            >
              Browse Catalog
            </Button>
          </div>
        }
      />

      {/* Status Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-2.5 sm:px-7">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(tab.value)}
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

        <p className="font-mono text-[12px] font-medium text-muted-foreground tabular-nums">
          {visibleEnrollments.length} course
          {visibleEnrollments.length === 1 ? "" : "s"}
        </p>
      </div>

      {/* Main Grid */}
      <main className="flex-1 bg-card px-4 py-6 sm:px-7">
        {enrollmentsQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <EnrollmentCardSkeleton key={idx} />
            ))}
          </div>
        ) : enrollmentsQuery.isError ? (
          <AdminErrorState
            title="Could not load your courses"
            message={getAdminApiError(
              enrollmentsQuery.error,
              "Please check your connection and try again.",
            )}
            endpoint="GET /api/v1/enrollments/my"
            onRetry={() => enrollmentsQuery.refetch()}
          />
        ) : visibleEnrollments.length === 0 ? (
          <AdminEmptyState
            icon={<BookOpen className="size-5" />}
            title={hasFilter ? "No matching enrollments" : "No courses yet"}
            description={
              hasFilter
                ? "Try clearing your search or switching to another status tab."
                : "Enroll in a free or paid course from the catalog to start learning."
            }
            action={
              hasFilter ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearchQuery("");
                    setStatusFilter("ALL");
                  }}
                >
                  Clear filters
                </Button>
              ) : (
                <Button
                  size="sm"
                  render={<Link href="/courses" />}
                  nativeButton={false}
                  className="bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  Browse Catalog
                </Button>
              )
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {visibleEnrollments.map((enrollment) => {
              const course = enrollment.course;
              const courseHref = course?.slug
                ? `/courses/${course.slug}`
                : "/courses";
              const title = course?.title || "Untitled Course";
              const instructorName =
                course?.instructor?.name || "Scholarly Instructor";
              const pct = Math.max(
                0,
                Math.min(
                  100,
                  enrollment.progress?.progressPercentage ??
                    enrollment.progressPercentage ??
                    0,
                ),
              );
              const completedLessons =
                enrollment.progress?.completedLessons ?? 0;
              const totalLessons = enrollment.progress?.totalLessons ?? 0;
              const isCancelled = enrollment.status === "CANCELLED";
              const isCompleted =
                !isCancelled &&
                (enrollment.status === "COMPLETED" ||
                  (totalLessons > 0 && completedLessons >= totalLessons));
              const displayStatus: EnrollmentStatus = isCompleted
                ? "COMPLETED"
                : enrollment.status;
              const statusMeta =
                STATUS_META[displayStatus] ?? STATUS_META.ACTIVE;
              // Automatically enables inline free re-enrollment once SCH-32 returns course.price.
              const isKnownFree =
                course?.price !== undefined &&
                course?.price !== null &&
                Number.isFinite(Number(course.price)) &&
                Number(course.price) === 0;

              return (
                <article
                  key={enrollment.id}
                  className="group flex h-full flex-col overflow-hidden rounded-[12px] border border-border bg-background transition-colors hover:border-primary/40"
                >
                  <div className="relative h-[168px] w-full shrink-0 overflow-hidden bg-[#09090b]">
                    <CourseCoverMedia
                      thumbnail={course?.thumbnail}
                      title={title}
                      seed={course?.slug || enrollment.courseId}
                      className="h-full w-full"
                    />
                    <span
                      className={cn(
                        "absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-card/90 px-2.5 py-[3px] text-[11px] font-semibold backdrop-blur-xs",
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
                  </div>

                  <div className="flex flex-1 flex-col gap-3 p-5">
                    <div className="space-y-1">
                      <Link
                        href={courseHref}
                        className="line-clamp-2 font-heading text-[16.5px] leading-[22px] font-semibold tracking-[-0.01em] text-foreground transition-colors hover:text-primary"
                      >
                        {title}
                      </Link>
                      <p className="truncate text-[12.5px] text-muted-foreground">
                        {instructorName}
                      </p>
                    </div>

                    <div className="mt-auto space-y-2 pt-2">
                      <Progress value={pct} className="gap-0" />
                      <div className="flex items-center justify-between gap-2 font-mono text-[11.5px] text-muted-foreground tabular-nums">
                        <span>
                          {totalLessons > 0
                            ? `${completedLessons}/${totalLessons} lessons`
                            : "No published lessons yet"}
                        </span>
                        <span className="font-semibold text-foreground">
                          {Math.round(pct)}%
                        </span>
                      </div>
                      {enrollment.enrolledAt ? (
                        <p className="text-[11.5px] text-muted-foreground">
                          Enrolled {formatDateShort(enrollment.enrolledAt)}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 border-t border-border bg-card px-5 py-3.5">
                    {isCancelled ? (
                      isKnownFree ? (
                        <Button
                          type="button"
                          size="sm"
                          disabled={reenrollMutation.isPending}
                          onClick={() =>
                            reenrollMutation.mutate(enrollment.courseId)
                          }
                          className="h-9 flex-1 rounded-[8px] bg-primary text-[12.5px] font-semibold text-primary-foreground hover:bg-primary/90"
                        >
                          {reenrollMutation.isPending &&
                          reenrollMutation.variables === enrollment.courseId
                            ? "Re-enrolling..."
                            : "Re-enroll Free"}
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          render={<Link href={courseHref} />}
                          nativeButton={false}
                          className="h-9 flex-1 rounded-[8px] text-[12.5px] font-semibold"
                        >
                          View Course →
                        </Button>
                      )
                    ) : (
                      <>
                        <Button
                          size="sm"
                          render={
                            <Link href={`/student/courses/${enrollment.courseId}`} />
                          }
                          nativeButton={false}
                          className="h-9 flex-1 rounded-[8px] bg-primary text-[12.5px] font-semibold text-primary-foreground hover:bg-primary/90"
                        >
                          {isCompleted
                            ? "Review Course →"
                            : "Continue Learning →"}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={cancelMutation.isPending}
                          onClick={() => setCancelTarget(enrollment)}
                          className="h-9 rounded-[8px] px-3 text-[12px] font-medium text-muted-foreground hover:text-destructive"
                        >
                          Cancel
                        </Button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <AlertDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel enrollment?</AlertDialogTitle>
            <AlertDialogDescription>
              You will lose active access to{" "}
              <span className="font-medium text-foreground">
                {cancelTarget?.course?.title || "this course"}
              </span>
              . You can re-enroll later from the course page.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep Enrolled</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmCancel}
              disabled={cancelMutation.isPending}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {cancelMutation.isPending ? "Cancelling..." : "Cancel Enrollment"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
