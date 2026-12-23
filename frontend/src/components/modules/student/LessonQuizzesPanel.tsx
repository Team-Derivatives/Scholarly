"use client";

import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Hourglass,
  Play,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AdminErrorState } from "@/components/admin/AdminStateViews";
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
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { getQuizById } from "@/api/quiz.api";
import { getAdminApiError } from "@/hooks/admin.hooks";
import {
  useLessonQuizzes,
  useStartQuizAttempt,
  useSubmitQuizAttempt,
} from "@/hooks/quiz.hooks";
import { formatDateShort } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type {
  QuestionType,
  QuizAttemptRecord,
  QuizDetail,
  QuizQuestion,
  SubmitQuizAnswerInput,
  SubmitQuizAttemptResult,
} from "@/types/quiz.types";

type PanelView = "list" | "running" | "result";

type AnswerDraft = Record<
  string,
  { selectedOptionId?: string; answerText?: string }
>;

const TYPE_LABELS: Record<QuestionType, string> = {
  MCQ: "MCQ",
  TRUE_FALSE: "True / False",
  SHORT_ANSWER: "Short Answer",
  LONG_ANSWER: "Long Answer",
};

function fmtNum(val: number | string | null | undefined): string {
  const num = Number(val ?? 0);
  if (!Number.isFinite(num)) return "0";
  return Number.isInteger(num) ? String(num) : num.toFixed(2).replace(/\.?0+$/, "");
}

function fmtCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function isObjective(type: QuestionType): boolean {
  return type === "MCQ" || type === "TRUE_FALSE";
}

function isAnswered(q: QuizQuestion, draft: AnswerDraft): boolean {
  const entry = draft[q.id];
  if (!entry) return false;
  return isObjective(q.questionType)
    ? Boolean(entry.selectedOptionId)
    : Boolean(entry.answerText?.trim());
}

function buildAnswersPayload(
  questions: QuizQuestion[],
  draft: AnswerDraft,
): SubmitQuizAnswerInput[] {
  const out: SubmitQuizAnswerInput[] = [];
  for (const q of questions) {
    const entry = draft[q.id];
    if (!entry) continue;
    if (isObjective(q.questionType) && entry.selectedOptionId) {
      out.push({ questionId: q.id, selectedOptionId: entry.selectedOptionId });
    } else if (!isObjective(q.questionType) && entry.answerText?.trim()) {
      out.push({ questionId: q.id, answerText: entry.answerText.trim() });
    }
  }
  return out;
}

function getTimerBounds(startedAt: string | null | undefined, timeLimitMin?: number | null) {
  if (!timeLimitMin) return { deadlineMs: null, secondsLeft: null };
  const now = Date.now();
  const startMs = startedAt ? new Date(startedAt).getTime() : now;
  const deadlineMs = startMs + timeLimitMin * 60_000;
  return {
    deadlineMs,
    secondsLeft: Math.max(0, Math.ceil((deadlineMs - now) / 1000)),
  };
}

