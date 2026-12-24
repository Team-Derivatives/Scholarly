"use client";

import { Check, CheckCircle2, RefreshCw, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  useCreateAiEvaluation,
  useInstructorAiEvaluations,
  useReviewInstructorAiEvaluation,
} from "@/hooks/ai.hooks";
import { formatRelativeTime } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type { AiEvaluation, AiEvaluationStatus } from "@/types/ai.types";

interface AiEvaluationCardProps {
  submissionId?: string;
  attemptId?: string;
  maxMarks?: number | null;
  onReviewed?: (result: {
    evaluationId: string;
    status: Exclude<AiEvaluationStatus, "PENDING">;
    finalScore: number | null;
  }) => void;
}

function fmtScore(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  const num = Number(value);
  if (!Number.isFinite(num)) return "—";
  return Number.isInteger(num) ? String(num) : num.toFixed(2).replace(/\.?0+$/, "");
}

export function AiEvaluationCard({
  submissionId,
  attemptId,
  maxMarks = null,
  onReviewed,
}: AiEvaluationCardProps) {
  const enabled = Boolean(submissionId || attemptId);
  const evalQuery = useInstructorAiEvaluations(
    { submissionId, attemptId, page: 1, limit: 1 },
    enabled,
  );
  const createMutation = useCreateAiEvaluation();
  const reviewMutation = useReviewInstructorAiEvaluation();

  const [rubric, setRubric] = useState("");
  const [forceRegenerate, setForceRegenerate] = useState(false);
  const [isOverriding, setIsOverriding] = useState(false);
  const [overrideScore, setOverrideScore] = useState("");
  const [overrideFeedback, setOverrideFeedback] = useState("");

  const evaluation: AiEvaluation | null = evalQuery.data?.data?.[0] ?? null;
  const showGenerator =
    !evaluation ||
    forceRegenerate ||
    (evaluation.status === "REJECTED" && !isOverriding);

  const handleGenerate = () => {
    createMutation.mutate(
      {
        ...(submissionId ? { submissionId } : {}),
        ...(attemptId ? { attemptId } : {}),
        ...(rubric.trim() ? { rubric: rubric.trim() } : {}),
        ...(maxMarks !== null && maxMarks > 0 ? { maxScore: maxMarks } : {}),
      },
      {
        onSuccess: () => {
          setForceRegenerate(false);
          setIsOverriding(false);
        },
      },
    );
  };

  const handleOpenOverride = (item: AiEvaluation) => {
    setOverrideScore(
      item.suggestedScore !== null && item.suggestedScore !== undefined
        ? String(item.suggestedScore)
        : "",
    );
    setOverrideFeedback(item.feedback ?? "");
    setIsOverriding(true);
  };

  const handleReview = (
    item: AiEvaluation,
    status: Exclude<AiEvaluationStatus, "PENDING">,
  ) => {
    const parsedScore =
      status === "OVERRIDDEN" && overrideScore.trim() !== ""
        ? Number(overrideScore)
        : undefined;
    const finalScore =
      parsedScore !== undefined && Number.isFinite(parsedScore)
        ? parsedScore
        : undefined;

    reviewMutation.mutate(
      {
        evaluationId: item.id,
        payload: {
          status,
          ...(finalScore !== undefined ? { finalScore } : {}),
          ...(status === "OVERRIDDEN" && overrideFeedback.trim()
            ? { feedback: overrideFeedback.trim() }
            : {}),
        },
      },
      {
        onSuccess: (res) => {
          setIsOverriding(false);
          const resolvedScore =
            finalScore ??
            (res.data?.suggestedScore !== null &&
            res.data?.suggestedScore !== undefined
              ? Number(res.data.suggestedScore)
              : item.suggestedScore ?? null);
          onReviewed?.({
            evaluationId: item.id,
            status,
            finalScore: resolvedScore,
          });
        },
      },
    );
  };

  return (
    <div className="space-y-3 rounded-[10px] border border-primary/25 bg-primary/[0.03] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-primary" />
          <h3 className="font-heading text-[13.5px] font-bold text-foreground">
            AI Evaluation Assist
          </h3>
          {evaluation?.modelName ? (
            <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
              {evaluation.modelName}
            </span>
          ) : null}
        </div>

        {evaluation ? (
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[10.5px] font-semibold",
              evaluation.status === "PENDING"
                ? "bg-warning/15 text-warning"
                : evaluation.status === "REJECTED"
                  ? "bg-destructive/15 text-destructive"
                  : "bg-success/15 text-success",
            )}
          >
            {evaluation.status}
          </span>
        ) : null}
      </div>

      {evalQuery.isLoading ? (
        <Skeleton className="h-16 w-full rounded-[8px]" />
      ) : showGenerator ? (
        <div className="space-y-2.5">
          {evaluation?.status === "REJECTED" ? (
            <p className="text-[12px] text-muted-foreground">
              Previous AI draft was rejected. You can generate a fresh draft with an optional rubric below.
            </p>
          ) : null}
          <div className="space-y-1">
            <Label
              htmlFor={`ai-rubric-${submissionId ?? attemptId ?? "item"}`}
              className="text-[11.5px] font-medium text-muted-foreground"
            >
              Rubric <span className="font-normal">(optional)</span>
            </Label>
            <Textarea
              id={`ai-rubric-${submissionId ?? attemptId ?? "item"}`}
              rows={2}
              maxLength={4000}
              value={rubric}
              onChange={(e) => setRubric(e.target.value)}
              placeholder="e.g. Check correctness, edge cases, and explanation clarity..."
              className="rounded-[8px] bg-background text-[12.5px]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={createMutation.isPending}
              onClick={handleGenerate}
              className="h-8 rounded-[7px] border-primary/40 bg-card text-[12px] font-semibold text-primary hover:bg-primary/10"
            >
              {createMutation.isPending ? (
                <RefreshCw className="size-3.5 animate-spin" />
              ) : (
                <Sparkles className="size-3.5" />
              )}
              <span>
                {createMutation.isPending ? "Generating..." : "Generate AI Draft"}
              </span>
            </Button>
            {forceRegenerate ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setForceRegenerate(false)}
                className="h-8 text-[12px]"
              >
                Cancel
              </Button>
            ) : null}
          </div>
        </div>
      ) : evaluation ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-border bg-card px-3 py-2">
            <span className="text-[12px] font-medium text-muted-foreground">
              {evaluation.status === "PENDING" ? "Suggested Score" : "Final Score"}
            </span>
            <span className="font-mono text-[13.5px] font-bold text-foreground">
              {fmtScore(evaluation.suggestedScore)}
              {maxMarks !== null ? ` / ${fmtScore(maxMarks)}` : " pts"}
            </span>
          </div>

          {evaluation.feedback ? (
            <p className="rounded-[8px] border border-border bg-card p-3 text-[12.5px] leading-relaxed whitespace-pre-wrap text-foreground">
              {evaluation.feedback}
            </p>
          ) : null}

          {evaluation.status === "PENDING" ? (
            isOverriding ? (
              <div className="space-y-2.5 rounded-[8px] border border-border bg-card p-3">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[130px_minmax(0,1fr)]">
                  <div className="space-y-1">
                    <Label
                      htmlFor={`override-score-${evaluation.id}`}
                      className="text-[11.5px] font-semibold"
                    >
                      Final Score
                    </Label>
                    <Input
                      id={`override-score-${evaluation.id}`}
                      type="number"
                      min="0"
                      max={maxMarks ?? undefined}
                      step="0.5"
                      value={overrideScore}
                      onChange={(e) => setOverrideScore(e.target.value)}
                      className="h-8 rounded-[7px] font-mono text-[12.5px]"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label
                      htmlFor={`override-fb-${evaluation.id}`}
                      className="text-[11.5px] font-semibold"
                    >
                      Feedback
                    </Label>
                    <Textarea
                      id={`override-fb-${evaluation.id}`}
                      rows={2}
                      maxLength={5000}
                      value={overrideFeedback}
                      onChange={(e) => setOverrideFeedback(e.target.value)}
                      className="rounded-[7px] text-[12.5px]"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={reviewMutation.isPending}
                    onClick={() => handleReview(evaluation, "OVERRIDDEN")}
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
                    disabled={reviewMutation.isPending}
                    onClick={() => setIsOverriding(false)}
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
                  onClick={() => handleReview(evaluation, "APPROVED")}
                  className="h-8 rounded-[7px] text-[12px] font-semibold"
                >
                  <Check className="size-3.5" />
                  <span>Approve & Publish</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={reviewMutation.isPending}
                  onClick={() => handleOpenOverride(evaluation)}
                  className="h-8 rounded-[7px] text-[12px] font-semibold"
                >
                  Override
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={reviewMutation.isPending}
                  onClick={() => handleReview(evaluation, "REJECTED")}
                  className="h-8 rounded-[7px] text-[12px] font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <X className="size-3.5" />
                  <span>Reject</span>
                </Button>
              </div>
            )
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-muted-foreground">
              <span className="inline-flex items-center gap-1 text-success font-medium">
                <CheckCircle2 className="size-3.5" />
                Synced to student gradebook
                {evaluation.reviewedAt
                  ? ` · ${formatRelativeTime(evaluation.reviewedAt)}`
                  : ""}
              </span>
              <button
                type="button"
                onClick={() => setForceRegenerate(true)}
                className="cursor-pointer font-medium text-primary hover:underline"
              >
                Regenerate
              </button>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
