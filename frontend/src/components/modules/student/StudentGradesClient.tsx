"use client";

import {
  Award,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  MessageSquareText,
  XCircle,
} from "lucide-react";
import { useMemo, useState } from "react";
import { AdminPagination } from "@/components/admin/AdminPagination";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminTableSkeleton,
} from "@/components/admin/AdminStateViews";
import { DashboardHeader } from "@/components/layouts/dashboard";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { getAdminApiError } from "@/hooks/admin.hooks";
import { useMyGrades } from "@/hooks/grading.hooks";
import { formatDateShort } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type { StudentGradeItem } from "@/types/grading.types";

type GradeFilter = "ALL" | "QUIZ" | "ASSIGNMENT";

function fmtNum(val: number | string | null | undefined): string {
  const num = Number(val ?? 0);
  if (!Number.isFinite(num)) return "0";
  return Number.isInteger(num) ? String(num) : num.toFixed(2).replace(/\.?0+$/, "");
}

function resolveGradeMeta(grade: StudentGradeItem) {
  const isQuiz = Boolean(grade.quizAttempt);
  const title = isQuiz
    ? grade.quizAttempt?.quiz.title ?? "Quiz"
    : grade.submission?.assignment.title ?? "Assignment";
  const maxRaw = isQuiz
    ? grade.quizAttempt?.quiz.totalMarks
    : grade.submission?.assignment.totalMarks;
  const maxMarks =
    maxRaw !== null && maxRaw !== undefined && Number(maxRaw) > 0
      ? Number(maxRaw)
      : null;
  const score = Number(grade.marksObtained ?? 0);
  const pct = maxMarks ? Math.round((score / maxMarks) * 100) : null;
  const passingRaw = isQuiz ? grade.quizAttempt?.quiz.passingMarks : null;
  const passed =
    passingRaw !== null && passingRaw !== undefined
      ? score >= Number(passingRaw)
      : null;
  return {
    type: isQuiz ? ("QUIZ" as const) : ("ASSIGNMENT" as const),
    title,
    score,
    maxMarks,
    pct,
    passed,
    date: grade.updatedAt ?? grade.createdAt ?? null,
  };
}