export function LessonQuizzesPanel({ lessonId }: { lessonId: string }) {
  const quizzesQuery = useLessonQuizzes(lessonId);
  const startMutation = useStartQuizAttempt();
  const submitMutation = useSubmitQuizAttempt();

  const [view, setView] = useState<PanelView>("list");
  const [startingQuizId, setStartingQuizId] = useState<string | null>(null);
  const [activeQuiz, setActiveQuiz] = useState<QuizDetail | null>(null);
  const [attempt, setAttempt] = useState<QuizAttemptRecord | null>(null);
  const [answers, setAnswers] = useState<AnswerDraft>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deadlineMs, setDeadlineMs] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [expiredMessage, setExpiredMessage] = useState<string | null>(null);
  const [result, setResult] = useState<SubmitQuizAttemptResult | null>(null);

  const answersRef = useRef<AnswerDraft>({});
  const autoSubmittedRef = useRef(false);
  const submitQuizRef = useRef<(isAuto: boolean) => void>(() => {});

  const questions = useMemo(() => activeQuiz?.questions ?? [], [activeQuiz]);

  const resetToList = () => {
    setView("list");
    setActiveQuiz(null);
    setAttempt(null);
    setAnswers({});
    answersRef.current = {};
    setCurrentIdx(0);
    setConfirmOpen(false);
    setDeadlineMs(null);
    setSecondsLeft(null);
    setExpiredMessage(null);
    setResult(null);
    autoSubmittedRef.current = false;
  };

  const setAnswer = (
    questionId: string,
    patch: { selectedOptionId?: string; answerText?: string },
  ) => {
    setAnswers((prev) => {
      const next = { ...prev, [questionId]: patch };
      answersRef.current = next;
      return next;
    });
  };

  const performSubmit = useCallback(
    (isAuto: boolean) => {
      if (!activeQuiz || !attempt || submitMutation.isPending) return;
      const payloadAnswers = buildAnswersPayload(questions, answersRef.current);

      if (payloadAnswers.length === 0) {
        if (isAuto) {
          setExpiredMessage(
            "Time expired before any answers were recorded. You can return and start a new attempt.",
          );
        } else {
          toast.error("No Answers Selected", {
            description: "Answer at least one question before submitting.",
          });
        }
        return;
      }

      setConfirmOpen(false);
      submitMutation.mutate(
        { attemptId: attempt.id, payload: { answers: payloadAnswers } },
        {
          onSuccess: (res) => {
            if (res.data) {
              setResult(res.data);
              setDeadlineMs(null);
              setSecondsLeft(null);
              setView("result");
            }
          },
          onError: (err) => {
            if (isAuto) {
              setExpiredMessage(
                getAdminApiError(
                  err,
                  "Time limit expired before your quiz could be submitted.",
                ),
              );
            }
          },
        },
      );
    },
    [activeQuiz, attempt, questions, submitMutation],
  );

  useEffect(() => {
    submitQuizRef.current = performSubmit;
  }, [performSubmit]);

  useEffect(() => {
    if (view !== "running" || deadlineMs === null || expiredMessage) return;

    const timer = window.setInterval(() => {
      const remaining = Math.ceil((deadlineMs - Date.now()) / 1000);
      if (remaining <= 0) {
        setSecondsLeft(0);
        window.clearInterval(timer);
        if (!autoSubmittedRef.current) {
          autoSubmittedRef.current = true;
          submitQuizRef.current(true);
        }
      } else {
        setSecondsLeft(remaining);
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [view, deadlineMs, expiredMessage]);

  const handleStartQuiz = async (quizId: string) => {
    setStartingQuizId(quizId);
    try {
      const detailRes = await getQuizById(quizId);
      const detail = detailRes.data;
      if (!detail || !detail.questions?.length) {
        toast.error("Cannot Start Quiz", {
          description: "This quiz has no questions yet.",
        });
        return;
      }

      const sorted: QuizDetail = {
        ...detail,
        questions: [...detail.questions].sort(
          (a, b) =>
            (a.orderIndex ?? Number.MAX_SAFE_INTEGER) -
            (b.orderIndex ?? Number.MAX_SAFE_INTEGER),
        ),
      };

      const attemptRes = await startMutation.mutateAsync(quizId);
      const started = attemptRes.data;
      if (!started) return;

      const timerBounds = getTimerBounds(started.startedAt, sorted.timeLimit);

      autoSubmittedRef.current = false;
      answersRef.current = {};
      setAnswers({});
      setCurrentIdx(0);
      setExpiredMessage(null);
      setResult(null);
      setActiveQuiz(sorted);
      setAttempt(started);
      setDeadlineMs(timerBounds.deadlineMs);
      setSecondsLeft(timerBounds.secondsLeft);
      setView("running");
    } catch (err) {
      // startMutation already toasts; handle getQuizById errors here
      if (!startMutation.isError) {
        toast.error("Could Not Load Quiz", {
          description: getAdminApiError(err, "Try again in a moment."),
        });
      }
    } finally {
      setStartingQuizId(null);
    }
  };

  // ---- List View ----
  if (view === "list") {
    if (quizzesQuery.isLoading) {
      return (
        <div className="space-y-3 rounded-[12px] border border-border bg-background/60 p-5">
          <Skeleton className="h-20 w-full rounded-[10px]" />
          <Skeleton className="h-20 w-full rounded-[10px]" />
        </div>
      );
    }

    if (quizzesQuery.isError) {
      return (
        <AdminErrorState
          title="Could not load lesson quizzes"
          message={getAdminApiError(
            quizzesQuery.error,
            "Quizzes are currently unavailable for this lesson.",
          )}
          endpoint={`GET /api/v1/quizzes/lesson/${lessonId}`}
          onRetry={() => quizzesQuery.refetch()}
        />
      );
    }

    const quizzes = quizzesQuery.data?.data ?? [];
    if (quizzes.length === 0) {
      return (
        <div className="flex flex-col items-center gap-2 rounded-[12px] border border-border bg-background/60 px-6 py-10 text-center">
          <div className="flex size-10 items-center justify-center rounded-[10px] bg-primary/10 text-primary">
            <ClipboardList className="size-4" />
          </div>
          <p className="font-heading text-[14px] font-semibold text-foreground">
            No quizzes for this lesson yet
          </p>
          <p className="max-w-sm text-[12.5px] text-muted-foreground">
            Your instructor hasn&apos;t added any quizzes to this lesson.
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-3 rounded-[12px] border border-border bg-background/60 p-4 sm:p-5">
        {quizzes.map((quiz) => {
          const qCount = quiz._count?.questions ?? 0;
          const isStarting = startingQuizId === quiz.id;
          return (
            <div
              key={quiz.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-[10px] border border-border bg-card p-4"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <h3 className="font-heading text-[15px] font-bold text-foreground">
                  {quiz.title}
                </h3>
                {quiz.description ? (
                  <p className="line-clamp-2 text-[12.5px] text-muted-foreground">
                    {quiz.description}
                  </p>
                ) : null}
                <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-[11px] text-muted-foreground">
                  <span>
                    {qCount} question{qCount === 1 ? "" : "s"}
                  </span>
                  {quiz.totalMarks !== null && quiz.totalMarks !== undefined ? (
                    <span>· {fmtNum(quiz.totalMarks)} pts</span>
                  ) : null}
                  {quiz.passingMarks !== null &&
                  quiz.passingMarks !== undefined ? (
                    <span>· Pass: {fmtNum(quiz.passingMarks)}</span>
                  ) : null}
                  <span className="inline-flex items-center gap-1">
                    · <Clock className="size-3" />
                    {quiz.timeLimit ? `${quiz.timeLimit} min` : "Untimed"}
                  </span>
                </div>
              </div>

              <Button
                type="button"
                size="sm"
                disabled={qCount === 0 || startingQuizId !== null}
                onClick={() => handleStartQuiz(quiz.id)}
                className="h-9 shrink-0 rounded-[8px] bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-primary/90"
              >
                <Play className="size-3.5" />
                <span>
                  {isStarting
                    ? "Starting..."
                    : qCount === 0
                      ? "No Questions"
                      : "Start Quiz"}
                </span>
              </Button>
            </div>
          );
        })}
      </div>
    );
  }

  // ---- Result View ----
  if (view === "result" && activeQuiz && result) {
    const score = Number(result.attempt.score ?? 0);
    const questionsSum = questions.reduce(
      (sum, q) => sum + (Number.isFinite(Number(q.marks)) ? Number(q.marks) : 0),
      0,
    );
    const maxMarks =
      activeQuiz.totalMarks !== null && activeQuiz.totalMarks !== undefined
        ? Number(activeQuiz.totalMarks)
        : questionsSum;
    const hasPassing =
      activeQuiz.passingMarks !== null && activeQuiz.passingMarks !== undefined;
    const passed = hasPassing ? score >= Number(activeQuiz.passingMarks) : null;

    return (
      <div className="space-y-5 rounded-[12px] border border-border bg-background/60 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-1">
            <h3 className="font-heading text-[18px] font-bold text-foreground">
              {activeQuiz.title}
            </h3>
            <p className="text-[13px] text-muted-foreground">{result.message}</p>
            {result.attempt.submittedAt ? (
              <p className="font-mono text-[11px] text-muted-foreground">
                Submitted {formatDateShort(result.attempt.submittedAt)}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col items-end gap-2">
            {result.autoGraded ? (
              passed === true ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-success/12 px-3 py-1 text-[12px] font-semibold text-success">
                  <CheckCircle2 className="size-3.5" />
                  Passed
                </span>
              ) : passed === false ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-destructive/12 px-3 py-1 text-[12px] font-semibold text-destructive">
                  <XCircle className="size-3.5" />
                  Did Not Pass
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-success/12 px-3 py-1 text-[12px] font-semibold text-success">
                  <CheckCircle2 className="size-3.5" />
                  Auto-Graded
                </span>
              )
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-warning/15 px-3 py-1 text-[12px] font-semibold text-warning">
                <Hourglass className="size-3.5" />
                Pending Manual Review
              </span>
            )}

            <p className="font-mono text-[20px] font-bold text-foreground tabular-nums">
              {fmtNum(score)}
              <span className="text-[13px] font-medium text-muted-foreground">
                {" "}
                / {fmtNum(maxMarks)} pts
              </span>
            </p>
            {!result.autoGraded ? (
              <p className="text-[11px] text-muted-foreground">
                Objective score so far — final grade after review.
              </p>
            ) : null}
          </div>
        </div>

        {/* Answer Recap */}
        <div className="space-y-2.5">
          <p className="text-[12px] font-semibold text-muted-foreground">
            Your Submitted Answers
          </p>
          {questions.map((q, idx) => {
            const entry = answers[q.id];
            const objective = isObjective(q.questionType);
            const chosenOption = objective
              ? q.options.find((o) => o.id === entry?.selectedOptionId)
              : undefined;
            const responseText = objective
              ? chosenOption?.optionText
              : entry?.answerText?.trim();

            return (
              <div
                key={q.id}
                className="space-y-1.5 rounded-[9px] border border-border bg-card p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10.5px] font-semibold">
                      Q{idx + 1}
                    </span>
                    <span className="text-[11px] font-medium text-muted-foreground">
                      {TYPE_LABELS[q.questionType]} · {fmtNum(q.marks)} pts
                    </span>
                  </div>
                  {!objective ? (
                    <span className="rounded-full bg-warning/12 px-2 py-0.5 text-[10.5px] font-semibold text-warning">
                      Pending manual grading
                    </span>
                  ) : null}
                </div>
                <p className="text-[13px] font-medium text-foreground">
                  {q.questionText}
                </p>
                <p
                  className={cn(
                    "text-[12.5px]",
                    responseText
                      ? "text-foreground/85"
                      : "text-muted-foreground italic",
                  )}
                >
                  {responseText || "(Not answered)"}
                </p>
              </div>
            );
          })}
        </div>

        <div className="flex justify-end border-t border-border pt-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={resetToList}
            className="h-9 rounded-[8px] px-4 text-[12.5px] font-semibold"
          >
            Back to Lesson Quizzes
          </Button>
        </div>
      </div>
    );
  }

  // ---- Runner View ----
  if (!activeQuiz || questions.length === 0) return null;

  if (expiredMessage) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-[12px] border border-destructive/30 bg-destructive/5 px-6 py-10 text-center">
        <AlertCircle className="size-6 text-destructive" />
        <p className="font-heading text-[16px] font-bold text-foreground">
          Time Expired
        </p>
        <p className="max-w-md text-[13px] text-muted-foreground">
          {expiredMessage}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={resetToList}
          className="mt-1 h-9 rounded-[8px] px-4 text-[12.5px] font-semibold"
        >
          Back to Lesson Quizzes
        </Button>
      </div>
    );
  }

  const currentQ = questions[currentIdx] ?? questions[0];
  const answeredCount = questions.filter((q) => isAnswered(q, answers)).length;
  const unansweredCount = questions.length - answeredCount;
  const urgentTimer = secondsLeft !== null && secondsLeft < 60;
  const currentEntry = answers[currentQ.id];
  const isLast = currentIdx === questions.length - 1;

  return (
    <>
      <div className="space-y-5 rounded-[12px] border border-border bg-background/60 p-4 sm:p-6">
        {/* Runner Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="min-w-0 space-y-0.5">
            <h3 className="truncate font-heading text-[17px] font-bold text-foreground">
              {activeQuiz.title}
            </h3>
            <p className="font-mono text-[11.5px] text-muted-foreground tabular-nums">
              {answeredCount} / {questions.length} answered
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {secondsLeft !== null ? (
              <span
                aria-live="polite"
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[12.5px] font-bold tabular-nums",
                  urgentTimer
                    ? "border-destructive/40 bg-destructive/12 text-destructive"
                    : "border-border bg-card text-foreground",
                )}
              >
                <Clock className="size-3.5" />
                {fmtCountdown(secondsLeft)}
              </span>
            ) : null}

            <Button
              type="button"
              size="sm"
              disabled={submitMutation.isPending}
              onClick={() => setConfirmOpen(true)}
              className="h-9 rounded-[8px] bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-primary/90"
            >
              {submitMutation.isPending ? "Submitting..." : "Submit Quiz"}
            </Button>
          </div>
        </div>

        {/* Question Navigator Strip */}
        <div
          role="navigation"
          aria-label="Question navigator"
          className="flex flex-wrap items-center gap-1.5"
        >
          {questions.map((q, idx) => {
            const done = isAnswered(q, answers);
            const active = idx === currentIdx;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                aria-current={active ? "step" : undefined}
                aria-label={`Question ${idx + 1}${done ? " (answered)" : " (unanswered)"}`}
                className={cn(
                  "flex size-8 cursor-pointer items-center justify-center rounded-[7px] border font-mono text-[12px] font-semibold transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : done
                      ? "border-success/40 bg-success/12 text-success hover:bg-success/20"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        {/* Active Question Card */}
        <div className="space-y-4 rounded-[10px] border border-border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[12px] font-semibold text-muted-foreground">
                Question {currentIdx + 1} of {questions.length}
              </span>
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                {TYPE_LABELS[currentQ.questionType]}
              </span>
            </div>
            <span className="rounded-full border border-border bg-background px-2.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">
              {fmtNum(currentQ.marks)} pts
            </span>
          </div>

          <p className="font-heading text-[16px] leading-snug font-semibold text-foreground">
            {currentQ.questionText}
          </p>

          {isObjective(currentQ.questionType) ? (
            <div className="space-y-2.5">
              {currentQ.options.map((opt, optIdx) => {
                const selected = currentEntry?.selectedOptionId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      setAnswer(currentQ.id, { selectedOptionId: opt.id })
                    }
                    className={cn(
                      "flex w-full cursor-pointer items-center gap-3 rounded-[9px] border px-3.5 py-3 text-left text-[13.5px] transition-colors",
                      selected
                        ? "border-primary bg-primary/8 font-medium text-foreground"
                        : "border-border bg-background/50 text-foreground/90 hover:border-primary/40 hover:bg-muted/50",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-6 shrink-0 items-center justify-center rounded-full border font-mono text-[11px] font-semibold",
                        selected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-muted-foreground",
                      )}
                    >
                      {selected ? (
                        <Check className="size-3.5" />
                      ) : (
                        String.fromCharCode(65 + optIdx)
                      )}
                    </span>
                    <span className="flex-1">{opt.optionText}</span>
                  </button>
                );
              })}
            </div>
          ) : currentQ.questionType === "SHORT_ANSWER" ? (
            <Input
              value={currentEntry?.answerText ?? ""}
              onChange={(e) =>
                setAnswer(currentQ.id, { answerText: e.target.value })
              }
              placeholder="Type your short answer..."
              className="h-10 rounded-[8px] bg-background text-[13.5px]"
            />
          ) : (
            <Textarea
              rows={6}
              value={currentEntry?.answerText ?? ""}
              onChange={(e) =>
                setAnswer(currentQ.id, { answerText: e.target.value })
              }
              placeholder="Write your response..."
              className="rounded-[8px] bg-background text-[13.5px] leading-[21px]"
            />
          )}
        </div>

        {/* Footer Prev / Next */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((prev) => Math.max(0, prev - 1))}
            className="h-9 rounded-[8px] px-3.5 text-[12.5px]"
          >
            <ChevronLeft className="size-4" />
            <span>Previous</span>
          </Button>

          {isLast ? (
            <Button
              type="button"
              size="sm"
              disabled={submitMutation.isPending}
              onClick={() => setConfirmOpen(true)}
              className="h-9 rounded-[8px] bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-primary/90"
            >
              Submit Quiz
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setCurrentIdx((prev) => Math.min(questions.length - 1, prev + 1))
              }
              className="h-9 rounded-[8px] px-3.5 text-[12.5px]"
            >
              <span>Next</span>
              <ChevronRight className="size-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Submit Confirmation Dialog */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Submit quiz?</AlertDialogTitle>
            <AlertDialogDescription>
              {answeredCount === 0
                ? "You haven't answered any questions yet. Please answer at least one question before submitting."
                : unansweredCount > 0
                  ? `You have ${unansweredCount} unanswered question${unansweredCount === 1 ? "" : "s"}. You cannot edit your answers after submitting.`
                  : "All questions are answered. Ready to submit your attempt?"}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep Working</AlertDialogCancel>
            {answeredCount > 0 ? (
              <AlertDialogAction
                onClick={() => performSubmit(false)}
                disabled={submitMutation.isPending}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {submitMutation.isPending ? "Submitting..." : "Confirm Submit"}
              </AlertDialogAction>
            ) : null}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
