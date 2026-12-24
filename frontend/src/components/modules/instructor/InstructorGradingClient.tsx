"use client";

import {
  Check,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileText,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AdminPagination } from "@/components/admin/AdminPagination";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminSwitch,
} from "@/components/admin/AdminStateViews";
import { DashboardHeader } from "@/components/layouts/dashboard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { getAdminApiError } from "@/hooks/admin.hooks";
import {
  useInstructorAiEvaluations,
  useReviewInstructorAiEvaluation,
} from "@/hooks/ai.hooks";
import {
  useGradeQuizAnswer,
  useGradeSubmission,
  usePendingQuizAttempts,
  usePendingSubmissions,
  usePublishGrade,
} from "@/hooks/grading.hooks";
import { formatDateShort, formatRelativeTime } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type { AiEvaluation, AiEvaluationStatus } from "@/types/ai.types";
import type {
  GradeRecord,
  PendingQuizAnswerItem,
  PendingQuizAttemptItem,
  PendingSubmissionItem,
} from "@/types/grading.types";
import { isGradeRecord } from "@/types/grading.types";
import { AiEvaluationCard } from "./AiEvaluationCard";

type QueueTab = "assignments" | "quizzes" | "ai-reviews";
type AiFilterStatus = AiEvaluationStatus | "ALL";

const AI_FILTER_OPTIONS: Array<{ value: AiFilterStatus; label: string }> = [
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "OVERRIDDEN", label: "Overridden" },
  { value: "REJECTED", label: "Rejected" },
  { value: "ALL", label: "All" },
];

interface RecentGradedItem {
  gradeId: string;
  studentName: string;
  assessmentTitle: string;
  type: "ASSIGNMENT" | "QUIZ";
  marksObtained: number;
  maxMarks: number | null;
  isPublished: boolean;
}

function fmtNum(val: number | string | null | undefined): string {
  const num = Number(val ?? 0);
  if (!Number.isFinite(num)) return "0";
  return Number.isInteger(num) ? String(num) : num.toFixed(2).replace(/\.?0+$/, "");
}

