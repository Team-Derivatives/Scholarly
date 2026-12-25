"use client";

import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AdminEmptyState } from "@/components/admin/AdminStateViews";
import { DashboardHeader } from "@/components/layouts/dashboard";
import { Skeleton } from "@/components/ui/skeleton";
import { useMyLearningGaps } from "@/hooks/ai.hooks";
import { useStudentAnalytics } from "@/hooks/analytics.hooks";
import { useMyEnrollments } from "@/hooks/courses.hooks";
import { useMyGrades } from "@/hooks/grading.hooks";
import { formatDateShort } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type {
  StudentCourseProgressItem,
  StudentQuizTrendPoint,
  StudentWeakTopicItem,
} from "@/types/analytics.types";

function getMasteryBarClass(score: number): string {
  if (score < 50) return "bg-destructive";
  if (score < 70) return "bg-warning";
  return "bg-success";
}

function buildLessonHref(courseId: string, lessonId?: string | null): string {
  return lessonId
    ? `/student/courses/${courseId}/learn?lessonId=${encodeURIComponent(lessonId)}`
    : `/student/courses/${courseId}/learn`;
}

export function StudentOverviewClient() {
  const analyticsQuery = useStudentAnalytics();
  const usingFallback = analyticsQuery.isError;

  const enrollmentsQuery = useMyEnrollments(usingFallback);
  const gapsQuery = useMyLearningGaps({ page: 1, limit: 10 }, usingFallback);
  const gradesQuery = useMyGrades({ page: 1, limit: 20 });

  const analytics = analyticsQuery.data?.data;

  const courseProgress: StudentCourseProgressItem[] = useMemo(() => {
    if (analytics?.courseProgress) return analytics.courseProgress;
    const raw = enrollmentsQuery.data?.data ?? [];
    return raw
      .filter((e) => e.status === "ACTIVE" || e.status === "COMPLETED")
      .map((e) => ({
        courseId: e.courseId,
        title: e.course?.title ?? "Course",
        slug: e.course?.slug,
        completedLessons: e.progress?.completedLessons ?? 0,
        totalLessons: e.progress?.totalLessons ?? 0,
        progressPercentage: Number(
          e.progress?.progressPercentage ?? e.progressPercentage ?? 0,
        ),
        status: e.status,
      }));
  }, [analytics?.courseProgress, enrollmentsQuery.data?.data]);

  const quizScoreTrend: StudentQuizTrendPoint[] = useMemo(() => {
    if (analytics?.quizScoreTrend) return analytics.quizScoreTrend;
    if (!usingFallback) return [];
    const grades = gradesQuery.data?.data ?? [];
    return grades
      .filter((g) => Boolean(g.quizAttempt))
      .map((g, idx) => {
        const obtained = Number(g.marksObtained ?? 0);
        const total = Number(g.quizAttempt?.quiz.totalMarks ?? 0);
        const pct = total > 0 ? Math.round((obtained / total) * 100) : 0;
        const date =
          g.quizAttempt?.submittedAt ?? g.updatedAt ?? g.createdAt ?? "";
        return {
          label: `Q${idx + 1}`,
          quizTitle: g.quizAttempt?.quiz.title ?? `Quiz ${idx + 1}`,
          date,
          scorePercentage: pct,
          marksObtained: obtained,
          totalMarks: total > 0 ? total : undefined,
        };
      })
      .reverse();
  }, [analytics?.quizScoreTrend, gradesQuery.data?.data, usingFallback]);

  const weakTopics: StudentWeakTopicItem[] = useMemo(() => {
    if (analytics?.weakTopics) {
      return [...analytics.weakTopics]
        .sort((a, b) => a.masteryScore - b.masteryScore)
        .slice(0, 4);
    }
    const raw = gapsQuery.data?.data ?? [];
    return [...raw]
      .sort((a, b) => Number(a.masteryScore ?? 0) - Number(b.masteryScore ?? 0))
      .slice(0, 4)
      .map((g) => ({
        id: g.id,
        courseId: g.courseId,
        lessonId: g.lessonId,
        courseTitle: g.course?.title ?? null,
        lessonTitle: g.lesson?.title ?? null,
        topic: g.topic || g.lesson?.title || "Topic Review",
        masteryScore: Number(g.masteryScore ?? 0),
        detectedAt: g.detectedAt ?? null,
      }));
  }, [analytics?.weakTopics, gapsQuery.data?.data]);

  const upcomingDeadlines = analytics?.upcomingDeadlines ?? [];

  const enrolledCoursesCount =
    analytics?.enrolledCoursesCount ?? courseProgress.length;
  const completedCoursesCount =
    analytics?.completedCoursesCount ??
    courseProgress.filter((c) => c.status === "COMPLETED").length;

  const avgCompletionPercentage = useMemo(() => {
    if (analytics?.avgCompletionPercentage !== undefined) {
      return Math.round(analytics.avgCompletionPercentage);
    }
    if (courseProgress.length === 0) return 0;
    const sum = courseProgress.reduce(
      (acc, c) => acc + Number(c.progressPercentage ?? 0),
      0,
    );
    return Math.round(sum / courseProgress.length);
  }, [analytics?.avgCompletionPercentage, courseProgress]);

  const avgQuizScore = useMemo(() => {
    if (analytics?.avgQuizScore !== undefined) {
      return analytics.avgQuizScore === null
        ? null
        : Math.round(analytics.avgQuizScore);
    }
    if (quizScoreTrend.length === 0) return null;
    const sum = quizScoreTrend.reduce((acc, q) => acc + q.scorePercentage, 0);
    return Math.round(sum / quizScoreTrend.length);
  }, [analytics?.avgQuizScore, quizScoreTrend]);

  const weakTopicsCount = useMemo(() => {
    if (analytics?.weakTopics) {
      return analytics.weakTopics.filter((t) => t.masteryScore < 70).length;
    }
    return (gapsQuery.data?.data ?? []).filter(
      (g) => Number(g.masteryScore ?? 0) < 70,
    ).length;
  }, [analytics?.weakTopics, gapsQuery.data?.data]);

  const isLoadingKpis =
    analyticsQuery.isLoading || (usingFallback && enrollmentsQuery.isLoading);

  const kpis = [
    {
      label: "Enrolled Courses",
      value: String(enrolledCoursesCount),
      sub: `${completedCoursesCount} completed`,
      icon: BookOpen,
      iconClass: "text-primary",
      href: "/student/courses",
    },
    {
      label: "Avg Completion",
      value: `${avgCompletionPercentage}%`,
      sub: "Across active courses",
      icon: Award,
      iconClass: "text-success",
      href: "/student/courses",
    },
    {
      label: "Avg Quiz Score",
      value: avgQuizScore === null ? "—" : `${avgQuizScore}%`,
      sub:
        quizScoreTrend.length > 0
          ? `Based on ${quizScoreTrend.length} quiz${quizScoreTrend.length === 1 ? "" : "zes"}`
          : "No graded quizzes yet",
      icon: TrendingUp,
      iconClass: "text-sky-600 dark:text-sky-400",
      href: "/student/grades",
    },
    {
      label: "Weak Topics",
      value: String(weakTopicsCount),
      sub: "Below 70% mastery",
      icon: AlertTriangle,
      iconClass: "text-warning",
      href: "/student/insights",
    },
  ];

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-background">
      <DashboardHeader title="Student Overview" badge="Analytics" />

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
                  <Link
                    key={kpi.label}
                    href={kpi.href}
                    className="group flex flex-col justify-between gap-2 rounded-[12px] border border-border bg-card p-[18px] transition-colors hover:border-primary/40"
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
                    <p className="text-[11.5px] text-muted-foreground group-hover:text-primary">
                      {kpi.sub}
                    </p>
                  </Link>
                );
              })}
        </section>

        {/* Middle Grid: Quiz Score Trend + Upcoming Deadlines */}
        <section className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="flex flex-col gap-4 rounded-[12px] border border-border bg-card p-[22px]">
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-0.5">
                <h2 className="font-heading text-[15.5px] font-semibold text-foreground">
                  Quiz Score Trend
                </h2>
                <p className="text-[12px] text-muted-foreground">
                  Percentage score across graded quizzes
                </p>
              </div>
              <Link
                href="/student/grades"
                className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline"
              >
                <span>View grades</span>
                <ArrowRight className="size-3" />
              </Link>
            </div>

            {analyticsQuery.isLoading ? (
              <Skeleton className="h-[220px] w-full rounded-[10px]" />
            ) : quizScoreTrend.length === 0 ? (
              <div className="flex h-[220px] flex-col items-center justify-center gap-2 rounded-[10px] border border-dashed border-border bg-muted/30 text-center">
                <TrendingUp className="size-6 text-muted-foreground" />
                <p className="text-[13px] font-medium text-foreground">
                  No quiz scores yet
                </p>
                <p className="text-[12px] text-muted-foreground">
                  Complete graded quizzes to see your score trend here.
                </p>
              </div>
            ) : (
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={quizScoreTrend}
                    margin={{ top: 10, right: 8, left: -12, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient
                        id="studentQuizScoreFill"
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
                      dataKey="label"
                      axisLine={{ stroke: "var(--border)" }}
                      tickLine={false}
                      tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                      dy={6}
                    />
                    <YAxis
                      domain={[0, 100]}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `${v}%`}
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
                        `${Number(value ?? 0)}%`,
                        "Score",
                      ]}
                      labelFormatter={(label, payload) => {
                        const point = payload?.[0]?.payload as
                          | StudentQuizTrendPoint
                          | undefined;
                        return point?.quizTitle || String(label);
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="scorePercentage"
                      stroke="var(--primary)"
                      strokeWidth={2}
                      fill="url(#studentQuizScoreFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="flex flex-col rounded-[12px] border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border bg-background/60 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <CalendarClock className="size-4 text-primary" />
                <h2 className="font-heading text-[15px] font-bold text-foreground">
                  Upcoming Deadlines
                </h2>
              </div>
              <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-[11px] font-semibold text-muted-foreground">
                {upcomingDeadlines.length}
              </span>
            </div>

            <div className="flex-1 p-5">
              {analyticsQuery.isLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-14 w-full rounded-[8px]" />
                  ))}
                </div>
              ) : upcomingDeadlines.length === 0 ? (
                <AdminEmptyState
                  icon={<CalendarClock className="size-5" />}
                  title="No upcoming deadlines"
                  description="You have no assignments due right now."
                  className="py-8"
                />
              ) : (
                <div className="divide-y divide-border">
                  {upcomingDeadlines.map((item) => (
                    <Link
                      key={item.assignmentId}
                      href={buildLessonHref(item.courseId, item.lessonId)}
                      className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0 transition-colors hover:text-primary"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-foreground">
                          {item.title}
                        </p>
                        <p className="truncate text-[12px] text-muted-foreground">
                          {item.courseTitle || "Course"}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-[6px] bg-warning/12 px-2 py-0.5 font-mono text-[11px] font-semibold text-warning tabular-nums">
                        {formatDateShort(item.deadline)}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Bottom Grid: Course Progress + Weak Topics Snapshot */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="flex flex-col overflow-hidden rounded-[12px] border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border bg-background/60 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <BookOpen className="size-4 text-primary" />
                <h2 className="font-heading text-[15px] font-bold text-foreground">
                  Course Progress
                </h2>
              </div>
              <Link
                href="/student/courses"
                className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline"
              >
                <span>All courses</span>
                <ArrowRight className="size-3" />
              </Link>
            </div>

            <div className="flex-1 p-5">
              {isLoadingKpis ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full rounded-[10px]" />
                  ))}
                </div>
              ) : courseProgress.length === 0 ? (
                <AdminEmptyState
                  icon={<BookOpen className="size-5" />}
                  title="No active courses"
                  description="Enroll in a course to track your lesson progress here."
                  className="py-8"
                />
              ) : (
                <div className="space-y-4">
                  {courseProgress.map((course) => {
                    const pct = Math.max(
                      0,
                      Math.min(100, Math.round(course.progressPercentage ?? 0)),
                    );
                    return (
                      <div
                        key={course.courseId}
                        className="space-y-2 rounded-[10px] border border-border bg-background/50 p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-[13.5px] font-semibold text-foreground">
                              {course.title}
                            </p>
                            <p className="text-[11.5px] text-muted-foreground tabular-nums">
                              {course.completedLessons} / {course.totalLessons}{" "}
                              lessons completed
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-[12px] font-bold text-primary tabular-nums">
                            {pct}%
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="flex justify-end">
                          <Link
                            href={`/student/courses/${course.courseId}/learn`}
                            className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary hover:underline"
                          >
                            <span>
                              {pct >= 100 ? "Review course" : "Continue"}
                            </span>
                            <ArrowRight className="size-3" />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col overflow-hidden rounded-[12px] border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border bg-background/60 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <AlertTriangle className="size-4 text-warning" />
                <h2 className="font-heading text-[15px] font-bold text-foreground">
                  Weak Topics Snapshot
                </h2>
              </div>
              <Link
                href="/student/insights"
                className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline"
              >
                <span>View all insights</span>
                <ArrowRight className="size-3" />
              </Link>
            </div>

            <div className="flex-1 p-5">
              {analyticsQuery.isLoading ||
              (usingFallback && gapsQuery.isLoading) ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-14 w-full rounded-[10px]" />
                  ))}
                </div>
              ) : weakTopics.length === 0 ? (
                <AdminEmptyState
                  icon={<CheckCircle2 className="size-5" />}
                  title="No weak topics detected"
                  description="Open AI Insights to run a learning gap scan or view your study recommendations."
                  className="py-8"
                />
              ) : (
                <div className="space-y-3">
                  {weakTopics.map((topic) => {
                    const pct = Math.max(
                      0,
                      Math.min(100, Math.round(topic.masteryScore ?? 0)),
                    );
                    return (
                      <div
                        key={topic.id}
                        className="space-y-2 rounded-[10px] border border-border bg-background/50 p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-foreground">
                              {topic.topic}
                            </p>
                            {topic.courseTitle ? (
                              <p className="truncate text-[11.5px] text-muted-foreground">
                                {topic.courseTitle}
                              </p>
                            ) : null}
                          </div>
                          <span className="shrink-0 font-mono text-[12px] font-bold text-foreground tabular-nums">
                            {pct}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className={cn(
                              "h-full rounded-full transition-all",
                              getMasteryBarClass(pct),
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
          </div>
        </section>
      </main>
    </div>
  );
}
