"use client";

import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ListChecks,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AdminEmptyState, AdminErrorState } from "@/components/admin/AdminStateViews";
import { DashboardHeader } from "@/components/layouts/dashboard";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminApiError } from "@/hooks/admin.hooks";
import {
  useDeleteRecommendation,
  useDetectMyLearningGaps,
  useMyLearningGaps,
  useMyRecommendations,
  useToggleRecommendationStatus,
} from "@/hooks/ai.hooks";
import { useMyEnrollments } from "@/hooks/courses.hooks";
import { formatDateShort } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type { LearningGapRecord } from "@/types/ai.types";

type RecFilter = "PENDING" | "COMPLETED" | "ALL";

function getMasteryMeta(score: number | string | null | undefined) {
  const num = Number(score ?? 0);
  const clamped = Number.isFinite(num) ? Math.max(0, Math.min(100, num)) : 0;

  if (clamped < 50) {
    return {
      pct: clamped,
      label: "Critical",
      pillClass: "bg-destructive/12 text-destructive",
      barClass: "bg-destructive",
    };
  }
  if (clamped < 70) {
    return {
      pct: clamped,
      label: "Needs Review",
      pillClass: "bg-warning/15 text-warning",
      barClass: "bg-warning",
    };
  }
  return {
    pct: clamped,
    label: "Improving",
    pillClass: "bg-success/12 text-success",
    barClass: "bg-success",
  };
}

function buildLessonHref(courseId: string, lessonId?: string | null): string {
  return lessonId
    ? `/student/courses/${courseId}/learn?lessonId=${encodeURIComponent(lessonId)}`
    : `/student/courses/${courseId}/learn`;
}