function AssignmentReviewPanel({
  submission,
  onGraded,
}: {
  submission: PendingSubmissionItem;
  onGraded: (entry: RecentGradedItem) => void;
}) {
  const gradeMutation = useGradeSubmission();
  const publishMutation = usePublishGrade();

  const maxMarks =
    submission.assignment.totalMarks !== null &&
    submission.assignment.totalMarks !== undefined
      ? Number(submission.assignment.totalMarks)
      : null;

  const [marksStr, setMarksStr] = useState("");
  const [feedback, setFeedback] = useState("");
  const [publishNow, setPublishNow] = useState(true);

  const isBusy = gradeMutation.isPending || publishMutation.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(marksStr);
    if (marksStr.trim() === "" || !Number.isFinite(parsed) || parsed < 0) {
      toast.error("Invalid Marks", {
        description: "Enter a number greater than or equal to 0.",
      });
      return;
    }
    if (maxMarks !== null && parsed > maxMarks) {
      toast.error("Marks Too High", {
        description: `Marks cannot exceed ${fmtNum(maxMarks)}.`,
      });
      return;
    }

    try {
      const res = await gradeMutation.mutateAsync({
        submissionId: submission.id,
        payload: {
          marksObtained: parsed,
          ...(feedback.trim() ? { feedback: feedback.trim() } : {}),
        },
      });
      const grade = res.data;
      if (!grade) return;

      let isPublished = Boolean(grade.isPublished);
      if (publishNow && !isPublished) {
        try {
          await publishMutation.mutateAsync({
            gradeId: grade.id,
            isPublished: true,
          });
          isPublished = true;
        } catch {
          // publishMutation already surfaced toast; keep item in session list as draft.
        }
      }

      onGraded({
        gradeId: grade.id,
        studentName: submission.student.name,
        assessmentTitle: submission.assignment.title,
        type: "ASSIGNMENT",
        marksObtained: Number(grade.marksObtained ?? parsed),
        maxMarks,
        isPublished,
      });
    } catch {
      // gradeMutation handles toast
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-[12px] border border-border bg-card p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] font-medium text-muted-foreground">
            {submission.student.name} · {submission.student.email}
          </p>
          <h2 className="font-heading text-[18px] font-bold text-foreground">
            {submission.assignment.title}
          </h2>
          <p className="font-mono text-[11px] text-muted-foreground">
            Submitted{" "}
            {submission.submittedAt
              ? formatDateShort(submission.submittedAt)
              : "—"}
            {maxMarks !== null ? ` · Max ${fmtNum(maxMarks)} pts` : ""}
          </p>
        </div>

        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
            submission.status === "LATE"
              ? "bg-warning/15 text-warning"
              : "bg-primary/12 text-primary",
          )}
        >
          {submission.status === "LATE" ? "Late" : "Submitted"}
        </span>
      </div>

      {/* Student Submission Content */}
      <div className="space-y-3">
        <Label className="text-[12px] font-semibold text-muted-foreground">
          Student Submission
        </Label>
        <div className="space-y-3 rounded-[9px] border border-border bg-background/60 p-4">
          {submission.submissionText ? (
            <p className="whitespace-pre-wrap text-[13.5px] leading-[21px] text-foreground">
              {submission.submissionText}
            </p>
          ) : (
            <p className="text-[13px] text-muted-foreground italic">
              No written text submitted.
            </p>
          )}
          {submission.fileUrl ? (
            <a
              href={submission.fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-[7px] border border-border bg-card px-3 py-1.5 text-[12.5px] font-medium text-primary hover:bg-muted"
            >
              <ExternalLink className="size-3.5" />
              <span className="max-w-[340px] truncate">{submission.fileUrl}</span>
            </a>
          ) : null}
        </div>
      </div>

      {/* AI Evaluation Assist */}
      <AiEvaluationCard
        key={`ai-sub-${submission.id}`}
        submissionId={submission.id}
        maxMarks={maxMarks}
        onReviewed={(result) => {
          if (result.status === "APPROVED" || result.status === "OVERRIDDEN") {
            onGraded({
              gradeId: result.evaluationId,
              studentName: submission.student.name,
              assessmentTitle: submission.assignment.title,
              type: "ASSIGNMENT",
              marksObtained: Number(result.finalScore ?? 0),
              maxMarks,
              isPublished: true,
            });
          }
        }}
      />

      {/* Score & Feedback */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[180px_minmax(0,1fr)]">
        <div className="space-y-1.5">
          <Label htmlFor="grade-marks" className="text-[12px] font-semibold">
            Marks Obtained{maxMarks !== null ? ` (/ ${fmtNum(maxMarks)})` : ""}
          </Label>
          <Input
            id="grade-marks"
            type="number"
            min="0"
            max={maxMarks ?? undefined}
            step="0.5"
            required
            value={marksStr}
            onChange={(e) => setMarksStr(e.target.value)}
            placeholder="0"
            className="h-9 rounded-[8px] bg-background font-mono text-[13px]"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="grade-feedback" className="text-[12px] font-semibold">
            Feedback <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Textarea
            id="grade-feedback"
            rows={4}
            maxLength={5000}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Write constructive feedback for the student..."
            className="rounded-[8px] bg-background text-[13px]"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <div className="flex items-center gap-2.5">
          <AdminSwitch
            checked={publishNow}
            onCheckedChange={setPublishNow}
            ariaLabel="Publish grade immediately"
          />
          <span className="text-[12.5px] font-medium text-foreground">
            Publish immediately to student
          </span>
        </div>

        <Button
          type="submit"
          size="sm"
          disabled={isBusy}
          className="h-9 rounded-[8px] bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-primary/90"
        >
          <Send className="size-3.5" />
          <span>{isBusy ? "Saving..." : "Save Grade"}</span>
        </Button>
      </div>
    </form>
  );
}

