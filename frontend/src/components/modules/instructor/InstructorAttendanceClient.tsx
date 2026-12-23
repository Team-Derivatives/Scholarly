"use client";

import { BookOpen, CalendarCheck, Plus, Trash2, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { AdminPagination } from "@/components/admin/AdminPagination";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminTableSkeleton,
} from "@/components/admin/AdminStateViews";
import { DatePicker } from "@/components/common";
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
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminApiError } from "@/hooks/admin.hooks";
import {
  useAttendanceSession,
  useCourseAttendanceSessions,
  useDeleteAttendanceSession,
  useUpdateAttendanceRecord,
} from "@/hooks/attendance.hooks";
import { useInstructorCourses } from "@/hooks/instructor.hooks";
import { formatDateShort } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type {
  AttendanceSessionListItem,
  AttendanceStatus,
} from "@/types/attendance.types";
import { CreateAttendanceSessionDialog } from "./CreateAttendanceSessionDialog";

type AttendanceTab = "sessions" | "summary";

const MARK_OPTIONS: Array<{
  value: AttendanceStatus;
  label: string;
  activeClass: string;
}> = [
  {
    value: "PRESENT",
    label: "Present",
    activeClass: "border-success bg-success/12 text-success font-semibold",
  },
  {
    value: "LATE",
    label: "Late",
    activeClass: "border-warning bg-warning/12 text-warning font-semibold",
  },
  {
    value: "ABSENT",
    label: "Absent",
    activeClass:
      "border-destructive/60 bg-destructive/10 text-destructive font-semibold",
  },
];

function getRate(present: number, late: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round(((present + late) / total) * 1000) / 10;
}

