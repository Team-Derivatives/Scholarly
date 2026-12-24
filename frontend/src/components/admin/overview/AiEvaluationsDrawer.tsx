"use client";

import { Check, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { AdminEmptyState, AdminErrorState } from "@/components/admin/AdminStateViews";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  getAdminApiError,
  useAiEvaluations,
  useReviewAiEvaluation,
} from "@/hooks/admin.hooks";
import { formatRelativeTime } from "@/lib/adminUtils";
import type { AiEvaluation } from "@/types/admin.types";

interface AiEvaluationsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AiEvaluationsDrawer({
  open,
  onOpenChange,
}: AiEvaluationsDrawerProps) {
  const { data, isLoading, isError, error, refetch } = useAiEvaluations(
    { status: "PENDING", page: 1, limit: 20 },
    open,
  );
  const reviewMutation = useReviewAiEvaluation();

  const [overrideId, setOverrideId] = useState<string | null>(null);
  const [overrideScore, setOverrideScore] = useState("");
  const [overrideFeedback, setOverrideFeedback] = useState("");

  const evaluations: AiEvaluation[] = Array.isArray(data?.data) ? data.data : [];

  const handleOpenOverride = (item: AiEvaluation) => {
    setOverrideId(item.id);
    setOverrideScore(
      item.suggestedScore !== undefined && item.suggestedScore !== null
        ? String(item.suggestedScore)
        : "",
    );
    setOverrideFeedback(item.feedback ?? "");
  };

  const handleSubmitReview = (
    evaluationId: string,
    status: "APPROVED" | "REJECTED" | "OVERRIDDEN",
  ) => {
    const scoreNum =
      status === "OVERRIDDEN" && overrideScore !== ""
        ? Number(overrideScore)
        : undefined;

    reviewMutation.mutate(
      {
        evaluationId,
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
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-[460px] p-0 gap-0">
        <SheetHeader className="border-b border-border px-5 py-4">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-primary" />
            <SheetTitle>AI Evaluations Queue</SheetTitle>
          </div>
          <SheetDescription>
            Pending AI-drafted scores awaiting human approval or override.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto p-5">
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <Skeleton key={idx} className="h-32 w-full rounded-[12px]" />
              ))}
            </div>
          ) : isError ? (
            <AdminErrorState
              title="AI evaluations unavailable"
              message={getAdminApiError(
                error,
                "Could not load pending AI evaluations from the server.",
              )}
              endpoint="GET /api/v1/ai/evaluations?status=PENDING"
              onRetry={() => refetch()}
            />
          ) : evaluations.length === 0 ? (
            <AdminEmptyState
              icon={<Sparkles className="size-5" />}
              title="Queue is clear"
              description="There are no pending AI evaluations requiring admin review right now."
            />
          ) : (
            <div className="space-y-3">
              {evaluations.map((item) => {
                const isOverriding = overrideId === item.id;
                return (
                  <div
                    key={item.id}
                    className="rounded-[12px] border border-border bg-card p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[13.5px] font-semibold text-foreground">
                          {item.student?.name || "Student Submission"}
                        </p>
                        <p className="truncate text-[12px] text-muted-foreground">
                          {item.assignmentTitle ||
                            item.quizTitle ||
                            item.courseTitle ||
                            `Evaluation ${item.id.slice(0, 8)}`}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full border border-warning/30 bg-warning/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-warning">
                        Score: {item.suggestedScore ?? "—"}
                      </span>
                    </div>

                    {item.feedback ? (
                      <p className="rounded-[8px] border border-border bg-muted/50 px-3 py-2 text-[12px] leading-relaxed text-foreground">
                        {item.feedback}
                      </p>
                    ) : null}

                    <p className="font-mono text-[10.5px] text-muted-foreground">
                      Created {formatRelativeTime(item.createdAt)}
                    </p>

                    {isOverriding ? (
                      <div className="space-y-2.5 border-t border-border pt-3">
                        <div className="space-y-1">
                          <Label
                            htmlFor={`score-${item.id}`}
                            className="text-[12px]"
                          >
                            Final score
                          </Label>
                          <Input
                            id={`score-${item.id}`}
                            type="number"
                            min={0}
                            step="0.5"
                            value={overrideScore}
                            onChange={(e) => setOverrideScore(e.target.value)}
                            placeholder="Enter override score"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label
                            htmlFor={`fb-${item.id}`}
                            className="text-[12px]"
                          >
                            Override feedback
                          </Label>
                          <Textarea
                            id={`fb-${item.id}`}
                            rows={2}
                            value={overrideFeedback}
                            onChange={(e) => setOverrideFeedback(e.target.value)}
                            placeholder="Explain score adjustment..."
                          />
                        </div>
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setOverrideId(null)}
                          >
                            Cancel
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            disabled={reviewMutation.isPending}
                            onClick={() =>
                              handleSubmitReview(item.id, "OVERRIDDEN")
                            }
                          >
                            Save Override
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                        <Button
                          type="button"
                          size="sm"
                          disabled={reviewMutation.isPending}
                          onClick={() => handleSubmitReview(item.id, "APPROVED")}
                        >
                          <Check className="size-3.5" />
                          <span>Approve</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={reviewMutation.isPending}
                          onClick={() => handleOpenOverride(item)}
                        >
                          Override
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="ml-auto text-destructive hover:bg-destructive/10 hover:text-destructive"
                          disabled={reviewMutation.isPending}
                          onClick={() => handleSubmitReview(item.id, "REJECTED")}
                        >
                          <X className="size-3.5" />
                          <span>Reject</span>
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
