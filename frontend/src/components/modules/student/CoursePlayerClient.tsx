"use client";

import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  ClipboardList,
  FileText,
  Menu,
  PanelRightClose,
  PanelRightOpen,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AdminEmptyState, AdminErrorState } from "@/components/admin/AdminStateViews";
import { LessonVideoPlayer, MarkdownContent } from "@/components/common";
import { useDashboardShell } from "@/components/layouts/dashboard";
import { formatLessonDuration } from "@/components/modules/courses/course.utils";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminApiError } from "@/hooks/admin.hooks";
import {
  useCoursePlayer,
  useLessonSummary,
  usePlayerLesson,
  useUpdateLessonProgress,
} from "@/hooks/player.hooks";
import { formatDateShort } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type { PlayerLessonSummaryItem } from "@/types/player.types";
import { AiTutorPanel } from "./AiTutorPanel";
import { LessonAssignmentsPanel } from "./LessonAssignmentsPanel";
import { LessonQuizzesPanel } from "./LessonQuizzesPanel";

type ViewerTab = "notes" | "summary" | "quizzes" | "assignments";
type RightPanelMode = "outline" | "tutor" | null;

interface FlatLessonRef {
  moduleIndex: number;
  lessonIndex: number;
  moduleTitle: string;
  lesson: PlayerLessonSummaryItem;
}

const SYNC_INTERVAL_MS = 15_000;
const SYNC_MIN_DELTA = 5;