function QuizAnswerRow({
  answer,
  attemptId,
  index,
  publishWhenComplete,
  onFinalGradeCreated,
}: {
  answer: PendingQuizAnswerItem;
  attemptId: string;
  index: number;
  publishWhenComplete: boolean;
  onFinalGradeCreated: (grade: GradeRecord, fallbackScore: number) => void;
}) {
  const gradeAnswerMutation = useGradeQuizAnswer();
  const publishMutation = usePublishGrade();

  const maxMarks = Number(answer.question.marks);
  const alreadyGraded = answer.marksAwarded !== null && answer.marksAwarded !== undefined;

  const [marksStr, setMarksStr] = useState(
    alreadyGraded ? fmtNum(answer.marksAwarded) : "",
  );
  const [feedback, setFeedback] = useState("");
  const [savedLocally, setSavedLocally] = useState(alreadyGraded);

  const isBusy = gradeAnswerMutation.isPending || publishMutation.isPending;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(marksStr);
    if (marksStr.trim() === "" || !Number.isFinite(parsed) || parsed < 0) {
      toast.error("Invalid Marks", {
        description: "Enter a number greater than or equal to 0.",
      });
      return;
    }
    if (Number.isFinite(maxMarks) && parsed > maxMarks) {
      toast.error("Marks Too High", {
        description: `Marks cannot exceed ${fmtNum(maxMarks)}.`,
      });
      return;
    }

    try {
      const res = await gradeAnswerMutation.mutateAsync({
        attemptId,
        questionId: answer.questionId,
        payload: {
          marksAwarded: parsed,
          ...(feedback.trim() ? { feedback: feedback.trim() } : {}),
        },
      });
      setSavedLocally(true);

      if (isGradeRecord(res.data)) {
        const grade = res.data;
        let finalGrade = grade;
        if (publishWhenComplete && !grade.isPublished) {
          try {
            await publishMutation.mutateAsync({
              gradeId: grade.id,
              isPublished: true,
            });
            finalGrade = { ...grade, isPublished: true };
          } catch {
            // publishMutation handles toast
          }
        }
        onFinalGradeCreated(finalGrade, parsed);
      }
    } catch {
      // gradeAnswerMutation handles toast
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="space-y-3 rounded-[10px] border border-border bg-background/60 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10.5px] font-semibold">
            Q{index + 1}
          </span>
          <span className="rounded-full bg-warning/15 px-2 py-0.5 text-[10.5px] font-semibold text-warning">
            {answer.question.questionType === "LONG_ANSWER"
              ? "Long Answer"
              : "Short Answer"}
          </span>
          {savedLocally ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-success/12 px-2 py-0.5 text-[10.5px] font-semibold text-success">
              <CheckCircle2 className="size-3" />
              Graded
            </span>
          ) : null}
        </div>
        <span className="font-mono text-[11px] font-semibold text-foreground">
          Max {fmtNum(maxMarks)} pts
        </span>
      </div>

      <p className="text-[13.5px] font-semibold text-foreground">
        {answer.question.questionText}
      </p>

      <div className="rounded-[8px] border border-border bg-card p-3">
        {answer.answerText ? (
          <p className="whitespace-pre-wrap text-[13px] leading-[20px] text-foreground/90">
            {answer.answerText}
          </p>
        ) : (
          <p className="text-[12.5px] text-muted-foreground italic">
            (No answer provided)
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[140px_minmax(0,1fr)_auto] sm:items-end">
        <div className="space-y-1">
          <Label
            htmlFor={`qa-marks-${answer.id}`}
            className="text-[11.5px] font-semibold"
          >
            Marks
          </Label>
          <Input
            id={`qa-marks-${answer.id}`}
            type="number"
            min="0"
            max={Number.isFinite(maxMarks) ? maxMarks : undefined}
            step="0.5"
            required
            value={marksStr}
            onChange={(e) => setMarksStr(e.target.value)}
            placeholder="0"
            className="h-9 rounded-[8px] bg-card font-mono text-[13px]"
          />
        </div>

        <div className="space-y-1">
          <Label
            htmlFor={`qa-fb-${answer.id}`}
            className="text-[11.5px] font-semibold"
          >
            Feedback <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id={`qa-fb-${answer.id}`}
            maxLength={5000}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Note for student..."
            className="h-9 rounded-[8px] bg-card text-[12.5px]"
          />
        </div>

        <Button
          type="submit"
          size="sm"
          disabled={isBusy}
          className="h-9 rounded-[8px] bg-primary px-3.5 text-[12px] font-semibold text-primary-foreground hover:bg-primary/90"
        >
          {isBusy ? "Saving..." : savedLocally ? "Update" : "Grade Answer"}
        </Button>
      </div>
    </form>
  );
}

function QuizAttemptReviewPanel({
  attempt,
  onFinalized,
}: {
  attempt: PendingQuizAttemptItem;
  onFinalized: (entry: RecentGradedItem) => void;
}) {
  const [publishWhenComplete, setPublishWhenComplete] = useState(true);
  const maxMarks =
    attempt.quiz.totalMarks !== null && attempt.quiz.totalMarks !== undefined
      ? Number(attempt.quiz.totalMarks)
      : null;

  return (
    <div className="space-y-5 rounded-[12px] border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] font-medium text-muted-foreground">
            {attempt.student.name} · {attempt.student.email}
          </p>
          <h2 className="font-heading text-[18px] font-bold text-foreground">
            {attempt.quiz.title}
          </h2>
          <p className="font-mono text-[11px] text-muted-foreground">
            Submitted{" "}
            {attempt.submittedAt ? formatDateShort(attempt.submittedAt) : "—"} ·
            Objective score: {fmtNum(attempt.score)} pts
            {maxMarks !== null ? ` / ${fmtNum(maxMarks)}` : ""}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <AdminSwitch
            checked={publishWhenComplete}
            onCheckedChange={setPublishWhenComplete}
            ariaLabel="Publish grade when all written answers are graded"
          />
          <span className="text-[12px] font-medium text-foreground">
            Publish when complete
          </span>
        </div>
      </div>

      {/* AI Evaluation Assist */}
      <AiEvaluationCard
        key={`ai-att-${attempt.id}`}
        attemptId={attempt.id}
        maxMarks={maxMarks}
        onReviewed={(result) => {
          if (result.status === "APPROVED" || result.status === "OVERRIDDEN") {
            onFinalized({
              gradeId: result.evaluationId,
              studentName: attempt.student.name,
              assessmentTitle: attempt.quiz.title,
              type: "QUIZ",
              marksObtained: Number(result.finalScore ?? 0),
              maxMarks,
              isPublished: true,
            });
          }
        }}
      />

      {attempt.answers.length === 0 ? (
        <p className="text-[13px] text-muted-foreground italic">
          No written answers attached to this attempt.
        </p>
      ) : (
        <div className="space-y-3">
          {attempt.answers.map((answer, idx) => (
            <QuizAnswerRow
              key={answer.id}
              answer={answer}
              attemptId={attempt.id}
              index={idx}
              publishWhenComplete={publishWhenComplete}
              onFinalGradeCreated={(grade, fallbackScore) => {
                onFinalized({
                  gradeId: grade.id,
                  studentName: attempt.student.name,
                  assessmentTitle: attempt.quiz.title,
                  type: "QUIZ",
                  marksObtained: Number(grade.marksObtained ?? fallbackScore),
                  maxMarks,
                  isPublished: Boolean(grade.isPublished),
                });
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function AiReviewQueueTab() {
  const [statusFilter, setStatusFilter] = useState<AiFilterStatus>("PENDING");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [overrideId, setOverrideId] = useState<string | null>(null);
  const [overrideScore, setOverrideScore] = useState("");
  const [overrideFeedback, setOverrideFeedback] = useState("");

  const evalsQuery = useInstructorAiEvaluations({
    ...(statusFilter === "ALL" ? {} : { status: statusFilter }),
    page,
    limit,
  });
  const reviewMutation = useReviewInstructorAiEvaluation();

  const items: AiEvaluation[] = Array.isArray(evalsQuery.data?.data)
    ? evalsQuery.data.data
    : [];
  const total = evalsQuery.data?.meta?.total ?? items.length;
  const totalPages = evalsQuery.data?.meta?.totalPages ?? 1;

  const handleOpenOverride = (item: AiEvaluation) => {
    setOverrideId(item.id);
    setOverrideScore(
      item.suggestedScore !== null && item.suggestedScore !== undefined
        ? String(item.suggestedScore)
        : "",
    );
    setOverrideFeedback(item.feedback ?? "");
  };

  const handleReview = (
    item: AiEvaluation,
    status: Exclude<AiEvaluationStatus, "PENDING">,
  ) => {
    const scoreNum =
      status === "OVERRIDDEN" && overrideScore.trim() !== ""
        ? Number(overrideScore)
        : undefined;

    reviewMutation.mutate(
      {
        evaluationId: item.id,
        payload: {
          status,
          ...(scoreNum !== undefined && Number.isFinite(scoreNum)
            ? { finalScore: scoreNum }
            : {}),
          ...(status === "OVERRIDDEN" && overrideFeedback.trim()
            ? { feedback: overrideFeedback.trim() }
            : {}),
        },
      },
      {
        onSuccess: () => {
          setOverrideId(null);
          setOverrideScore("");
          setOverrideFeedback("");
        },
      },
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {AI_FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => {
              setStatusFilter(opt.value);
              setPage(1);
            }}
            className={cn(
              "cursor-pointer rounded-full border px-3 py-1 text-[12px] font-semibold transition-colors",
              statusFilter === opt.value
                ? "border-primary bg-primary/10 text-primary"
                : "border-border bg-card text-muted-foreground hover:bg-muted",
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {evalsQuery.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-[12px]" />
          ))}
        </div>
      ) : evalsQuery.isError ? (
        <AdminErrorState
          title="Could not load AI evaluations"
          message={getAdminApiError(
            evalsQuery.error,
            "Unable to retrieve AI evaluations right now.",
          )}
          endpoint="GET /api/v1/ai/evaluations"
          onRetry={() => evalsQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <AdminEmptyState
          icon={<Sparkles className="size-5" />}
          title="No AI evaluations found"
          description={
            statusFilter === "PENDING"
              ? "There are no pending AI evaluations awaiting your review."
              : "No AI evaluations match the selected status filter."
          }
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const isOverriding = overrideId === item.id;
            return (
              <div
                key={item.id}
                className="space-y-3 rounded-[12px] border border-border bg-card p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-[14px] font-semibold text-foreground">
                      {item.student?.name || "Student"}
                      {item.student?.email ? (
                        <span className="ml-2 font-mono text-[11px] font-normal text-muted-foreground">
                          {item.student.email}
                        </span>
                      ) : null}
                    </p>
                    <p className="text-[12.5px] text-muted-foreground">
                      {item.assignmentTitle ||
                        item.quizTitle ||
                        `Evaluation ${item.id.slice(0, 8)}`}
                      {item.courseTitle ? ` · ${item.courseTitle}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-border bg-muted px-2.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">
                      Score: {item.suggestedScore ?? "—"}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold",
                        item.status === "PENDING"
                          ? "bg-warning/15 text-warning"
                          : item.status === "REJECTED"
                            ? "bg-destructive/15 text-destructive"
                            : "bg-success/15 text-success",
                      )}
                    >
                      {item.status}
                    </span>
                  </div>
                </div>

                {item.feedback ? (
                  <p className="rounded-[8px] border border-border bg-muted/40 p-3 text-[12.5px] leading-relaxed whitespace-pre-wrap text-foreground">
                    {item.feedback}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                  <span className="font-mono">
                    {item.modelName ? `${item.modelName} · ` : ""}
                    {item.createdAt ? formatRelativeTime(item.createdAt) : "—"}
                  </span>
                </div>

                {item.status === "PENDING" ? (
                  isOverriding ? (
                    <div className="space-y-2.5 rounded-[8px] border border-border bg-muted/20 p-3">
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[140px_minmax(0,1fr)]">
                        <div className="space-y-1">
                          <Label
                            htmlFor={`q-override-score-${item.id}`}
                            className="text-[11.5px] font-semibold"
                          >
                            Final Score
                          </Label>
                          <Input
                            id={`q-override-score-${item.id}`}
                            type="number"
                            min="0"
                            step="0.5"
                            value={overrideScore}
                            onChange={(e) => setOverrideScore(e.target.value)}
                            className="h-8 rounded-[7px] bg-background font-mono text-[12.5px]"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label
                            htmlFor={`q-override-fb-${item.id}`}
                            className="text-[11.5px] font-semibold"
                          >
                            Feedback
                          </Label>
                          <Textarea
                            id={`q-override-fb-${item.id}`}
                            rows={2}
                            maxLength={5000}
                            value={overrideFeedback}
                            onChange={(e) => setOverrideFeedback(e.target.value)}
                            className="rounded-[7px] bg-background text-[12.5px]"
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={reviewMutation.isPending}
                          onClick={() => handleReview(item, "OVERRIDDEN")}
                          className="h-8 rounded-[7px] text-[12px] font-semibold"
                        >
                          {reviewMutation.isPending
                            ? "Saving..."
                            : "Save Override & Publish"}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setOverrideId(null)}
                          className="h-8 text-[12px]"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        disabled={reviewMutation.isPending}
                        onClick={() => handleReview(item, "APPROVED")}
                        className="h-8 rounded-[7px] text-[12px] font-semibold"
                      >
                        <Check className="size-3.5" />
                        <span>Approve &amp; Publish</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={reviewMutation.isPending}
                        onClick={() => handleOpenOverride(item)}
                        className="h-8 rounded-[7px] text-[12px] font-semibold"
                      >
                        Override
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={reviewMutation.isPending}
                        onClick={() => handleReview(item, "REJECTED")}
                        className="h-8 rounded-[7px] text-[12px] font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        <X className="size-3.5" />
                        <span>Reject</span>
                      </Button>
                    </div>
                  )
                ) : null}
              </div>
            );
          })}

          {totalPages > 1 ? (
            <div className="overflow-hidden rounded-[12px] border border-border bg-card">
              <AdminPagination
                page={page}
                limit={limit}
                total={total}
                totalPages={totalPages}
                itemLabel="evaluations"
                onPageChange={setPage}
                onLimitChange={(next) => {
                  setLimit(next);
                  setPage(1);
                }}
              />
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

export function InstructorGradingClient() {
  const [activeTab, setActiveTab] = useState<QueueTab>("assignments");
  const [subPage, setSubPage] = useState(1);
  const [subLimit, setSubLimit] = useState(10);
  const [quizPage, setQuizPage] = useState(1);
  const [quizLimit, setQuizLimit] = useState(10);
  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);
  const [selectedAttemptId, setSelectedAttemptId] = useState<string | null>(null);
  const [recentGrades, setRecentGrades] = useState<RecentGradedItem[]>([]);

  const subsQuery = usePendingSubmissions({ page: subPage, limit: subLimit });
  const quizzesQuery = usePendingQuizAttempts({
    page: quizPage,
    limit: quizLimit,
  });
  const pendingAiCountQuery = useInstructorAiEvaluations({
    status: "PENDING",
    page: 1,
    limit: 1,
  });
  const publishMutation = usePublishGrade();

  const submissions = subsQuery.data?.data ?? [];
  const attempts = quizzesQuery.data?.data ?? [];
  const subTotal = subsQuery.data?.meta?.total ?? submissions.length;
  const quizTotal = quizzesQuery.data?.meta?.total ?? attempts.length;
  const aiPendingTotal = pendingAiCountQuery.data?.meta?.total ?? 0;
  const totalPending = subTotal + quizTotal;

  const activeSubmission =
    submissions.find((s) => s.id === selectedSubId) ?? submissions[0] ?? null;
  const activeAttempt =
    attempts.find((a) => a.id === selectedAttemptId) ?? attempts[0] ?? null;

  const addRecentGrade = (item: RecentGradedItem) => {
    setRecentGrades((prev) => [
      item,
      ...prev.filter((g) => g.gradeId !== item.gradeId),
    ]);
  };

  const handleToggleRecentPublish = (gradeId: string, nextPublished: boolean) => {
    publishMutation.mutate(
      { gradeId, isPublished: nextPublished },
      {
        onSuccess: () => {
          setRecentGrades((prev) =>
            prev.map((g) =>
              g.gradeId === gradeId ? { ...g, isPublished: nextPublished } : g,
            ),
          );
        },
      },
    );
  };

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-background">
      <DashboardHeader
        title="Grading Queue"
        badge={`${totalPending} pending`}
      />

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Grading queue categories"
        className="flex h-[46px] shrink-0 items-end gap-6 border-b border-border bg-card px-4 sm:px-7"
      >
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
          <span className="inline-flex items-center gap-1.5">
            <FileText className="size-3.5" />
            <span>Assignments</span>
            <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-[10.5px]">
              {subTotal}
            </span>
          </span>
          <span
            className={cn(
              "h-[2px] w-full",
              activeTab === "assignments" ? "bg-primary" : "bg-transparent",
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
          <span className="inline-flex items-center gap-1.5">
            <ClipboardCheck className="size-3.5" />
            <span>Quiz Written Answers</span>
            <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-[10.5px]">
              {quizTotal}
            </span>
          </span>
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
          aria-selected={activeTab === "ai-reviews"}
          onClick={() => setActiveTab("ai-reviews")}
          className={cn(
            "flex cursor-pointer flex-col items-center gap-[11px] pt-3 text-[13px] whitespace-nowrap transition-colors",
            activeTab === "ai-reviews"
              ? "font-semibold text-primary"
              : "font-medium text-muted-foreground hover:text-foreground",
          )}
        >
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="size-3.5" />
            <span>AI Review Queue</span>
            <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-[10.5px]">
              {aiPendingTotal}
            </span>
          </span>
          <span
            className={cn(
              "h-[2px] w-full",
              activeTab === "ai-reviews" ? "bg-primary" : "bg-transparent",
            )}
          />
        </button>
      </div>

      {/* Main Content */}
      <main className="flex flex-1 flex-col gap-6 p-4 sm:p-7">
        {activeTab === "ai-reviews" ? (
          <AiReviewQueueTab />
        ) : activeTab === "assignments" ? (
          subsQuery.isLoading ? (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
              <div className="space-y-2.5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-20 w-full rounded-[10px]" />
                ))}
              </div>
              <Skeleton className="h-80 w-full rounded-[12px]" />
            </div>
          ) : subsQuery.isError ? (
            <AdminErrorState
              title="Could not load pending submissions"
              message={getAdminApiError(
                subsQuery.error,
                "The grading endpoint may not be mounted yet or you do not have access.",
              )}
              endpoint="GET /api/v1/grades/queue/submissions"
              onRetry={() => subsQuery.refetch()}
            />
          ) : submissions.length === 0 ? (
            <AdminEmptyState
              icon={<ClipboardCheck className="size-5" />}
              title="All caught up"
              description="There are no assignment submissions waiting for grading right now."
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
              <div className="flex flex-col overflow-hidden rounded-[12px] border border-border bg-card">
                <div className="divide-y divide-border">
                  {submissions.map((sub) => {
                    const active = sub.id === activeSubmission?.id;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setSelectedSubId(sub.id)}
                        className={cn(
                          "flex w-full cursor-pointer flex-col gap-1 px-4 py-3.5 text-left transition-colors",
                          active
                            ? "bg-primary/8 ring-1 ring-inset ring-primary/30"
                            : "hover:bg-muted/50",
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[13px] font-semibold text-foreground">
                            {sub.student.name}
                          </span>
                          <span
                            className={cn(
                              "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                              sub.status === "LATE"
                                ? "bg-warning/15 text-warning"
                                : "bg-primary/12 text-primary",
                            )}
                          >
                            {sub.status}
                          </span>
                        </div>
                        <p className="truncate text-[12.5px] font-medium text-foreground/85">
                          {sub.assignment.title}
                        </p>
                        <p className="font-mono text-[10.5px] text-muted-foreground">
                          {sub.submittedAt
                            ? formatDateShort(sub.submittedAt)
                            : "—"}
                          {sub.assignment.totalMarks !== null &&
                          sub.assignment.totalMarks !== undefined
                            ? ` · ${fmtNum(sub.assignment.totalMarks)} pts`
                            : ""}
                        </p>
                      </button>
                    );
                  })}
                </div>
                {(subsQuery.data?.meta?.totalPages ?? 1) > 1 ? (
                  <AdminPagination
                    page={subPage}
                    limit={subLimit}
                    total={subTotal}
                    totalPages={subsQuery.data?.meta?.totalPages ?? 1}
                    itemLabel="submissions"
                    onPageChange={setSubPage}
                    onLimitChange={(next) => {
                      setSubLimit(next);
                      setSubPage(1);
                    }}
                  />
                ) : null}
              </div>

              {activeSubmission ? (
                <AssignmentReviewPanel
                  key={activeSubmission.id}
                  submission={activeSubmission}
                  onGraded={addRecentGrade}
                />
              ) : null}
            </div>
          )
        ) : quizzesQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
            <div className="space-y-2.5">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-20 w-full rounded-[10px]" />
              ))}
            </div>
            <Skeleton className="h-80 w-full rounded-[12px]" />
          </div>
        ) : quizzesQuery.isError ? (
          <AdminErrorState
            title="Could not load pending quiz attempts"
            message={getAdminApiError(
              quizzesQuery.error,
              "The grading endpoint may not be mounted yet or you do not have access.",
            )}
            endpoint="GET /api/v1/grades/queue/quiz-attempts"
            onRetry={() => quizzesQuery.refetch()}
          />
        ) : attempts.length === 0 ? (
          <AdminEmptyState
            icon={<ClipboardCheck className="size-5" />}
            title="No written answers pending"
            description="All submitted quiz written answers have been graded."
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
            <div className="flex flex-col overflow-hidden rounded-[12px] border border-border bg-card">
              <div className="divide-y divide-border">
                {attempts.map((att) => {
                  const active = att.id === activeAttempt?.id;
                  const ungradedCount = att.answers.filter(
                    (a) => a.marksAwarded === null || a.marksAwarded === undefined,
                  ).length;
                  return (
                    <button
                      key={att.id}
                      type="button"
                      onClick={() => setSelectedAttemptId(att.id)}
                      className={cn(
                        "flex w-full cursor-pointer flex-col gap-1 px-4 py-3.5 text-left transition-colors",
                        active
                          ? "bg-primary/8 ring-1 ring-inset ring-primary/30"
                          : "hover:bg-muted/50",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[13px] font-semibold text-foreground">
                          {att.student.name}
                        </span>
                        <span className="shrink-0 rounded-full bg-warning/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-warning">
                          {ungradedCount} left
                        </span>
                      </div>
                      <p className="truncate text-[12.5px] font-medium text-foreground/85">
                        {att.quiz.title}
                      </p>
                      <p className="font-mono text-[10.5px] text-muted-foreground">
                        {att.submittedAt ? formatDateShort(att.submittedAt) : "—"}
                        {att.answers.length > 0
                          ? ` · ${att.answers.length} written`
                          : ""}
                      </p>
                    </button>
                  );
                })}
              </div>
              {(quizzesQuery.data?.meta?.totalPages ?? 1) > 1 ? (
                <AdminPagination
                  page={quizPage}
                  limit={quizLimit}
                  total={quizTotal}
                  totalPages={quizzesQuery.data?.meta?.totalPages ?? 1}
                  itemLabel="attempts"
                  onPageChange={setQuizPage}
                  onLimitChange={(next) => {
                    setQuizLimit(next);
                    setQuizPage(1);
                  }}
                />
              ) : null}
            </div>

            {activeAttempt ? (
              <QuizAttemptReviewPanel
                key={activeAttempt.id}
                attempt={activeAttempt}
                onFinalized={addRecentGrade}
              />
            ) : null}
          </div>
        )}

        {/* Graded This Session */}
        {recentGrades.length > 0 ? (
          <section className="overflow-hidden rounded-[12px] border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <div>
                <h2 className="font-heading text-[14.5px] font-bold text-foreground">
                  Graded This Session
                </h2>
                <p className="text-[12px] text-muted-foreground">
                  Toggle publish visibility for grades you just finalized.
                </p>
              </div>
              <span className="rounded-full bg-muted px-2.5 py-0.5 font-mono text-[11px] font-semibold">
                {recentGrades.length}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-border bg-muted/40 text-[11.5px] font-semibold text-muted-foreground">
                  <tr>
                    <th className="px-5 py-2.5">Student</th>
                    <th className="px-5 py-2.5">Assessment</th>
                    <th className="px-5 py-2.5">Type</th>
                    <th className="px-5 py-2.5">Score</th>
                    <th className="px-5 py-2.5 text-right">Published</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {recentGrades.map((item) => (
                    <tr key={item.gradeId} className="hover:bg-muted/30">
                      <td className="px-5 py-3 font-medium text-foreground">
                        {item.studentName}
                      </td>
                      <td className="px-5 py-3 text-foreground/90">
                        {item.assessmentTitle}
                      </td>
                      <td className="px-5 py-3">
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[10.5px] font-semibold text-muted-foreground">
                          {item.type === "QUIZ" ? "Quiz" : "Assignment"}
                        </span>
                      </td>
                      <td className="px-5 py-3 font-mono text-[12.5px]">
                        {fmtNum(item.marksObtained)}
                        {item.maxMarks !== null
                          ? ` / ${fmtNum(item.maxMarks)}`
                          : " pts"}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <span
                            className={cn(
                              "text-[11.5px] font-semibold",
                              item.isPublished
                                ? "text-success"
                                : "text-muted-foreground",
                            )}
                          >
                            {item.isPublished ? "Published" : "Draft"}
                          </span>
                          <AdminSwitch
                            checked={item.isPublished}
                            disabled={publishMutation.isPending}
                            onCheckedChange={(checked) =>
                              handleToggleRecentPublish(item.gradeId, checked)
                            }
                            ariaLabel={`Toggle publish for ${item.assessmentTitle}`}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}
      </main>
    </div>
  );
}