export function InstructorAttendanceClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab] = useState<AttendanceTab>("sessions");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    null,
  );
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] =
    useState<AttendanceSessionListItem | null>(null);

  const coursesQuery = useInstructorCourses({ limit: 50 });
  const courses = coursesQuery.data?.data ?? [];

  const urlCourseId = searchParams.get("courseId");
  const selectedCourse =
    courses.find((c) => c.id === urlCourseId) ?? courses[0] ?? null;
  const selectedCourseId = selectedCourse?.id ?? "";

  const sessionsQuery = useCourseAttendanceSessions(selectedCourseId, {
    from: fromDate ? `${fromDate}T00:00:00.000Z` : undefined,
    to: toDate ? `${toDate}T23:59:59.999Z` : undefined,
    page,
    limit,
  });

  const sessions = sessionsQuery.data?.data?.sessions ?? [];
  const studentSummary = sessionsQuery.data?.data?.studentSummary ?? [];
  const meta = sessionsQuery.data?.meta;
  const totalSessions = meta?.total ?? sessions.length;
  const totalPages =
    meta?.totalPages ?? Math.max(1, Math.ceil(totalSessions / limit));

  const activeSessionSummary =
    sessions.find((s) => s.id === selectedSessionId) ?? sessions[0] ?? null;
  const activeSessionId = activeSessionSummary?.id ?? null;

  const sessionDetailQuery = useAttendanceSession(
    activeTab === "sessions" ? activeSessionId : null,
  );
  const updateRecordMutation = useUpdateAttendanceRecord(
    selectedCourseId,
    activeSessionId,
  );
  const deleteSessionMutation = useDeleteAttendanceSession(selectedCourseId);

  const detail = sessionDetailQuery.data?.data ?? null;
  const records = detail?.records ?? [];
  const presentCount = records.filter((r) => r.status === "PRESENT").length;
  const lateCount = records.filter((r) => r.status === "LATE").length;
  const absentCount = records.filter((r) => r.status === "ABSENT").length;

  const hasDateFilter = Boolean(fromDate || toDate);

  const handleCourseChange = (nextCourseId: string) => {
    const next = new URLSearchParams(searchParams.toString());
    next.set("courseId", nextCourseId);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    setPage(1);
    setSelectedSessionId(null);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteSessionMutation.mutate(deleteTarget.id, {
      onSuccess: () => {
        if (selectedSessionId === deleteTarget.id) {
          setSelectedSessionId(null);
        }
        setDeleteTarget(null);
      },
    });
  };

  return (
    <>
      <DashboardHeader
        title="Attendance"
        badge={selectedCourseId ? totalSessions : 0}
        actions={
          <Button
            type="button"
            size="sm"
            disabled={!selectedCourseId}
            onClick={() => setCreateOpen(true)}
            className="h-9 rounded-[8px] bg-primary px-3.5 text-[12.5px] font-semibold text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="size-3.5" />
            <span>New Session</span>
          </Button>
        }
      />

      {/* Filter & Tab Toolbar */}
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
              className="h-[34px] min-w-[210px] max-w-[300px] rounded-[8px] border-border bg-card px-2.5 text-[12px] font-medium text-foreground"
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

          <DatePicker
            value={fromDate}
            onChange={(next) => {
              setFromDate(next);
              setPage(1);
              setSelectedSessionId(null);
            }}
            placeholder="From date"
            ariaLabel="Filter sessions from date"
            clearable
            align="start"
            className="h-[34px] w-[148px]"
          />

          <DatePicker
            value={toDate}
            onChange={(next) => {
              setToDate(next);
              setPage(1);
              setSelectedSessionId(null);
            }}
            placeholder="To date"
            ariaLabel="Filter sessions to date"
            clearable
            align="start"
            className="h-[34px] w-[148px]"
          />

          {hasDateFilter ? (
            <button
              type="button"
              onClick={() => {
                setFromDate("");
                setToDate("");
                setPage(1);
                setSelectedSessionId(null);
              }}
              className="cursor-pointer px-1.5 text-[12px] font-medium text-primary hover:underline"
            >
              Clear dates
            </button>
          ) : null}
        </div>

        <div
          role="tablist"
          aria-label="Attendance views"
          className="flex items-center gap-0.5 rounded-[8px] border border-border bg-background p-0.5"
        >
          {(
            [
              { id: "sessions", label: "Sessions" },
              { id: "summary", label: "Student Summary" },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "cursor-pointer rounded-[6px] px-3 py-1 text-[12px] transition-colors",
                  active
                    ? "bg-card font-semibold text-foreground shadow-xs"
                    : "font-medium text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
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
            description="Create a course before taking attendance."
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
        ) : sessionsQuery.isLoading ? (
          <AdminTableSkeleton rows={6} columns={4} />
        ) : sessionsQuery.isError ? (
          <div className="p-6">
            <AdminErrorState
              title="Could not load attendance"
              message={getAdminApiError(
                sessionsQuery.error,
                "Please check your connection and try again.",
              )}
              endpoint={`GET /api/v1/courses/${selectedCourseId}/attendance-sessions`}
              onRetry={() => sessionsQuery.refetch()}
            />
          </div>
        ) : activeTab === "sessions" ? (
          sessions.length === 0 ? (
            <AdminEmptyState
              icon={<CalendarCheck className="size-5" />}
              title={
                hasDateFilter
                  ? "No sessions in this date range"
                  : "No attendance sessions yet"
              }
              description={
                hasDateFilter
                  ? "Try clearing the date filters or creating a new session."
                  : "Start tracking live class attendance by creating your first session."
              }
              action={
                hasDateFilter ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setFromDate("");
                      setToDate("");
                      setPage(1);
                    }}
                  >
                    Clear dates
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setCreateOpen(true)}
                    className="bg-primary text-primary-foreground hover:bg-primary/90"
                  >
                    <Plus className="size-3.5" />
                    <span>Create First Session</span>
                  </Button>
                )
              }
            />
          ) : (
            <div className="grid flex-1 grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)]">
              {/* Left Pane: Sessions List */}
              <aside className="flex flex-col border-b border-border bg-background lg:border-r lg:border-b-0">
                <div className="flex-1 space-y-2 overflow-y-auto p-3">
                  {sessions.map((session) => {
                    const isActive = activeSessionId === session.id;
                    const rate = getRate(
                      session.counts.present,
                      session.counts.late,
                      session.counts.total,
                    );

                    return (
                      <button
                        key={session.id}
                        type="button"
                        onClick={() => setSelectedSessionId(session.id)}
                        className={cn(
                          "relative flex w-full cursor-pointer flex-col gap-1.5 overflow-hidden rounded-[9px] border p-3.5 text-left transition-colors",
                          isActive
                            ? "border-primary/50 bg-card shadow-xs"
                            : "border-border bg-card/70 hover:bg-card",
                        )}
                      >
                        {isActive ? (
                          <span
                            aria-hidden="true"
                            className="absolute inset-y-0 left-0 w-[3px] bg-primary"
                          />
                        ) : null}

                        <div className="flex items-start justify-between gap-2">
                          <p
                            className={cn(
                              "truncate font-heading text-[13.5px] font-semibold",
                              isActive ? "text-primary" : "text-foreground",
                            )}
                          >
                            {session.title || "Class Session"}
                          </p>
                          <span className="shrink-0 font-mono text-[11px] font-semibold text-foreground tabular-nums">
                            {rate}%
                          </span>
                        </div>

                        <p className="font-mono text-[11px] text-muted-foreground">
                          {formatDateShort(session.sessionDate)}
                          {session.lesson?.title
                            ? ` · ${session.lesson.title}`
                            : ""}
                        </p>

                        <div className="flex items-center gap-2 pt-0.5 font-mono text-[10.5px] tabular-nums">
                          <span className="rounded bg-success/12 px-1.5 py-0.5 font-semibold text-success">
                            P {session.counts.present}
                          </span>
                          <span className="rounded bg-warning/12 px-1.5 py-0.5 font-semibold text-warning">
                            L {session.counts.late}
                          </span>
                          <span className="rounded bg-destructive/10 px-1.5 py-0.5 font-semibold text-destructive">
                            A {session.counts.absent}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {totalSessions > limit ? (
                  <AdminPagination
                    page={page}
                    limit={limit}
                    total={totalSessions}
                    totalPages={totalPages}
                    itemLabel="sessions"
                    onPageChange={(next) => {
                      setPage(next);
                      setSelectedSessionId(null);
                    }}
                    onLimitChange={(nextLimit) => {
                      setLimit(nextLimit);
                      setPage(1);
                      setSelectedSessionId(null);
                    }}
                  />
                ) : null}
              </aside>

              {/* Right Pane: Roll Call Sheet */}
              <section className="flex min-w-0 flex-1 flex-col bg-card">
                {sessionDetailQuery.isLoading ? (
                  <div className="space-y-3 p-6">
                    <Skeleton className="h-8 w-64" />
                    <Skeleton className="h-5 w-48" />
                    <Skeleton className="mt-4 h-14 w-full" />
                    <Skeleton className="h-14 w-full" />
                    <Skeleton className="h-14 w-full" />
                  </div>
                ) : sessionDetailQuery.isError || !detail ? (
                  <div className="p-6">
                    <AdminErrorState
                      title="Could not load session roll call"
                      message={getAdminApiError(
                        sessionDetailQuery.error,
                        "Select another session or retry.",
                      )}
                      onRetry={() => sessionDetailQuery.refetch()}
                    />
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border px-5 py-4 sm:px-7">
                      <div className="min-w-0 space-y-1">
                        <h2 className="truncate font-heading text-[18px] font-bold tracking-[-0.01em] text-foreground">
                          {detail.title || "Class Session"}
                        </h2>
                        <p className="font-mono text-[12px] text-muted-foreground">
                          {formatDateShort(detail.sessionDate)}
                          {detail.lesson?.title
                            ? ` · Lesson: ${detail.lesson.title}`
                            : ""}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-success/12 px-2.5 py-1 font-mono text-[11px] font-semibold text-success tabular-nums">
                          {presentCount} Present
                        </span>
                        <span className="rounded-full bg-warning/12 px-2.5 py-1 font-mono text-[11px] font-semibold text-warning tabular-nums">
                          {lateCount} Late
                        </span>
                        <span className="rounded-full bg-destructive/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-destructive tabular-nums">
                          {absentCount} Absent
                        </span>

                        <Button
                          type="button"
                          variant="outline"
                          size="icon-sm"
                          aria-label="Delete session"
                          onClick={() =>
                            activeSessionSummary &&
                            setDeleteTarget(activeSessionSummary)
                          }
                          className="ml-1 rounded-[8px] text-muted-foreground hover:border-destructive/40 hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>

                    {records.length === 0 ? (
                      <AdminEmptyState
                        icon={<Users className="size-5" />}
                        title="No student records"
                        description="No active or completed students were enrolled when this session was created."
                      />
                    ) : (
                      <div className="divide-y divide-border overflow-x-auto px-5 sm:px-7">
                        {records.map((record) => {
                          const isUpdating =
                            updateRecordMutation.isPending &&
                            updateRecordMutation.variables?.recordId ===
                              record.id;

                          return (
                            <div
                              key={record.id}
                              className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <InstructorAvatar
                                  name={record.student.name}
                                  image={record.student.image}
                                  size="md"
                                />
                                <div className="min-w-0">
                                  <p className="truncate font-heading text-[13.5px] font-semibold text-foreground">
                                    {record.student.name}
                                  </p>
                                  {record.student.email ? (
                                    <p className="truncate text-[12px] text-muted-foreground">
                                      {record.student.email}
                                    </p>
                                  ) : null}
                                </div>
                              </div>

                              <div
                                role="group"
                                aria-label={`Attendance status for ${record.student.name}`}
                                className="flex items-center gap-1.5"
                              >
                                {MARK_OPTIONS.map((opt) => {
                                  const active = record.status === opt.value;
                                  return (
                                    <button
                                      key={opt.value}
                                      type="button"
                                      disabled={isUpdating}
                                      aria-pressed={active}
                                      onClick={() => {
                                        if (!active) {
                                          updateRecordMutation.mutate({
                                            recordId: record.id,
                                            status: opt.value,
                                          });
                                        }
                                      }}
                                      className={cn(
                                        "cursor-pointer rounded-[7px] border px-3 py-1.5 text-[12px] transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                                        active
                                          ? opt.activeClass
                                          : "border-border bg-background font-medium text-muted-foreground hover:text-foreground",
                                      )}
                                    >
                                      {opt.label}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </section>
            </div>
          )
        ) : studentSummary.length === 0 ? (
          <AdminEmptyState
            icon={<Users className="size-5" />}
            title="No attendance summary yet"
            description="Create an attendance session to compute per-student attendance rates."
          />
        ) : (
          <div className="overflow-x-auto px-4 sm:px-7">
            <table className="w-full min-w-[700px] border-collapse text-left">
              <thead>
                <tr className="h-[42px] border-b border-border text-[11px] font-semibold tracking-[0.04em] text-muted-foreground uppercase">
                  <th className="w-[34%] pr-3 font-semibold">Student</th>
                  <th className="w-[10%] pr-3 font-semibold">Present</th>
                  <th className="w-[10%] pr-3 font-semibold">Late</th>
                  <th className="w-[10%] pr-3 font-semibold">Absent</th>
                  <th className="w-[10%] pr-3 font-semibold">Total</th>
                  <th className="w-[26%] font-semibold">Attendance Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {studentSummary.map((row) => (
                  <tr
                    key={row.student.id}
                    className="h-[62px] transition-colors hover:bg-muted/30"
                  >
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-3">
                        <InstructorAvatar
                          name={row.student.name}
                          image={row.student.image}
                          size="md"
                        />
                        <span className="truncate font-heading text-[13.5px] font-semibold text-foreground">
                          {row.student.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 pr-3 font-mono text-[12.5px] font-semibold text-success tabular-nums">
                      {row.present}
                    </td>
                    <td className="py-3 pr-3 font-mono text-[12.5px] font-semibold text-warning tabular-nums">
                      {row.late}
                    </td>
                    <td className="py-3 pr-3 font-mono text-[12.5px] font-semibold text-destructive tabular-nums">
                      {row.absent}
                    </td>
                    <td className="py-3 pr-3 font-mono text-[12.5px] text-muted-foreground tabular-nums">
                      {row.total}
                    </td>
                    <td className="py-3">
                      <div className="flex max-w-[200px] items-center gap-2.5">
                        <Progress
                          value={Math.max(0, Math.min(100, row.attendanceRate))}
                          className="flex-1 gap-0"
                        />
                        <span className="w-12 text-right font-mono text-[12px] font-semibold text-foreground tabular-nums">
                          {row.attendanceRate}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {selectedCourse ? (
        <CreateAttendanceSessionDialog
          key={selectedCourse.id}
          open={createOpen}
          onOpenChange={setCreateOpen}
          courseId={selectedCourse.id}
          courseTitle={selectedCourse.title}
          onCreated={(createdId) => {
            setActiveTab("sessions");
            setPage(1);
            setSelectedSessionId(createdId);
          }}
        />
      ) : null}

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete attendance session?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes{" "}
              <span className="font-medium text-foreground">
                {deleteTarget?.title || "this session"}
              </span>{" "}
              and all student attendance records attached to it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={deleteSessionMutation.isPending}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleteSessionMutation.isPending
                ? "Deleting..."
                : "Delete Session"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
