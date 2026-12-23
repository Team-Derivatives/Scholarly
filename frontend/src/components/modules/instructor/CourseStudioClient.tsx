"use client";

import { ArrowLeft, Menu, Save } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AdminErrorState } from "@/components/admin/AdminStateViews";
import { useDashboardShell } from "@/components/layouts/dashboard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminApiError, useCategories } from "@/hooks/admin.hooks";
import {
  useCourseModules,
  useInstructorCourse,
  useUpdateInstructorCourseStatus,
} from "@/hooks/instructor.hooks";
import { cn } from "@/lib/utils";
import { useTheme } from "@/providers/themeProvider";
import type { CourseStatus } from "@/types/admin.types";
import { StudioAssignmentsTab } from "./StudioAssignmentsTab";
import { StudioBasicsTab } from "./StudioBasicsTab";
import { StudioCurriculumTab } from "./StudioCurriculumTab";
import { StudioQuizzesTab } from "./StudioQuizzesTab";

type StudioTab = "basics" | "curriculum" | "quizzes" | "assignments";

const STATUS_OPTIONS: Array<{ value: CourseStatus; label: string }> = [
  { value: "DRAFT", label: "Draft" },
  { value: "PUBLISHED", label: "Published" },
  { value: "ARCHIVED", label: "Archived" },
];

const ALLOWED_TRANSITIONS: Record<CourseStatus, CourseStatus[]> = {
  DRAFT: ["PUBLISHED"],
  PUBLISHED: ["DRAFT", "ARCHIVED"],
  ARCHIVED: ["PUBLISHED"],
};

function getStatusPillClass(status: CourseStatus): string {
  if (status === "PUBLISHED") return "bg-success/12 text-success";
  if (status === "DRAFT") return "bg-warning/12 text-warning";
  return "bg-muted text-muted-foreground";
}

function getStatusDotClass(status: CourseStatus): string {
  if (status === "PUBLISHED") return "bg-success";
  if (status === "DRAFT") return "bg-warning";
  return "bg-muted-foreground";
}