export function StudentGradesClient() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [filter, setFilter] = useState<GradeFilter>("ALL");
  const [selectedGrade, setSelectedGrade] = useState<StudentGradeItem | null>(
    null,
  );

  const gradesQuery = useMyGrades({ page, limit });
  const grades = useMemo(
    () => gradesQuery.data?.data ?? [],
    [gradesQuery.data?.data],
  );
  const meta = gradesQuery.data?.meta;

  const stats = useMemo(() => {
    let quizCount = 0;
    let assignmentCount = 0;
    let pctSum = 0;
    let pctCount = 0;

    for (const g of grades) {
      const m = resolveGradeMeta(g);
      if (m.type === "QUIZ") quizCount += 1;
      else assignmentCount += 1;
      if (m.pct !== null && Number.isFinite(m.pct)) {
        pctSum += m.pct;
        pctCount += 1;
      }
    }

    return {
      total: meta?.total ?? grades.length,
      avgPct: pctCount > 0 ? Math.round(pctSum / pctCount) : null,
      quizCount,
      assignmentCount,
    };
  }, [grades, meta?.total]);

  const filteredGrades = useMemo(() => {
    if (filter === "ALL") return grades;
    return grades.filter((g) => resolveGradeMeta(g).type === filter);
  }, [grades, filter]);

  const selectedMeta = selectedGrade ? resolveGradeMeta(selectedGrade) : null;

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-background">
      <DashboardHeader
        title="My Grades"
        badge={`${stats.total} published`}
      />

      <main className="flex flex-1 flex-col gap-6 p-4 sm:p-7">
        {/* KPI Summary Strip */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-[12px] border border-border bg-card p-4">
            <p className="text-[12px] font-medium text-muted-foreground">
              Graded Assessments
            </p>
            <p className="mt-1 font-mono text-[24px] font-bold text-foreground tabular-nums">
              {stats.total}
            </p>
          </div>

          <div className="rounded-[12px] border border-border bg-card p-4">
            <p className="text-[12px] font-medium text-muted-foreground">
              Average Score
            </p>
            <p className="mt-1 font-mono text-[24px] font-bold text-foreground tabular-nums">
              {stats.avgPct !== null ? `${stats.avgPct}%` : "—"}
            </p>
          </div>

          <div className="rounded-[12px] border border-border bg-card p-4">
            <p className="text-[12px] font-medium text-muted-foreground">
              Breakdown (this page)
            </p>
            <p className="mt-1 font-mono text-[16px] font-bold text-foreground tabular-nums">
              {stats.quizCount} Quizzes · {stats.assignmentCount} Assignments
            </p>
          </div>
        </section>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ["ALL", "All"],
              ["QUIZ", "Quizzes"],
              ["ASSIGNMENT", "Assignments"],
            ] as Array<[GradeFilter, string]>
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              aria-pressed={filter === val}
              onClick={() => setFilter(val)}
              className={cn(
                "cursor-pointer rounded-full border px-3.5 py-1.5 text-[12px] font-semibold transition-colors",
                filter === val
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Grades Table */}
        {gradesQuery.isLoading ? (
          <AdminTableSkeleton rows={6} columns={6} />
        ) : gradesQuery.isError ? (
          <AdminErrorState
            title="Could not load grades"
            message={getAdminApiError(
              gradesQuery.error,
              "Your grades endpoint may not be mounted yet or is unavailable.",
            )}
            endpoint="GET /api/v1/grades/my-grades"
            onRetry={() => gradesQuery.refetch()}
          />
        ) : filteredGrades.length === 0 ? (
          <AdminEmptyState
            icon={<Award className="size-5" />}
            title={
              grades.length === 0
                ? "No published grades yet"
                : "No matching grades"
            }
            description={
              grades.length === 0
                ? "Published quiz and assignment grades from your instructors will appear here."
                : "Try switching the filter to see all published grades."
            }
          />
        ) : (
          <div className="flex flex-col overflow-hidden rounded-[12px] border border-border bg-card">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-border bg-muted/40 text-[11.5px] font-semibold text-muted-foreground">
                  <tr>
                    <th className="px-5 py-3">Assessment</th>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-5 py-3">Score</th>
                    <th className="px-5 py-3">Grader</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3 text-right">Feedback</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredGrades.map((grade) => {
                    const m = resolveGradeMeta(grade);
                    return (
                      <tr
                        key={grade.id}
                        onClick={() => setSelectedGrade(grade)}
                        className="cursor-pointer transition-colors hover:bg-muted/40"
                      >
                        <td className="px-5 py-3.5 font-medium text-foreground">
                          {m.title}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                              m.type === "QUIZ"
                                ? "bg-primary/12 text-primary"
                                : "bg-warning/15 text-warning",
                            )}
                          >
                            {m.type === "QUIZ" ? (
                              <ClipboardList className="size-3" />
                            ) : (
                              <Award className="size-3" />
                            )}
                            {m.type === "QUIZ" ? "Quiz" : "Assignment"}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 font-mono text-[12.5px] tabular-nums">
                          <span className="font-semibold text-foreground">
                            {fmtNum(m.score)}
                          </span>
                          {m.maxMarks !== null ? (
                            <span className="text-muted-foreground">
                              {" "}
                              / {fmtNum(m.maxMarks)} ({m.pct}%)
                            </span>
                          ) : (
                            <span className="text-muted-foreground"> pts</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-muted-foreground">
                          {grade.grader?.name ?? "Auto-graded"}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-[12px] text-muted-foreground">
                          {m.date ? formatDateShort(m.date) : "—"}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedGrade(grade);
                            }}
                            className="h-7 rounded-[6px] px-2.5 text-[11.5px] font-semibold"
                          >
                            <MessageSquareText className="size-3" />
                            <span>View</span>
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {(meta?.totalPages ?? 1) > 1 ? (
              <AdminPagination
                page={page}
                limit={limit}
                total={meta?.total ?? grades.length}
                totalPages={meta?.totalPages ?? 1}
                itemLabel="grades"
                onPageChange={setPage}
                onLimitChange={(next) => {
                  setLimit(next);
                  setPage(1);
                }}
              />
            ) : null}
          </div>
        )}
      </main>

      {/* Feedback Drawer */}
      <Sheet
        open={Boolean(selectedGrade)}
        onOpenChange={(open) => {
          if (!open) setSelectedGrade(null);
        }}
      >
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
          {selectedGrade && selectedMeta ? (
            <>
              <SheetHeader className="border-b border-border pb-4">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold",
                      selectedMeta.type === "QUIZ"
                        ? "bg-primary/12 text-primary"
                        : "bg-warning/15 text-warning",
                    )}
                  >
                    {selectedMeta.type === "QUIZ" ? "Quiz" : "Assignment"}
                  </span>
                  {selectedMeta.passed === true ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-success/12 px-2 py-0.5 text-[10.5px] font-semibold text-success">
                      <CheckCircle2 className="size-3" />
                      Passed
                    </span>
                  ) : selectedMeta.passed === false ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-destructive/12 px-2 py-0.5 text-[10.5px] font-semibold text-destructive">
                      <XCircle className="size-3" />
                      Did Not Pass
                    </span>
                  ) : null}
                </div>
                <SheetTitle className="mt-1 font-heading text-[18px] font-bold">
                  {selectedMeta.title}
                </SheetTitle>
                <SheetDescription className="font-mono text-[11.5px]">
                  Graded by {selectedGrade.grader?.name ?? "Auto-grader"}
                  {selectedMeta.date
                    ? ` · ${formatDateShort(selectedMeta.date)}`
                    : ""}
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-5 p-4">
                <div className="rounded-[10px] border border-border bg-muted/40 p-4">
                  <p className="text-[11.5px] font-medium text-muted-foreground">
                    Final Score
                  </p>
                  <p className="mt-1 font-mono text-[26px] font-bold text-foreground tabular-nums">
                    {fmtNum(selectedMeta.score)}
                    {selectedMeta.maxMarks !== null ? (
                      <span className="text-[14px] font-medium text-muted-foreground">
                        {" "}
                        / {fmtNum(selectedMeta.maxMarks)} pts (
                        {selectedMeta.pct}%)
                      </span>
                    ) : (
                      <span className="text-[14px] font-medium text-muted-foreground">
                        {" "}
                        pts
                      </span>
                    )}
                  </p>
                </div>

                <div className="space-y-2">
                  <h3 className="text-[12.5px] font-semibold text-foreground">
                    Instructor Feedback
                  </h3>
                  <div className="rounded-[10px] border border-border bg-card p-4">
                    {selectedGrade.feedback ? (
                      <p className="whitespace-pre-wrap text-[13.5px] leading-[21px] text-foreground">
                        {selectedGrade.feedback}
                      </p>
                    ) : (
                      <p className="text-[13px] text-muted-foreground italic">
                        No written feedback provided.
                      </p>
                    )}
                  </div>
                </div>

                {selectedGrade.submission ? (
                  <div className="space-y-2">
                    <h3 className="text-[12.5px] font-semibold text-foreground">
                      Your Submission
                    </h3>
                    <div className="space-y-2.5 rounded-[10px] border border-border bg-card p-4">
                      {selectedGrade.submission.submissionText ? (
                        <p className="whitespace-pre-wrap text-[13px] leading-[20px] text-foreground/90">
                          {selectedGrade.submission.submissionText}
                        </p>
                      ) : null}
                      {selectedGrade.submission.fileUrl ? (
                        <a
                          href={selectedGrade.submission.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-primary hover:underline"
                        >
                          <ExternalLink className="size-3.5" />
                          <span className="max-w-[300px] truncate">
                            {selectedGrade.submission.fileUrl}
                          </span>
                        </a>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}
