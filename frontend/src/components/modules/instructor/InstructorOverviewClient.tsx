"use client";

import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarCheck,
  ClipboardCheck,
  TrendingUp,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AdminEmptyState } from "@/components/admin/AdminStateViews";
import { DashboardHeader } from "@/components/layouts/dashboard";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useInstructorAnalytics } from "@/hooks/analytics.hooks";
import {
  usePendingQuizAttempts,
  usePendingSubmissions,
} from "@/hooks/grading.hooks";
import { useInstructorCourses } from "@/hooks/instructor.hooks";
import { formatCurrency } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";

function formatAxisBdt(value: number): string {
  if (value === 0) return "৳0";
  if (value >= 1000) return `৳${Math.round(value / 1000)}k`;
  return `৳${value}`;
}

export function InstructorOverviewClient() {
  const [selectedCourseId, setSelectedCourseId] = useState<string>("ALL");
  const courseParam = selectedCourseId === "ALL" ? undefined : selectedCourseId;

  const coursesQuery = useInstructorCourses({ page: 1, limit: 50 });
  const analyticsQuery = useInstructorAnalytics(courseParam);
  const pendingSubsQuery = usePendingSubmissions({ page: 1, limit: 1 });
  const pendingAttemptsQuery = usePendingQuizAttempts({ page: 1, limit: 1 });

  const courses = useMemo(
    () => coursesQuery.data?.data ?? [],
    [coursesQuery.data?.data],
  );

  const analytics = analyticsQuery.data?.data;
  const usingFallback = analyticsQuery.isError;

  const fallbackTotals = useMemo(() => {
    const scoped = courseParam
      ? courses.filter((c) => c.id === courseParam)
      : courses;
    const totalRevenue = scoped.reduce(
      (sum, c) => sum + Number(c.grossRevenue ?? 0),
      0,
    );
    const activeStudents = scoped.reduce(
      (sum, c) => sum + Number(c._count?.enrollments ?? c.enrolledCount ?? 0),
      0,
    );
    return { totalRevenue, activeStudents };
  }, [courses, courseParam]);

  const pendingSubmissionsCount =
    analytics?.pendingSubmissionsCount ??
    pendingSubsQuery.data?.meta?.total ??
    0;
  const pendingQuizAttemptsCount =
    analytics?.pendingQuizAttemptsCount ??
    pendingAttemptsQuery.data?.meta?.total ??
    0;
  const pendingGradingCount =
    analytics?.pendingGradingCount ??
    pendingSubmissionsCount + pendingQuizAttemptsCount;

  const totalRevenue = analytics?.totalRevenue ?? fallbackTotals.totalRevenue;
  const activeStudents =
    analytics?.activeStudents ?? fallbackTotals.activeStudents;
  const avgAttendanceRate =
    analytics?.avgAttendanceRate !== undefined
      ? `${analytics.avgAttendanceRate.toFixed(1)}%`
      : "—";

  const revenueTrend = analytics?.revenueTrend ?? [];
  const enrollmentTrend = analytics?.enrollmentTrend ?? [];
  const courseAttendance = analytics?.courseAttendance ?? [];

  const isLoadingKpis =
    analyticsQuery.isLoading || (usingFallback && coursesQuery.isLoading);

  const kpis = [
    {
      label: "Total Revenue",
      value: formatCurrency(totalRevenue, { currency: "BDT" }),
      sub: courseParam ? "Selected course" : "Across your courses",
      icon: TrendingUp,
      iconClass: "text-success",
    },
    {
      label: "Active Students",
      value: activeStudents.toLocaleString(),
      sub: courseParam ? "Enrolled in course" : `${courses.length} courses`,
      icon: Users,
      iconClass: "text-primary",
    },
    {
      label: "Pending Grading",
      value: String(pendingGradingCount),
      sub: `${pendingSubmissionsCount} assignments · ${pendingQuizAttemptsCount} quizzes`,
      icon: ClipboardCheck,
      iconClass: "text-warning",
    },
    {
      label: "Avg Attendance",
      value: avgAttendanceRate,
      sub:
        analytics?.courseAttendance?.length
          ? `${analytics.courseAttendance.length} tracked courses`
          : "Attendance rate",
      icon: CalendarCheck,
      iconClass: "text-sky-600 dark:text-sky-400",
    },
  ];

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-background">
      <DashboardHeader
        title="Instructor Overview"
        badge="Studio"
        actions={
          <select
            aria-label="Filter analytics by course"
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="h-[38px] min-w-[200px] rounded-[9px] border border-input bg-background px-3 text-[12.5px] font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <option value="ALL">All Courses</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </select>
        }
      />

      <main className="flex flex-1 flex-col gap-5 px-4 py-5 sm:px-7 sm:py-6">
        {/* KPI Cards */}
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {isLoadingKpis
            ? Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-[108px] w-full rounded-[12px]" />
              ))
            : kpis.map((kpi) => {
                const Icon = kpi.icon;
                return (
                  <div
                    key={kpi.label}
                    className="flex flex-col justify-between gap-2 rounded-[12px] border border-border bg-card p-[18px]"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-[12.5px] font-medium text-muted-foreground">
                        {kpi.label}
                      </p>
                      <Icon className={cn("size-4", kpi.iconClass)} />
                    </div>
                    <p className="font-heading text-[24px] font-bold leading-none tracking-[-0.02em] text-foreground tabular-nums">
                      {kpi.value}
                    </p>
                    <p className="text-[11.5px] text-muted-foreground">
                      {kpi.sub}
                    </p>
                  </div>
                );
              })}
        </section>

        {/* Pending Grading Queue Shortcut */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-primary/25 bg-primary/[0.03] px-5 py-4">
          <div className="flex items-center gap-3.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-warning/15 text-warning">
              <ClipboardCheck className="size-5" />
            </div>
            <div>
              <h2 className="font-heading text-[15px] font-bold text-foreground">
                Grading Queue
              </h2>
              <p className="text-[12.5px] text-muted-foreground">
                {pendingGradingCount > 0
                  ? `${pendingGradingCount} item${pendingGradingCount === 1 ? "" : "s"} waiting for review (${pendingSubmissionsCount} assignment${pendingSubmissionsCount === 1 ? "" : "s"}, ${pendingQuizAttemptsCount} quiz attempt${pendingQuizAttemptsCount === 1 ? "" : "s"}).`
                  : "All caught up — no submissions or quiz attempts waiting for review."}
              </p>
            </div>
          </div>
          <Link
            href="/instructor/grading"
            className={cn(
              buttonVariants({ variant: "default", size: "sm" }),
              "h-9 gap-1.5 rounded-[8px] px-3.5 text-[12.5px] font-semibold",
            )}
          >
            <span>Open Grading Queue</span>
            <ArrowRight className="size-3.5" />
          </Link>
        </section>

        {/* Revenue & Enrollment Trend Charts */}
        <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <div className="flex flex-col gap-4 rounded-[12px] border border-border bg-card p-[22px]">
            <div className="space-y-0.5">
              <h2 className="font-heading text-[15.5px] font-semibold text-foreground">
                Revenue Trend
              </h2>
              <p className="text-[12px] text-muted-foreground">
                Monthly course revenue (BDT)
              </p>
            </div>

            {analyticsQuery.isLoading ? (
              <Skeleton className="h-[220px] w-full rounded-[10px]" />
            ) : revenueTrend.length === 0 ? (
              <div className="flex h-[220px] flex-col items-center justify-center gap-2 rounded-[10px] border border-dashed border-border bg-muted/30 text-center">
                <BarChart3 className="size-6 text-muted-foreground" />
                <p className="text-[13px] font-medium text-foreground">
                  No revenue trend data yet
                </p>
                <p className="text-[12px] text-muted-foreground">
                  Monthly BDT revenue bars will appear once orders are recorded.
                </p>
              </div>
            ) : (
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={revenueTrend}
                    margin={{ top: 10, right: 8, left: -12, bottom: 0 }}
                    barCategoryGap="28%"
                  >
                    <CartesianGrid stroke="var(--border)" vertical={false} />
                    <XAxis
                      dataKey="month"
                      axisLine={{ stroke: "var(--border)" }}
                      tickLine={false}
                      tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                      dy={6}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={formatAxisBdt}
                      tick={{
                        fill: "var(--muted-foreground)",
                        fontSize: 10,
                        fontFamily: "var(--font-mono)",
                      }}
                    />
                    <Tooltip
                      cursor={{ fill: "var(--muted)", opacity: 0.45 }}
                      contentStyle={{
                        backgroundColor: "var(--card)",
                        borderColor: "var(--border)",
                        borderRadius: "10px",
                        fontSize: "12px",
                        color: "var(--foreground)",
                      }}
                      formatter={(value) => [
                        formatCurrency(Number(value ?? 0), { currency: "BDT" }),
                        "Revenue",
                      ]}
                    />
                    <Bar
                      dataKey="revenue"
                      fill="var(--primary)"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-4 rounded-[12px] border border-border bg-card p-[22px]">
            <div className="space-y-0.5">
              <h2 className="font-heading text-[15.5px] font-semibold text-foreground">
                Enrollment Trend
              </h2>
              <p className="text-[12px] text-muted-foreground">
                New enrollments over time
              </p>
            </div>

            {analyticsQuery.isLoading ? (
              <Skeleton className="h-[220px] w-full rounded-[10px]" />
            ) : enrollmentTrend.length === 0 ? (
              <div className="flex h-[220px] flex-col items-center justify-center gap-2 rounded-[10px] border border-dashed border-border bg-muted/30 text-center">
                <Users className="size-6 text-muted-foreground" />
                <p className="text-[13px] font-medium text-foreground">
                  No enrollment trend data yet
                </p>
                <p className="text-[12px] text-muted-foreground">
                  Monthly enrollment growth will appear once students enroll.
                </p>
              </div>
            ) : (
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={enrollmentTrend}
                    margin={{ top: 10, right: 8, left: -12, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient
                        id="instructorEnrollmentFill"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="5%"
                          stopColor="var(--primary)"
                          stopOpacity={0.25}
                        />
                        <stop
                          offset="95%"
                          stopColor="var(--primary)"
                          stopOpacity={0.02}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="var(--border)" vertical={false} />
                    <XAxis
                      dataKey="month"
                      axisLine={{ stroke: "var(--border)" }}
                      tickLine={false}
                      tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                      dy={6}
                    />
                    <YAxis
                      allowDecimals={false}
                      axisLine={false}
                      tickLine={false}
                      tick={{
                        fill: "var(--muted-foreground)",
                        fontSize: 10,
                        fontFamily: "var(--font-mono)",
                      }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--card)",
                        borderColor: "var(--border)",
                        borderRadius: "10px",
                        fontSize: "12px",
                        color: "var(--foreground)",
                      }}
                      formatter={(value) => [
                        Number(value ?? 0),
                        "Enrollments",
                      ]}
                    />
                    <Area
                      type="monotone"
                      dataKey="enrollments"
                      stroke="var(--primary)"
                      strokeWidth={2}
                      fill="url(#instructorEnrollmentFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </section>

        {/* Course-wise Attendance Rate Breakdown */}
        <section className="overflow-hidden rounded-[12px] border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border bg-background/60 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <CalendarCheck className="size-4 text-primary" />
              <h2 className="font-heading text-[15px] font-bold text-foreground">
                Course-wise Attendance Rate
              </h2>
            </div>
            <Link
              href="/instructor/attendance"
              className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline"
            >
              <span>Manage attendance</span>
              <ArrowRight className="size-3" />
            </Link>
          </div>

          <div className="p-5">
            {analyticsQuery.isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full rounded-[8px]" />
                ))}
              </div>
            ) : courseAttendance.length === 0 ? (
              <AdminEmptyState
                icon={<BookOpen className="size-5" />}
                title="No attendance breakdown yet"
                description="Course-wise attendance rates will appear here once sessions are recorded."
                className="py-8"
              />
            ) : (
              <div className="space-y-4">
                {courseAttendance.map((row) => {
                  const pct = Math.max(
                    0,
                    Math.min(100, Number(row.attendanceRate ?? 0)),
                  );
                  return (
                    <div key={row.courseId} className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                        <span className="font-semibold text-foreground">
                          {row.courseTitle}
                        </span>
                        <span className="font-mono text-[12px] text-muted-foreground tabular-nums">
                          {row.sessionsCount} session
                          {row.sessionsCount === 1 ? "" : "s"} ·{" "}
                          <strong className="text-foreground">
                            {pct.toFixed(1)}%
                          </strong>
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all",
                            pct >= 75
                              ? "bg-success"
                              : pct >= 50
                                ? "bg-warning"
                                : "bg-destructive",
                          )}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