export function CoursePlayerClient({ courseId }: { courseId: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { openMobileNav } = useDashboardShell();

  const playerQuery = useCoursePlayer(courseId);
  const updateProgressMutation = useUpdateLessonProgress(courseId);

  const [activeTab, setActiveTab] = useState<ViewerTab>("notes");
  const [rightPanel, setRightPanel] = useState<RightPanelMode>("outline");
  const [mobileTutorOpen, setMobileTutorOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [collapsedModules, setCollapsedModules] = useState<
    Record<string, boolean>
  >({});

  // Gate AiTutorPanel on viewport so only one instance mounts at a time.
  useEffect(() => {
    const mql = window.matchMedia("(min-width: 1024px)");
    const onChange = () => setIsDesktop(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  // Track video watch-sync throttling inside event handlers only (never during render).
  const syncStateRef = useRef<{
    lessonId: string | null;
    lastAt: number;
    lastPct: number;
  }>({ lessonId: null, lastAt: 0, lastPct: 0 });

  const playerData = playerQuery.data?.data;
  const course = playerData?.course;
  const modules = [...(playerData?.modules ?? [])]
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map((m) => ({
      ...m,
      lessons: [...(m.lessons ?? [])].sort(
        (a, b) => a.orderIndex - b.orderIndex,
      ),
    }));
  const summary = playerData?.summary ?? {
    totalLessons: 0,
    completedLessons: 0,
    progressPercentage: 0,
    resumeLessonId: null,
  };

  const flatLessons: FlatLessonRef[] = [];
  for (let mIdx = 0; mIdx < modules.length; mIdx += 1) {
    const mod = modules[mIdx];
    for (let lIdx = 0; lIdx < mod.lessons.length; lIdx += 1) {
      flatLessons.push({
        moduleIndex: mIdx,
        lessonIndex: lIdx,
        moduleTitle: mod.title,
        lesson: mod.lessons[lIdx],
      });
    }
  }

  const urlLessonId = searchParams.get("lessonId");
  const activeEntry =
    flatLessons.find((f) => f.lesson.id === urlLessonId) ??
    flatLessons.find((f) => f.lesson.id === summary.resumeLessonId) ??
    flatLessons[0] ??
    null;
  const activeLessonId = activeEntry?.lesson.id ?? null;
  const activeFlatIndex = activeEntry
    ? flatLessons.findIndex((f) => f.lesson.id === activeEntry.lesson.id)
    : -1;
  const prevEntry = activeFlatIndex > 0 ? flatLessons[activeFlatIndex - 1] : null;
  const nextEntry =
    activeFlatIndex >= 0 && activeFlatIndex < flatLessons.length - 1
      ? flatLessons[activeFlatIndex + 1]
      : null;

  const lessonQuery = usePlayerLesson(activeLessonId);
  const lessonDetail = lessonQuery.data?.data ?? null;
  const summaryQuery = useLessonSummary(activeLessonId, activeTab === "summary");
  const activeSummary = summaryQuery.data ?? lessonDetail?.summary ?? null;

  const isCourseCompleted =
    summary.totalLessons > 0 && summary.completedLessons === summary.totalLessons;
  const isLessonCompleted = Boolean(activeEntry?.lesson.progress?.isCompleted);
  const overallPct = Math.max(0, Math.min(100, summary.progressPercentage));

  const selectLesson = (lessonId: string) => {
    const next = new URLSearchParams(searchParams.toString());
    next.set("lessonId", lessonId);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    setActiveTab("notes");
  };

  const syncVideoProgress = (
    video: HTMLVideoElement,
    mode: "timeupdate" | "pause" | "ended",
    eventTimeMs: number,
  ) => {
    if (!activeLessonId || isLessonCompleted) return;
    if (!video.duration || !Number.isFinite(video.duration)) return;

    if (mode === "ended") {
      updateProgressMutation.mutate({
        lessonId: activeLessonId,
        payload: { progressPercentage: 100, isCompleted: true },
        wasCourseCompleted: isCourseCompleted,
      });
      return;
    }

    const rawPct = Math.round((video.currentTime / video.duration) * 100);
    const pct = Math.max(0, Math.min(99, rawPct));
    if (pct <= 0) return;

    const state = syncStateRef.current;
    if (state.lessonId !== activeLessonId) {
      state.lessonId = activeLessonId;
      state.lastAt = 0;
      state.lastPct = activeEntry?.lesson.progress?.progressPercentage ?? 0;
    }

    const delta = Math.abs(pct - state.lastPct);
    const elapsed = eventTimeMs - state.lastAt;

    if (
      mode === "timeupdate" &&
      state.lastAt > 0 &&
      (elapsed < SYNC_INTERVAL_MS || delta < SYNC_MIN_DELTA)
    ) {
      return;
    }
    if (mode === "pause" && delta < 2) {
      return;
    }

    state.lastAt = eventTimeMs;
    state.lastPct = pct;
    updateProgressMutation.mutate({
      lessonId: activeLessonId,
      payload: { progressPercentage: pct },
      silent: true,
      wasCourseCompleted: isCourseCompleted,
    });
  };

  const handleToggleComplete = () => {
    if (!activeLessonId) return;
    const nextCompleted = !isLessonCompleted;
    updateProgressMutation.mutate({
      lessonId: activeLessonId,
      payload: {
        progressPercentage: nextCompleted ? 100 : 0,
        isCompleted: nextCompleted,
      },
      wasCourseCompleted: isCourseCompleted,
    });
  };

  if (playerQuery.isLoading) {
    return (
      <div className="flex flex-1 flex-col bg-card">
        <div className="flex h-[68px] items-center justify-between border-b border-border px-6">
          <Skeleton className="h-7 w-72" />
          <Skeleton className="h-7 w-44" />
        </div>
        <div className="grid flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-4 p-6">
            <Skeleton className="aspect-video w-full rounded-[12px]" />
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-32 w-full rounded-[10px]" />
          </div>
          <div className="space-y-2 border-l border-border p-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-12 w-full rounded-[8px]" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (playerQuery.isError || !playerData || !course) {
    return (
      <div className="flex flex-1 flex-col bg-card">
        <header className="flex h-[68px] items-center gap-3 border-b border-border px-6">
          <Button
            variant="outline"
            size="sm"
            render={<Link href="/student/courses" />}
            nativeButton={false}
          >
            <ArrowLeft className="size-3.5" />
            <span>My Courses</span>
          </Button>
        </header>
        <div className="p-6 sm:p-8">
          <AdminErrorState
            title="Could not open course player"
            message={getAdminApiError(
              playerQuery.error,
              "Make sure you have an active enrollment in this course.",
            )}
            endpoint={`GET /api/v1/courses/${courseId}/learn`}
            onRetry={() => playerQuery.refetch()}
          />
          <div className="mt-4 flex justify-center">
            <Button
              size="sm"
              render={<Link href="/courses" />}
              nativeButton={false}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              Browse Catalog
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-card">
      {/* Sticky Player Header */}
      <header className="sticky top-0 z-20 flex min-h-[68px] flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-2.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={openMobileNav}
            className="lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="size-4" />
          </Button>

          <Link
            href="/student/courses"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-[7px] border border-border bg-card px-2.5 py-1.5 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            <span className="hidden sm:inline">My Courses</span>
          </Link>

          <span className="hidden h-5 w-px bg-border sm:block" />

          <h1 className="truncate font-heading text-[15.5px] font-bold tracking-[-0.01em] text-foreground">
            {course.title}
          </h1>

          {isCourseCompleted ? (
            <span className="hidden shrink-0 items-center gap-1 rounded-full bg-success/12 px-2.5 py-[3px] text-[11px] font-semibold text-success sm:inline-flex">
              <CheckCircle2 className="size-3" />
              Completed
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2.5 md:flex">
            <Progress value={overallPct} className="w-28 gap-0" />
            <span className="font-mono text-[11.5px] font-medium text-muted-foreground tabular-nums">
              {summary.completedLessons}/{summary.totalLessons} ·{" "}
              {Math.round(overallPct)}%
            </span>
          </div>

          <Button
            type="button"
            variant={
              (isDesktop && rightPanel === "tutor") ||
              (!isDesktop && mobileTutorOpen)
                ? "default"
                : "outline"
            }
            size="sm"
            onClick={() => {
              if (isDesktop) {
                setRightPanel((prev) => (prev === "tutor" ? null : "tutor"));
              } else {
                setMobileTutorOpen(true);
              }
            }}
            aria-pressed={
              isDesktop ? rightPanel === "tutor" : mobileTutorOpen
            }
            className={cn(
              "h-8 rounded-[7px] px-2.5 text-[12px]",
              (isDesktop && rightPanel === "tutor") ||
                (!isDesktop && mobileTutorOpen)
                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                : "border-primary/30 text-primary hover:bg-primary/8 hover:text-primary",
            )}
          >
            <Sparkles className="size-3.5" />
            <span>AI Tutor</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setRightPanel((prev) => (prev === "outline" ? null : "outline"))
            }
            aria-label={
              rightPanel === "outline"
                ? "Collapse curriculum sidebar"
                : "Expand curriculum sidebar"
            }
            className="hidden h-8 rounded-[7px] px-2.5 text-[12px] lg:inline-flex"
          >
            {rightPanel === "outline" ? (
              <PanelRightClose className="size-3.5" />
            ) : (
              <PanelRightOpen className="size-3.5" />
            )}
            <span>
              {rightPanel === "outline" ? "Hide Outline" : "Show Outline"}
            </span>
          </Button>
        </div>
      </header>

      {/* Main Split Layout */}
      {flatLessons.length === 0 ? (
        <main className="flex-1 p-6">
          <AdminEmptyState
            icon={<BookOpen className="size-5" />}
            title="No published lessons yet"
            description="Your instructor has not published any lessons for this course yet."
            action={
              <Button
                variant="outline"
                size="sm"
                render={<Link href="/student/courses" />}
                nativeButton={false}
              >
                Back to My Courses
              </Button>
            }
          />
        </main>
      ) : (
        <div
          className={cn(
            "grid flex-1 grid-cols-1",
            rightPanel === "outline" && "lg:grid-cols-[minmax(0,1fr)_348px]",
            rightPanel === "tutor" && "lg:grid-cols-[minmax(0,1fr)_400px]",
          )}
        >
          {/* Lesson Stage */}
          <main className="flex min-w-0 flex-1 flex-col bg-card">
            {lessonQuery.isLoading ? (
              <div className="space-y-4 p-5 sm:p-7">
                <Skeleton className="aspect-video w-full rounded-[12px]" />
                <Skeleton className="h-8 w-2/3" />
                <Skeleton className="h-28 w-full rounded-[10px]" />
              </div>
            ) : lessonQuery.isError || !lessonDetail || !activeEntry ? (
              <div className="p-6">
                <AdminErrorState
                  title="Could not load lesson"
                  message={getAdminApiError(
                    lessonQuery.error,
                    "Try selecting this lesson again.",
                  )}
                  onRetry={() => lessonQuery.refetch()}
                />
              </div>
            ) : (
              <div className="mx-auto flex w-full max-w-[960px] flex-1 flex-col gap-6 p-5 sm:p-7">
                {/* Video Player (hidden for text-only lessons) */}
                {lessonDetail.videoUrl ? (
                  <div className="overflow-hidden rounded-[12px] border border-border bg-[#09090b] shadow-sm">
                    <LessonVideoPlayer
                      key={lessonDetail.id}
                      src={lessonDetail.videoUrl}
                      title={lessonDetail.title}
                      onTimeUpdate={(e) =>
                        syncVideoProgress(
                          e.currentTarget,
                          "timeupdate",
                          e.timeStamp,
                        )
                      }
                      onPause={(e) =>
                        syncVideoProgress(e.currentTarget, "pause", e.timeStamp)
                      }
                      onEnded={(e) =>
                        syncVideoProgress(e.currentTarget, "ended", e.timeStamp)
                      }
                    />
                  </div>
                ) : null}

                {/* Lesson Title & Completion Row */}
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="font-mono text-[11.5px] font-medium text-muted-foreground">
                      Module {String(activeEntry.moduleIndex + 1).padStart(2, "0")}{" "}
                      · Lesson {activeEntry.moduleIndex + 1}.
                      {activeEntry.lessonIndex + 1}
                      {formatLessonDuration(lessonDetail.duration)
                        ? ` · ${formatLessonDuration(lessonDetail.duration)}`
                        : ""}
                    </p>
                    <h2 className="font-heading text-[22px] leading-tight font-bold tracking-[-0.02em] text-foreground sm:text-[25px]">
                      {lessonDetail.title}
                    </h2>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    disabled={updateProgressMutation.isPending}
                    onClick={handleToggleComplete}
                    className={cn(
                      "h-9 shrink-0 rounded-[8px] px-3.5 text-[12.5px] font-semibold",
                      isLessonCompleted
                        ? "border border-success/40 bg-success/12 text-success hover:bg-success/20"
                        : "bg-primary text-primary-foreground hover:bg-primary/90",
                    )}
                    variant={isLessonCompleted ? "outline" : "default"}
                  >
                    {isLessonCompleted ? (
                      <CheckCircle2 className="size-3.5" />
                    ) : (
                      <Circle className="size-3.5" />
                    )}
                    <span>
                      {isLessonCompleted ? "Completed" : "Mark Complete"}
                    </span>
                  </Button>
                </div>

                {/* Below-video Tabs: Notes & AI Summary */}
                <div className="space-y-4">
                  <div
                    role="tablist"
                    aria-label="Lesson content tabs"
                    className="flex items-center gap-6 border-b border-border"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === "notes"}
                      onClick={() => setActiveTab("notes")}
                      className={cn(
                        "flex cursor-pointer flex-col items-center gap-2.5 text-[13.5px] transition-colors",
                        activeTab === "notes"
                          ? "font-semibold text-primary"
                          : "font-medium text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <span>Lesson Notes</span>
                      <span
                        className={cn(
                          "h-[2px] w-full",
                          activeTab === "notes"
                            ? "bg-primary"
                            : "bg-transparent",
                        )}
                      />
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === "summary"}
                      onClick={() => setActiveTab("summary")}
                      className={cn(
                        "flex cursor-pointer flex-col items-center gap-2.5 text-[13.5px] transition-colors",
                        activeTab === "summary"
                          ? "font-semibold text-primary"
                          : "font-medium text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Sparkles className="size-3.5" />
                        <span>AI Summary</span>
                      </span>
                      <span
                        className={cn(
                          "h-[2px] w-full",
                          activeTab === "summary"
                            ? "bg-primary"
                            : "bg-transparent",
                        )}
                      />
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === "quizzes"}
                      onClick={() => setActiveTab("quizzes")}
                      className={cn(
                        "flex cursor-pointer flex-col items-center gap-2.5 text-[13.5px] transition-colors",
                        activeTab === "quizzes"
                          ? "font-semibold text-primary"
                          : "font-medium text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <ClipboardList className="size-3.5" />
                        <span>Quizzes</span>
                      </span>
                      <span
                        className={cn(
                          "h-[2px] w-full",
                          activeTab === "quizzes"
                            ? "bg-primary"
                            : "bg-transparent",
                        )}
                      />
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === "assignments"}
                      onClick={() => setActiveTab("assignments")}
                      className={cn(
                        "flex cursor-pointer flex-col items-center gap-2.5 text-[13.5px] transition-colors",
                        activeTab === "assignments"
                          ? "font-semibold text-primary"
                          : "font-medium text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <FileText className="size-3.5" />
                        <span>Assignments</span>
                      </span>
                      <span
                        className={cn(
                          "h-[2px] w-full",
                          activeTab === "assignments"
                            ? "bg-primary"
                            : "bg-transparent",
                        )}
                      />
                    </button>
                  </div>

                  {activeTab === "notes" ? (
                    <div className="rounded-[12px] border border-border bg-background/60 p-5 sm:p-6">
                      {lessonDetail.content ? (
                        <MarkdownContent content={lessonDetail.content} />
                      ) : (
                        <p className="text-[13.5px] text-muted-foreground italic">
                          No written notes have been added for this lesson.
                        </p>
                      )}
                    </div>
                  ) : activeTab === "summary" ? (
                    <div className="rounded-[12px] border border-border bg-background/60 p-5 sm:p-6">
                      {summaryQuery.isLoading && !activeSummary ? (
                        <div className="space-y-3">
                          <Skeleton className="h-5 w-44 rounded-md" />
                          <Skeleton className="h-4 w-full rounded-md" />
                          <Skeleton className="h-4 w-5/6 rounded-md" />
                          <Skeleton className="h-4 w-2/3 rounded-md" />
                        </div>
                      ) : activeSummary ? (
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-primary">
                              <Sparkles className="size-3.5" />
                              Cached Lesson Summary
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[11px] text-muted-foreground">
                                {formatDateShort(activeSummary.createdAt)}
                              </span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={summaryQuery.isFetching}
                                onClick={() => summaryQuery.refetch()}
                                className="h-7 rounded-[6px] px-2 text-[11.5px]"
                              >
                                <RefreshCw
                                  className={cn(
                                    "size-3",
                                    summaryQuery.isFetching && "animate-spin",
                                  )}
                                />
                                <span>Refresh</span>
                              </Button>
                            </div>
                          </div>
                          <MarkdownContent content={activeSummary.summary} />
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-2 py-8 text-center">
                          <div className="flex size-10 items-center justify-center rounded-[10px] bg-primary/10 text-primary">
                            <Sparkles className="size-4" />
                          </div>
                          <p className="font-heading text-[14px] font-semibold text-foreground">
                            Summary not generated yet
                          </p>
                          <p className="max-w-sm text-[12.5px] text-muted-foreground">
                            Your instructor hasn&apos;t generated an AI summary
                            for this lesson yet.
                          </p>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={summaryQuery.isFetching}
                            onClick={() => summaryQuery.refetch()}
                            className="mt-1 h-8 rounded-[7px] text-[12px]"
                          >
                            <RefreshCw
                              className={cn(
                                "size-3",
                                summaryQuery.isFetching && "animate-spin",
                              )}
                            />
                            <span>Check again</span>
                          </Button>
                        </div>
                      )}
                    </div>
                  ) : activeTab === "quizzes" ? (
                    <LessonQuizzesPanel
                      key={lessonDetail.id}
                      lessonId={lessonDetail.id}
                    />
                  ) : (
                    <LessonAssignmentsPanel
                      key={lessonDetail.id}
                      lessonId={lessonDetail.id}
                    />
                  )}
                </div>

                {/* Previous / Next Navigation */}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!prevEntry}
                    onClick={() => prevEntry && selectLesson(prevEntry.lesson.id)}
                    className="h-9 rounded-[8px] px-3.5 text-[12.5px]"
                  >
                    <ChevronLeft className="size-4" />
                    <span className="max-w-[200px] truncate">
                      {prevEntry ? prevEntry.lesson.title : "Previous Lesson"}
                    </span>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!nextEntry}
                    onClick={() => nextEntry && selectLesson(nextEntry.lesson.id)}
                    className="h-9 rounded-[8px] px-3.5 text-[12.5px]"
                  >
                    <span className="max-w-[200px] truncate">
                      {nextEntry ? nextEntry.lesson.title : "Next Lesson"}
                    </span>
                    <ChevronRight className="size-4" />
                  </Button>
                </div>
              </div>
            )}
          </main>

          {/* Shared Right Dock (Outline | AI Tutor) on desktop; Outline stacked on mobile */}
          <aside
            className={cn(
              "flex flex-col border-t border-border bg-background lg:sticky lg:top-[68px] lg:h-[calc(100vh-68px)] lg:overflow-hidden lg:border-t-0 lg:border-l",
              rightPanel === null && "lg:hidden",
            )}
          >
            <div
              role="tablist"
              aria-label="Course player side panel"
              className="hidden shrink-0 grid-cols-2 gap-1 border-b border-border bg-card p-1.5 lg:grid"
            >
              <button
                type="button"
                role="tab"
                aria-selected={rightPanel === "outline"}
                onClick={() => setRightPanel("outline")}
                className={cn(
                  "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[7px] px-2.5 py-1.5 text-[12px] font-semibold transition-colors",
                  rightPanel === "outline"
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <BookOpen className="size-3.5" />
                <span>Outline</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={rightPanel === "tutor"}
                onClick={() => setRightPanel("tutor")}
                className={cn(
                  "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[7px] px-2.5 py-1.5 text-[12px] font-semibold transition-colors",
                  rightPanel === "tutor"
                    ? "bg-primary/12 text-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Sparkles className="size-3.5" />
                <span>AI Tutor</span>
              </button>
            </div>

            {isDesktop && rightPanel === "tutor" ? (
              <div className="hidden min-h-0 flex-1 flex-col lg:flex">
                <AiTutorPanel
                  key={courseId}
                  courseId={courseId}
                  courseTitle={course.title}
                  activeLessonId={activeLessonId}
                  activeLessonTitle={activeEntry?.lesson.title ?? null}
                  onSelectLesson={selectLesson}
                />
              </div>
            ) : null}

            <div
              className={cn(
                "flex min-h-0 flex-1 flex-col",
                rightPanel === "tutor" && "lg:hidden",
              )}
            >
              <div className="space-y-2.5 border-b border-border p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-heading text-[13.5px] font-semibold text-foreground">
                    Course Content
                  </h2>
                  <span className="font-mono text-[11px] font-semibold text-foreground tabular-nums">
                    {Math.round(overallPct)}%
                  </span>
                </div>
                <Progress value={overallPct} className="gap-0" />
                <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {summary.completedLessons} of {summary.totalLessons} lesson
                  {summary.totalLessons === 1 ? "" : "s"} completed
                </p>
              </div>

              <div className="flex-1 divide-y divide-border overflow-y-auto">
                {modules.map((mod, mIdx) => {
                  const collapsed = Boolean(collapsedModules[mod.id]);
                  const completedInMod = mod.lessons.filter(
                    (l) => l.progress?.isCompleted,
                  ).length;

                  return (
                    <div key={mod.id}>
                      <button
                        type="button"
                        aria-expanded={!collapsed}
                        onClick={() =>
                          setCollapsedModules((prev) => ({
                            ...prev,
                            [mod.id]: !collapsed,
                          }))
                        }
                        className="flex w-full cursor-pointer items-center justify-between gap-2 bg-muted/40 px-4 py-3 text-left transition-colors hover:bg-muted/70"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-heading text-[12.5px] font-semibold text-foreground">
                            {String(mIdx + 1).padStart(2, "0")} · {mod.title}
                          </p>
                          <p className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
                            {completedInMod}/{mod.lessons.length} done
                          </p>
                        </div>
                        {collapsed ? (
                          <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
                        )}
                      </button>

                      {!collapsed ? (
                        <ul className="divide-y divide-border/70">
                          {mod.lessons.map((lesson, lIdx) => {
                            const isActive = activeLessonId === lesson.id;
                            const done = Boolean(lesson.progress?.isCompleted);
                            const partialPct = Math.round(
                              lesson.progress?.progressPercentage ?? 0,
                            );
                            const durationStr = formatLessonDuration(
                              lesson.duration,
                            );

                            return (
                              <li key={lesson.id}>
                                <button
                                  type="button"
                                  onClick={() => selectLesson(lesson.id)}
                                  className={cn(
                                    "relative flex w-full cursor-pointer items-start gap-2.5 px-4 py-3 text-left transition-colors",
                                    isActive
                                      ? "bg-muted pl-5"
                                      : "bg-card hover:bg-muted/40",
                                  )}
                                >
                                  {isActive ? (
                                    <span
                                      aria-hidden="true"
                                      className="absolute inset-y-0 left-0 w-[3px] bg-primary"
                                    />
                                  ) : null}

                                  {done ? (
                                    <CheckCircle2
                                      aria-label="Completed"
                                      className="mt-0.5 size-4 shrink-0 text-success"
                                    />
                                  ) : (
                                    <Circle
                                      aria-hidden="true"
                                      className={cn(
                                        "mt-0.5 size-4 shrink-0",
                                        isActive
                                          ? "text-primary"
                                          : "text-muted-foreground",
                                      )}
                                    />
                                  )}

                                  <div className="min-w-0 flex-1 space-y-0.5">
                                    <p
                                      className={cn(
                                        "line-clamp-2 text-[12.5px] leading-[17px]",
                                        isActive
                                          ? "font-semibold text-primary"
                                          : done
                                            ? "font-medium text-foreground"
                                            : "text-foreground/90",
                                      )}
                                    >
                                      {mIdx + 1}.{lIdx + 1} {lesson.title}
                                    </p>
                                    <div className="flex items-center gap-2 font-mono text-[10.5px] text-muted-foreground tabular-nums">
                                      {durationStr ? (
                                        <span>{durationStr}</span>
                                      ) : null}
                                      {!done && partialPct > 0 && partialPct < 100 ? (
                                        <span className="rounded bg-primary/10 px-1.5 py-px font-semibold text-primary">
                                          {partialPct}%
                                        </span>
                                      ) : null}
                                    </div>
                                  </div>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Mobile AI Tutor Drawer */}
      <Sheet
        open={!isDesktop && mobileTutorOpen}
        onOpenChange={setMobileTutorOpen}
      >
        <SheetContent
          side="right"
          showCloseButton={false}
          className="w-full gap-0 p-0 sm:max-w-[420px]"
        >
          <SheetTitle className="sr-only">AI Course Tutor</SheetTitle>
          {!isDesktop && mobileTutorOpen ? (
            <AiTutorPanel
              key={courseId}
              courseId={courseId}
              courseTitle={course.title}
              activeLessonId={activeLessonId}
              activeLessonTitle={activeEntry?.lesson.title ?? null}
              onSelectLesson={(lessonId) => {
                selectLesson(lessonId);
                setMobileTutorOpen(false);
              }}
              onClose={() => setMobileTutorOpen(false)}
            />
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}