export function StudentInsightsClient() {
  const [selectedCourseId, setSelectedCourseId] = useState<string>("ALL");
  const [recFilter, setRecFilter] = useState<RecFilter>("PENDING");

  const courseParam = selectedCourseId === "ALL" ? undefined : selectedCourseId;

  const enrollmentsQuery = useMyEnrollments();
  const gapsQuery = useMyLearningGaps({
    courseId: courseParam,
    page: 1,
    limit: 50,
  });
  const recsQuery = useMyRecommendations({
    courseId: courseParam,
    page: 1,
    limit: 50,
  });
  const detectMutation = useDetectMyLearningGaps();
  const toggleMutation = useToggleRecommendationStatus();
  const deleteRecMutation = useDeleteRecommendation();

  const enrollments = useMemo(
    () =>
      (enrollmentsQuery.data?.data ?? []).filter(
        (e) => e.status === "ACTIVE" || e.status === "COMPLETED",
      ),
    [enrollmentsQuery.data?.data],
  );

  const sortedGaps: LearningGapRecord[] = useMemo(() => {
    const raw = gapsQuery.data?.data ?? [];
    return [...raw].sort(
      (a, b) => Number(a.masteryScore ?? 0) - Number(b.masteryScore ?? 0),
    );
  }, [gapsQuery.data?.data]);

  const allRecs = useMemo(
    () => recsQuery.data?.data ?? [],
    [recsQuery.data?.data],
  );

  const filteredRecs = useMemo(() => {
    if (recFilter === "PENDING") return allRecs.filter((r) => !r.isCompleted);
    if (recFilter === "COMPLETED") return allRecs.filter((r) => r.isCompleted);
    return allRecs;
  }, [allRecs, recFilter]);

  const weakTopicsCount = sortedGaps.filter(
    (g) => Number(g.masteryScore ?? 0) < 70,
  ).length;
  const pendingRecsCount = allRecs.filter((r) => !r.isCompleted).length;
  const completedRecsCount = allRecs.length - pendingRecsCount;

  const handleRefreshAnalysis = () => {
    detectMutation.mutate(courseParam ? { courseId: courseParam } : undefined);
  };

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-background">
      <DashboardHeader
        title="AI Insights"
        badge="Learning Gaps"
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={detectMutation.isPending}
            onClick={handleRefreshAnalysis}
            className="h-[38px] rounded-[9px] px-3.5 text-[12.5px] font-semibold"
          >
            <RefreshCw
              className={cn(
                "size-3.5",
                detectMutation.isPending && "animate-spin",
              )}
            />
            <span>
              {detectMutation.isPending ? "Analyzing..." : "Refresh Analysis"}
            </span>
          </Button>
        }
      />

      <main className="flex flex-1 flex-col gap-6 px-4 py-5 sm:px-7 sm:py-6">
        {/* Top KPI Snapshot */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Link
            href="/student/courses"
            className="group flex flex-col justify-between rounded-[12px] border border-border bg-card p-5 transition-colors hover:border-primary/40"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold tracking-[0.05em] text-muted-foreground uppercase">
                Enrolled Courses
              </span>
              <BookOpen className="size-4 text-primary" />
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-2">
              <span className="font-heading text-[28px] font-bold leading-none text-foreground tabular-nums">
                {enrollmentsQuery.isLoading ? "—" : enrollments.length}
              </span>
              <span className="inline-flex items-center gap-1 text-[12px] font-medium text-primary group-hover:underline">
                View courses
                <ArrowRight className="size-3" />
              </span>
            </div>
          </Link>

          <div className="flex flex-col justify-between rounded-[12px] border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold tracking-[0.05em] text-muted-foreground uppercase">
                Weak Topics
              </span>
              <AlertTriangle className="size-4 text-warning" />
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-2">
              <span className="font-heading text-[28px] font-bold leading-none text-foreground tabular-nums">
                {gapsQuery.isLoading ? "—" : weakTopicsCount}
              </span>
              <span className="text-[12px] text-muted-foreground">
                Below 70% mastery
              </span>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-[12px] border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold tracking-[0.05em] text-muted-foreground uppercase">
                Pending Study Items
              </span>
              <ListChecks className="size-4 text-success" />
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-2">
              <span className="font-heading text-[28px] font-bold leading-none text-foreground tabular-nums">
                {recsQuery.isLoading ? "—" : pendingRecsCount}
              </span>
              <span className="text-[12px] text-muted-foreground">
                {completedRecsCount} completed
              </span>
            </div>
          </div>
        </section>

        {/* Course Filter */}
        {enrollments.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 font-mono text-[11px] font-semibold text-muted-foreground uppercase">
              Course:
            </span>
            <select
              aria-label="Filter insights by course"
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="h-9 min-w-[220px] rounded-[8px] border border-input bg-card px-3 text-[12.5px] font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              <option value="ALL">All Enrolled Courses</option>
              {enrollments.map((enrollment) => (
                <option key={enrollment.courseId} value={enrollment.courseId}>
                  {enrollment.course?.title ?? "Course"}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        {/* 2-Column Insights Grid */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Weak Topics Mastery */}
          <div className="flex flex-col overflow-hidden rounded-[12px] border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border bg-background/60 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-primary" />
                <h2 className="font-heading text-[15px] font-bold text-foreground">
                  Weak Topics Mastery
                </h2>
              </div>
              <span className="rounded-full bg-muted px-2.5 py-0.5 font-mono text-[11px] font-semibold text-muted-foreground">
                {sortedGaps.length}
              </span>
            </div>

            <div className="flex-1 p-5">
              {gapsQuery.isLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-24 w-full rounded-[10px]" />
                  ))}
                </div>
              ) : gapsQuery.isError ? (
                <AdminErrorState
                  title="Could not load learning gaps"
                  message={getAdminApiError(
                    gapsQuery.error,
                    "Unable to retrieve your topic mastery insights.",
                  )}
                  endpoint="GET /api/v1/ai/learning-gaps/my"
                  onRetry={() => gapsQuery.refetch()}
                />
              ) : sortedGaps.length === 0 ? (
                <AdminEmptyState
                  icon={<CheckCircle2 className="size-5" />}
                  title="No weak topics detected"
                  description="Complete graded quizzes or assignments, or refresh analysis to scan your progress."
                  action={
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={detectMutation.isPending}
                      onClick={handleRefreshAnalysis}
                      className="h-8 rounded-[7px] text-[12px] font-semibold"
                    >
                      <RefreshCw
                        className={cn(
                          "size-3.5",
                          detectMutation.isPending && "animate-spin",
                        )}
                      />
                      <span>Run Analysis</span>
                    </Button>
                  }
                />
              ) : (
                <div className="space-y-3">
                  {sortedGaps.map((gap) => {
                    const meta = getMasteryMeta(gap.masteryScore);
                    return (
                      <div
                        key={gap.id}
                        className="space-y-3 rounded-[10px] border border-border bg-background/50 p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 space-y-0.5">
                            <p className="truncate text-[13.5px] font-semibold text-foreground">
                              {gap.topic || gap.lesson?.title || "Topic Review"}
                            </p>
                            <p className="truncate text-[12px] text-muted-foreground">
                              {gap.course?.title || "Course"}
                              {gap.lesson?.title &&
                              gap.topic &&
                              gap.lesson.title !== gap.topic
                                ? ` · ${gap.lesson.title}`
                                : ""}
                            </p>
                          </div>
                          <span
                            className={cn(
                              "shrink-0 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold",
                              meta.pillClass,
                            )}
                          >
                            {meta.label} · {Math.round(meta.pct)}%
                          </span>
                        </div>

                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className={cn(
                              "h-full rounded-full transition-all",
                              meta.barClass,
                            )}
                            style={{ width: `${meta.pct}%` }}
                          />
                        </div>

                        {gap.description ? (
                          <p className="text-[12px] leading-relaxed text-muted-foreground">
                            {gap.description}
                          </p>
                        ) : null}

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                          <span className="font-mono text-[10.5px] text-muted-foreground">
                            Detected {formatDateShort(gap.detectedAt)}
                          </span>
                          <Link
                            href={buildLessonHref(gap.courseId, gap.lessonId)}
                            className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary hover:underline"
                          >
                            <span>Review Lesson</span>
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

          {/* Study Recommendations Checklist */}
          <div className="flex flex-col overflow-hidden rounded-[12px] border border-border bg-card">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-background/60 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <ListChecks className="size-4 text-primary" />
                <h2 className="font-heading text-[15px] font-bold text-foreground">
                  Study Recommendations
                </h2>
              </div>

              <div className="flex items-center gap-1">
                {(
                  [
                    ["PENDING", `Pending (${pendingRecsCount})`],
                    ["COMPLETED", `Done (${completedRecsCount})`],
                    ["ALL", "All"],
                  ] as Array<[RecFilter, string]>
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setRecFilter(value)}
                    className={cn(
                      "cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors",
                      recFilter === value
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-transparent bg-muted/60 text-muted-foreground hover:bg-muted",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 p-5">
              {recsQuery.isLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-20 w-full rounded-[10px]" />
                  ))}
                </div>
              ) : recsQuery.isError ? (
                <AdminErrorState
                  title="Could not load recommendations"
                  message={getAdminApiError(
                    recsQuery.error,
                    "Unable to retrieve your personalized study checklist.",
                  )}
                  endpoint="GET /api/v1/ai/recommendations/my"
                  onRetry={() => recsQuery.refetch()}
                />
              ) : filteredRecs.length === 0 ? (
                <AdminEmptyState
                  icon={<ListChecks className="size-5" />}
                  title={
                    recFilter === "PENDING"
                      ? "All caught up!"
                      : "No recommendations here"
                  }
                  description={
                    recFilter === "PENDING"
                      ? "You have completed every recommended study item."
                      : "Switch filter tabs or refresh analysis to view more items."
                  }
                />
              ) : (
                <div className="space-y-2.5">
                  {filteredRecs.map((rec) => (
                    <div
                      key={rec.id}
                      className={cn(
                        "flex items-start gap-3 rounded-[10px] border border-border bg-background/50 p-3.5 transition-colors",
                        rec.isCompleted && "opacity-75",
                      )}
                    >
                      <Checkbox
                        checked={rec.isCompleted}
                        onCheckedChange={(checked) =>
                          toggleMutation.mutate({
                            recId: rec.id,
                            isCompleted: Boolean(checked),
                          })
                        }
                        aria-label={`Mark "${rec.title ?? "recommendation"}" as ${rec.isCompleted ? "incomplete" : "completed"}`}
                        className="mt-0.5"
                      />

                      <div className="min-w-0 flex-1 space-y-1">
                        <p
                          className={cn(
                            "text-[13.5px] font-semibold text-foreground",
                            rec.isCompleted && "line-through text-muted-foreground",
                          )}
                        >
                          {rec.title || "Recommended Study Item"}
                        </p>
                        {rec.reason ? (
                          <p className="text-[12px] leading-relaxed text-muted-foreground">
                            {rec.reason}
                          </p>
                        ) : null}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <span className="truncate font-mono text-[10.5px] text-muted-foreground">
                            {rec.course?.title || "Study Plan"}
                            {rec.lesson?.title ? ` · ${rec.lesson.title}` : ""}
                          </span>
                          {rec.courseId ? (
                            <Link
                              href={buildLessonHref(rec.courseId, rec.lessonId)}
                              className="inline-flex shrink-0 items-center gap-1 text-[12px] font-semibold text-primary hover:underline"
                            >
                              <span>Study Lesson</span>
                              <ArrowRight className="size-3" />
                            </Link>
                          ) : null}
                        </div>
                      </div>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={deleteRecMutation.isPending}
                        onClick={() => deleteRecMutation.mutate(rec.id)}
                        aria-label={`Dismiss "${rec.title ?? "recommendation"}"`}
                        className="shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