export function CourseStudioClient({ courseId }: { courseId: string }) {
  const { openMobileNav } = useDashboardShell();
  const { resolvedTheme, setTheme } = useTheme();

  const courseQuery = useInstructorCourse(courseId);
  const categoriesQuery = useCategories();
  const modulesQuery = useCourseModules(courseId);
  const statusMutation = useUpdateInstructorCourseStatus();

  const [activeTab, setActiveTab] = useState<StudioTab>("basics");
  const [savingForm, setSavingForm] = useState(false);
  const [quizTargetLessonId, setQuizTargetLessonId] = useState<string | null>(
    null,
  );
  const [hasSelectedQuiz, setHasSelectedQuiz] = useState(false);
  const [assignmentTargetLessonId, setAssignmentTargetLessonId] = useState<
    string | null
  >(null);
  const [hasSelectedAssignment, setHasSelectedAssignment] = useState(false);

  const course = courseQuery.data;
  const categories = categoriesQuery.data?.data ?? [];
  const modules = modulesQuery.data?.data ?? [];
  const totalLessons = modules.reduce(
    (sum, mod) => sum + (mod.lessons?.length ?? 0),
    0,
  );

  if (courseQuery.isLoading) {
    return (
      <div className="flex flex-1 flex-col bg-card">
        <div className="flex h-[68px] items-center justify-between border-b border-border px-7">
          <Skeleton className="h-7 w-72" />
          <Skeleton className="h-9 w-56" />
        </div>
        <div className="p-8">
          <Skeleton className="h-[420px] w-full rounded-[12px]" />
        </div>
      </div>
    );
  }

  if (courseQuery.isError || !course) {
    return (
      <div className="flex flex-1 flex-col bg-card">
        <header className="flex h-[68px] items-center gap-3 border-b border-border px-6">
          <Button
            variant="outline"
            size="sm"
            render={<Link href="/instructor/courses" />}
            nativeButton={false}
          >
            <ArrowLeft className="size-3.5" />
            <span>My Courses</span>
          </Button>
        </header>
        <div className="p-8">
          <AdminErrorState
            title="Could not load course studio"
            message={getAdminApiError(
              courseQuery.error,
              "Course was not found or you do not have access to edit it.",
            )}
            onRetry={() => courseQuery.refetch()}
          />
        </div>
      </div>
    );
  }

  const allowedNextStatuses = ALLOWED_TRANSITIONS[course.status];

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-card">
      {/* Studio Top Header */}
      <header className="sticky top-0 z-20 flex min-h-[68px] flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-2.5 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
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
            href="/instructor/courses"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-[7px] border border-border bg-card px-2.5 py-1.5 text-[12.5px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            <span className="hidden sm:inline">My Courses</span>
          </Link>

          <span className="hidden h-[22px] w-px bg-border sm:block" />

          <h1 className="truncate font-heading text-[16px] font-bold tracking-[-0.01em] text-foreground">
            {course.title}
          </h1>

          <span
            className={cn(
              "hidden shrink-0 items-center gap-1.5 rounded-full px-2.5 py-[3px] text-[11px] font-semibold sm:inline-flex",
              getStatusPillClass(course.status),
            )}
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                getStatusDotClass(course.status),
              )}
            />
            {course.status[0] + course.status.slice(1).toLowerCase()}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Status Segmented Control */}
          <div
            role="group"
            aria-label="Course status"
            className="flex items-center gap-0.5 rounded-[8px] border border-border bg-background p-[3px]"
          >
            {STATUS_OPTIONS.map((opt) => {
              const active = course.status === opt.value;
              const disabled =
                statusMutation.isPending ||
                (!active && !allowedNextStatuses.includes(opt.value));
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={disabled}
                  aria-pressed={active}
                  onClick={() => {
                    if (!active) {
                      statusMutation.mutate({
                        courseId: course.id,
                        status: opt.value,
                      });
                    }
                  }}
                  className={cn(
                    "cursor-pointer rounded-[6px] px-2.5 py-1 text-[11.5px] transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                    active
                      ? "border border-border bg-card font-semibold text-foreground"
                      : "font-medium text-muted-foreground hover:text-foreground",
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <Button
            type="submit"
            size="sm"
            disabled={
              savingForm ||
              (activeTab === "quizzes" && !hasSelectedQuiz) ||
              (activeTab === "assignments" && !hasSelectedAssignment)
            }
            form={
              activeTab === "basics"
                ? "studio-basics-form"
                : activeTab === "curriculum"
                  ? "studio-lesson-form"
                  : activeTab === "quizzes"
                    ? "studio-quiz-settings-form"
                    : "studio-assignment-form"
            }
            className="h-9 rounded-[8px] bg-primary px-3.5 text-[12.5px] font-semibold text-primary-foreground hover:bg-primary/90"
          >
            <Save className="size-3.5" />
            <span>
              {savingForm
                ? "Saving..."
                : activeTab === "basics"
                  ? "Save Changes"
                  : activeTab === "curriculum"
                    ? "Save Lesson"
                    : activeTab === "quizzes"
                      ? "Save Quiz"
                      : "Save Assignment"}
            </span>
          </Button>

          <button
            type="button"
            onClick={() =>
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
            }
            aria-label="Toggle color theme"
            className="flex size-9 shrink-0 items-center justify-center rounded-[8px] border border-border bg-card transition-colors hover:bg-muted"
          >
            <Image
              src="/images/landing/theme-moon.svg"
              alt=""
              width={15}
              height={15}
              className="block size-[15px] dark:hidden"
            />
            <Image
              src="/images/landing/theme-sun.svg"
              alt=""
              width={15}
              height={15}
              className="hidden size-[15px] dark:block"
            />
          </button>
        </div>
      </header>

      {/* Studio Tab Bar */}
      <div
        role="tablist"
        aria-label="Course studio tabs"
        className="flex h-[46px] shrink-0 items-end gap-6 border-b border-border bg-card px-4 sm:px-8"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "basics"}
          onClick={() => setActiveTab("basics")}
          className={cn(
            "flex cursor-pointer flex-col items-center gap-[11px] pt-3 text-[13px] whitespace-nowrap transition-colors",
            activeTab === "basics"
              ? "font-semibold text-primary"
              : "font-medium text-muted-foreground hover:text-foreground",
          )}
        >
          <span>Basics &amp; Pricing</span>
          <span
            className={cn(
              "h-[2px] w-full",
              activeTab === "basics" ? "bg-primary" : "bg-transparent",
            )}
          />
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "curriculum"}
          onClick={() => setActiveTab("curriculum")}
          className={cn(
            "flex cursor-pointer flex-col items-center gap-[11px] pt-3 text-[13px] whitespace-nowrap transition-colors",
            activeTab === "curriculum"
              ? "font-semibold text-primary"
              : "font-medium text-muted-foreground hover:text-foreground",
          )}
        >
          <span className="inline-flex items-center gap-1.5">
            <span>Curriculum &amp; Lessons</span>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 font-mono text-[10.5px] font-medium",
                activeTab === "curriculum"
                  ? "bg-primary/12 text-primary"
                  : "bg-muted text-muted-foreground",
              )}
            >
              {modules.length} mod · {totalLessons} lesson
              {totalLessons === 1 ? "" : "s"}
            </span>
          </span>
          <span
            className={cn(
              "h-[2px] w-full",
              activeTab === "curriculum" ? "bg-primary" : "bg-transparent",
            )}
          />
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "quizzes"}
          onClick={() => setActiveTab("quizzes")}
          className={cn(
            "flex cursor-pointer flex-col items-center gap-[11px] pt-3 text-[13px] whitespace-nowrap transition-colors",
            activeTab === "quizzes"
              ? "font-semibold text-primary"
              : "font-medium text-muted-foreground hover:text-foreground",
          )}
        >
          <span>Quizzes</span>
          <span
            className={cn(
              "h-[2px] w-full",
              activeTab === "quizzes" ? "bg-primary" : "bg-transparent",
            )}
          />
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "assignments"}
          onClick={() => setActiveTab("assignments")}
          className={cn(
            "flex cursor-pointer flex-col items-center gap-[11px] pt-3 text-[13px] whitespace-nowrap transition-colors",
            activeTab === "assignments"
              ? "font-semibold text-primary"
              : "font-medium text-muted-foreground hover:text-foreground",
          )}
        >
          <span>Assignments</span>
          <span
            className={cn(
              "h-[2px] w-full",
              activeTab === "assignments" ? "bg-primary" : "bg-transparent",
            )}
          />
        </button>
      </div>

      {/* Tab Content */}
      <main className="flex flex-1 flex-col">
        {activeTab === "basics" ? (
          <StudioBasicsTab
            key={course.id}
            course={course}
            categories={categories}
            modules={modules}
            onSavingChange={setSavingForm}
          />
        ) : activeTab === "curriculum" ? (
          <StudioCurriculumTab
            courseId={course.id}
            modules={modules}
            onSavingChange={setSavingForm}
            onManageQuizzes={(lessonId) => {
              setQuizTargetLessonId(lessonId);
              setActiveTab("quizzes");
            }}
            onManageAssignments={(lessonId) => {
              setAssignmentTargetLessonId(lessonId);
              setActiveTab("assignments");
            }}
          />
        ) : activeTab === "quizzes" ? (
          <StudioQuizzesTab
            key={quizTargetLessonId ?? "default"}
            courseId={course.id}
            modules={modules}
            initialLessonId={quizTargetLessonId}
            onSavingChange={setSavingForm}
            onSelectedQuizChange={setHasSelectedQuiz}
          />
        ) : (
          <StudioAssignmentsTab
            key={assignmentTargetLessonId ?? "default"}
            courseId={course.id}
            modules={modules}
            initialLessonId={assignmentTargetLessonId}
            onSavingChange={setSavingForm}
            onSelectedAssignmentChange={setHasSelectedAssignment}
          />
        )}
      </main>
    </div>
  );
}
