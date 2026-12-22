"use client";

import { BookOpen, CalendarCheck } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminTableSkeleton,
} from "@/components/admin/AdminStateViews";
import { DashboardHeader } from "@/components/layouts/dashboard";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminApiError } from "@/hooks/admin.hooks";
import { useMyCourseAttendance } from "@/hooks/attendance.hooks";
import { useMyEnrollments } from "@/hooks/courses.hooks";
import { formatDateShort } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type { AttendanceStatus } from "@/types/attendance.types";

const STATUS_META: Record<
  AttendanceStatus,
  { label: string; pillClass: string; dotClass: string }
> = {
  PRESENT: {
    label: "Present",
    pillClass: "bg-success/12 text-success",
    dotClass: "bg-success",
  },
  LATE: {
    label: "Late",
    pillClass: "bg-warning/12 text-warning",
    dotClass: "bg-warning",
  },
  ABSENT: {
    label: "Absent",
    pillClass: "bg-destructive/10 text-destructive",
    dotClass: "bg-destructive",
  },
};

export function StudentAttendanceClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const enrollmentsQuery = useMyEnrollments(true);
  // Backend only allows attendance reads for ACTIVE or COMPLETED enrollments.
  const eligibleEnrollments = (enrollmentsQuery.data?.data ?? []).filter(
    (e) => e.status === "ACTIVE" || e.status === "COMPLETED",
  );

  const urlCourseId = searchParams.get("courseId");
  const selectedEnrollment =
    eligibleEnrollments.find((e) => e.courseId === urlCourseId) ??
    eligibleEnrollments[0] ??
    null;
  const selectedCourseId = selectedEnrollment?.courseId ?? "";

  const attendanceQuery = useMyCourseAttendance(selectedCourseId);
  const records = attendanceQuery.data?.data?.records ?? [];
  const summary = attendanceQuery.data?.data?.summary ?? {
    present: 0,
    late: 0,
    absent: 0,
    total: 0,
    attendanceRate: 0,
  };

  const handleCourseChange = (nextCourseId: string) => {
    const next = new URLSearchParams(searchParams.toString());
    next.set("courseId", nextCourseId);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  return (
    <>
      <DashboardHeader
        title="Attendance"
        badge={summary.total > 0 ? `${summary.attendanceRate}%` : undefined}
        actions={
          eligibleEnrollments.length > 0 ? (
            <Select
              value={selectedCourseId}
              onValueChange={(value) => {
                if (value !== null) handleCourseChange(value);
              }}
            >
              <SelectTrigger
                aria-label="Select enrolled course"
                className="h-9 min-w-[210px] max-w-[300px] rounded-[8px] border-border bg-background px-3 text-[12.5px] font-medium text-foreground"
              >
                <SelectValue>
                  {selectedEnrollment?.course?.title || "Select a course"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent align="end">
                {eligibleEnrollments.map((enrollment) => (
                  <SelectItem
                    key={enrollment.courseId}
                    value={enrollment.courseId}
                  >
                    {enrollment.course?.title || "Untitled Course"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : undefined
        }
      />

      <main className="flex flex-1 flex-col gap-6 bg-card px-4 py-6 sm:px-7">
        {enrollmentsQuery.isLoading ? (
          <AdminTableSkeleton rows={5} columns={4} />
        ) : enrollmentsQuery.isError ? (
          <AdminErrorState
            title="Could not load your enrolled courses"
            message={getAdminApiError(
              enrollmentsQuery.error,
              "Please check your connection and try again.",
            )}
            endpoint="GET /api/v1/enrollments/my"
            onRetry={() => enrollmentsQuery.refetch()}
          />
        ) : eligibleEnrollments.length === 0 ? (
          <AdminEmptyState
            icon={<BookOpen className="size-5" />}
            title="No active courses yet"
            description="Enroll in a course to track your live class attendance history."
            action={
              <Button
                size="sm"
                render={<Link href="/courses" />}
                nativeButton={false}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                Browse Catalog
              </Button>
            }
          />
        ) : attendanceQuery.isLoading ? (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <Skeleton key={idx} className="h-[104px] w-full rounded-[12px]" />
              ))}
            </div>
            <AdminTableSkeleton rows={5} columns={5} />
          </>
        ) : attendanceQuery.isError ? (
          <AdminErrorState
            title="Could not load attendance history"
            message={getAdminApiError(
              attendanceQuery.error,
              "Please check your connection and try again.",
            )}
            endpoint={`GET /api/v1/courses/${selectedCourseId}/attendance/me`}
            onRetry={() => attendanceQuery.refetch()}
          />
        ) : (
          <>
            {/* KPI Summary Strip */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="flex flex-col justify-between gap-2.5 rounded-[12px] border border-border bg-background p-4">
                <p className="text-[12px] font-medium text-muted-foreground">
                  Attendance Rate
                </p>
                <p className="font-mono text-[26px] leading-none font-bold text-foreground tabular-nums">
                  {summary.attendanceRate}%
                </p>
                <Progress
                  value={Math.max(0, Math.min(100, summary.attendanceRate))}
                  className="gap-0"
                />
                <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {summary.present + summary.late}/{summary.total} attended
                </p>
              </div>

              <div className="flex flex-col justify-between gap-2 rounded-[12px] border border-border bg-background p-4">
                <p className="text-[12px] font-medium text-muted-foreground">
                  Present
                </p>
                <p className="font-mono text-[26px] leading-none font-bold text-success tabular-nums">
                  {summary.present}
                </p>
                <p className="text-[11.5px] text-muted-foreground">
                  Sessions attended on time
                </p>
              </div>

              <div className="flex flex-col justify-between gap-2 rounded-[12px] border border-border bg-background p-4">
                <p className="text-[12px] font-medium text-muted-foreground">
                  Late
                </p>
                <p className="font-mono text-[26px] leading-none font-bold text-warning tabular-nums">
                  {summary.late}
                </p>
                <p className="text-[11.5px] text-muted-foreground">
                  Counted toward attendance rate
                </p>
              </div>

              <div className="flex flex-col justify-between gap-2 rounded-[12px] border border-border bg-background p-4">
                <p className="text-[12px] font-medium text-muted-foreground">
                  Absent
                </p>
                <p className="font-mono text-[26px] leading-none font-bold text-destructive tabular-nums">
                  {summary.absent}
                </p>
                <p className="text-[11.5px] text-muted-foreground">
                  Missed class sessions
                </p>
              </div>
            </div>

            {/* History Table */}
            {records.length === 0 ? (
              <AdminEmptyState
                icon={<CalendarCheck className="size-5" />}
                title="No attendance recorded yet"
                description="Your instructor has not logged any attendance sessions for this course yet."
              />
            ) : (
              <div className="overflow-x-auto rounded-[12px] border border-border bg-background">
                <table className="w-full min-w-[640px] border-collapse text-left">
                  <thead>
                    <tr className="h-[42px] border-b border-border text-[11px] font-semibold tracking-[0.04em] text-muted-foreground uppercase">
                      <th className="px-4 font-semibold">Date</th>
                      <th className="px-4 font-semibold">Session</th>
                      <th className="px-4 font-semibold">Lesson</th>
                      <th className="px-4 font-semibold">Status</th>
                      <th className="px-4 font-semibold">Marked</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {records.map((record) => {
                      const meta =
                        STATUS_META[record.status] ?? STATUS_META.ABSENT;
                      return (
                        <tr
                          key={record.id}
                          className="h-[56px] transition-colors hover:bg-muted/30"
                        >
                          <td className="px-4 font-mono text-[12px] text-foreground tabular-nums">
                            {formatDateShort(record.session.sessionDate)}
                          </td>
                          <td className="px-4 text-[13px] font-semibold text-foreground">
                            {record.session.title || "Class Session"}
                          </td>
                          <td className="px-4 text-[12.5px] text-muted-foreground">
                            {record.session.lesson?.title || "—"}
                          </td>
                          <td className="px-4">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-[3px] text-[11px] font-semibold",
                                meta.pillClass,
                              )}
                            >
                              <span
                                className={cn(
                                  "size-1.5 rounded-full",
                                  meta.dotClass,
                                )}
                              />
                              {meta.label}
                            </span>
                          </td>
                          <td className="px-4 font-mono text-[12px] text-muted-foreground tabular-nums">
                            {formatDateShort(record.markedAt)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </main>
    </>
  );
}
