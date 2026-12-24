"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  Check,
  Copy,
  History,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { createQuiz, createQuizQuestion } from "@/api/quiz.api";
import { MarkdownContent } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { getAdminApiError } from "@/hooks/admin.hooks";
import {
  useAiGenerations,
  useCreateAiGeneration,
  useDeleteAiGeneration,
} from "@/hooks/ai.hooks";
import {
  lessonQuizzesKey,
  quizDetailKey,
  useLessonQuizzes,
} from "@/hooks/quiz.hooks";
import { formatDateShort } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type {
  AiGenerationRecord,
  AiGenerationType,
  GeneratedPracticeQuestion,
  GeneratedQuizQuestion,
} from "@/types/ai.types";

const CREATE_NEW_QUIZ_VALUE = "__new__";

const TYPE_OPTIONS: Array<{ value: AiGenerationType; label: string }> = [
  { value: "SUMMARY", label: "Summary" },
  { value: "QUIZ", label: "Quiz" },
  { value: "QUESTION", label: "Practice Q&A" },
];

export interface LessonAiGeneratorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lessonId: string;
  lessonTitle: string;
  defaultType?: AiGenerationType;
  defaultQuizId?: string | null;
  onQuizImported?: (quizId: string) => void;
}

function parseQuizQuestions(record: AiGenerationRecord | null): GeneratedQuizQuestion[] {
  if (!record || record.type !== "QUIZ") return [];
  const raw =
    record.parsedContent ??
    (() => {
      if (!record.generatedContent) return null;
      try {
        return JSON.parse(record.generatedContent);
      } catch {
        return null;
      }
    })();

  if (
    raw &&
    typeof raw === "object" &&
    "questions" in raw &&
    Array.isArray((raw as { questions?: unknown }).questions)
  ) {
    return (raw as { questions: GeneratedQuizQuestion[] }).questions;
  }
  return [];
}

function parsePracticeQuestions(
  record: AiGenerationRecord | null,
): GeneratedPracticeQuestion[] {
  if (!record || record.type !== "QUESTION") return [];
  const raw =
    record.parsedContent ??
    (() => {
      if (!record.generatedContent) return null;
      try {
        return JSON.parse(record.generatedContent);
      } catch {
        return null;
      }
    })();

  if (
    raw &&
    typeof raw === "object" &&
    "questions" in raw &&
    Array.isArray((raw as { questions?: unknown }).questions)
  ) {
    return (raw as { questions: GeneratedPracticeQuestion[] }).questions;
  }
  return [];
}

function getSummaryText(record: AiGenerationRecord | null): string {
  if (!record || record.type !== "SUMMARY") return "";
  if (typeof record.parsedContent === "string") return record.parsedContent;
  return record.generatedContent ?? "";
}

function LessonAiGeneratorBody({
  lessonId,
  lessonTitle,
  defaultType,
  defaultQuizId,
  onQuizImported,
  onClose,
}: {
  lessonId: string;
  lessonTitle: string;
  defaultType: AiGenerationType;
  defaultQuizId: string | null;
  onQuizImported?: (quizId: string) => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [modalTab, setModalTab] = useState<"generate" | "history">("generate");
  const [selectedType, setSelectedType] =
    useState<AiGenerationType>(defaultType);
  const [prompt, setPrompt] = useState("");
  const [saveSummary, setSaveSummary] = useState(true);
  const [activeRecord, setActiveRecord] = useState<AiGenerationRecord | null>(
    null,
  );
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(
    new Set(),
  );
  const [pickedQuizId, setPickedQuizId] = useState<string | null>(
    defaultQuizId,
  );
  const [newQuizTitle, setNewQuizTitle] = useState(`${lessonTitle} — AI Quiz`);
  const [isImporting, setIsImporting] = useState(false);
  const [copied, setCopied] = useState(false);

  const createGenMutation = useCreateAiGeneration();
  const deleteGenMutation = useDeleteAiGeneration(lessonId);
  const historyQuery = useAiGenerations(
    { lessonId, page: 1, limit: 20 },
    modalTab === "history",
  );
  const quizzesQuery = useLessonQuizzes(lessonId);
  const lessonQuizzes = useMemo(
    () => quizzesQuery.data?.data ?? [],
    [quizzesQuery.data?.data],
  );

  const targetQuizId =
    pickedQuizId ?? lessonQuizzes[0]?.id ?? CREATE_NEW_QUIZ_VALUE;

  const quizQuestions = useMemo(
    () => parseQuizQuestions(activeRecord),
    [activeRecord],
  );
  const practiceQuestions = useMemo(
    () => parsePracticeQuestions(activeRecord),
    [activeRecord],
  );
  const summaryText = useMemo(
    () => getSummaryText(activeRecord),
    [activeRecord],
  );

  const applyRecord = (record: AiGenerationRecord) => {
    setActiveRecord(record);
    setSelectedType(record.type);
    if (record.type === "QUIZ") {
      const qs = parseQuizQuestions(record);
      setSelectedIndices(new Set(qs.map((_, i) => i)));
    } else if (record.type === "QUESTION") {
      const qs = parsePracticeQuestions(record);
      setSelectedIndices(new Set(qs.map((_, i) => i)));
    } else {
      setSelectedIndices(new Set());
    }
  };

  const handleGenerate = () => {
    createGenMutation.mutate(
      {
        lessonId,
        type: selectedType,
        ...(prompt.trim() ? { prompt: prompt.trim() } : {}),
        ...(selectedType === "SUMMARY"
          ? { saveToLessonSummary: saveSummary }
          : {}),
      },
      {
        onSuccess: (res) => {
          if (res.data) {
            applyRecord(res.data);
          }
        },
      },
    );
  };

  const toggleIndex = (idx: number) => {
    setSelectedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy to clipboard");
    }
  };

  const handleImport = async () => {
    if (!activeRecord) return;
    const isQuiz = activeRecord.type === "QUIZ";
    const pickedQuiz = isQuiz
      ? quizQuestions.filter((_, i) => selectedIndices.has(i))
      : [];
    const pickedPractice = !isQuiz
      ? practiceQuestions.filter((_, i) => selectedIndices.has(i))
      : [];
    const totalCount = isQuiz ? pickedQuiz.length : pickedPractice.length;

    if (totalCount === 0) {
      toast.error("Select at least one question to import.");
      return;
    }

    if (targetQuizId === CREATE_NEW_QUIZ_VALUE && newQuizTitle.trim().length < 3) {
      toast.error("Enter a quiz title (at least 3 characters).");
      return;
    }

    setIsImporting(true);
    try {
      let resolvedQuizId = targetQuizId;

      if (resolvedQuizId === CREATE_NEW_QUIZ_VALUE) {
        const totalMarks = isQuiz
          ? pickedQuiz.reduce((sum, q) => sum + (Number(q.marks) || 1), 0)
          : pickedPractice.length * 2;
        const created = await createQuiz({
          lessonId,
          title: newQuizTitle.trim(),
          totalMarks,
          passingMarks: Math.max(1, Math.ceil(totalMarks * 0.6)),
        });
        if (!created.data?.id) {
          throw new Error("Quiz creation returned no ID.");
        }
        resolvedQuizId = created.data.id;
      }

      if (isQuiz) {
        for (let i = 0; i < pickedQuiz.length; i += 1) {
          const q = pickedQuiz[i];
          await createQuizQuestion(resolvedQuizId, {
            questionText: q.questionText,
            questionType: q.questionType,
            marks: Number(q.marks) > 0 ? Number(q.marks) : 1,
            orderIndex: i,
            options: q.options.map((opt) => ({
              optionText: opt.optionText,
              isCorrect: Boolean(opt.isCorrect),
            })),
          });
        }
      } else {
        for (let i = 0; i < pickedPractice.length; i += 1) {
          const q = pickedPractice[i];
          await createQuizQuestion(resolvedQuizId, {
            questionText: q.questionText,
            questionType: "SHORT_ANSWER",
            marks: 2,
            orderIndex: i,
          });
        }
      }

      queryClient.invalidateQueries({ queryKey: lessonQuizzesKey(lessonId) });
      queryClient.invalidateQueries({ queryKey: quizDetailKey(resolvedQuizId) });

      toast.success(`Imported ${totalCount} question${totalCount === 1 ? "" : "s"}`, {
        description: "Added to the selected quiz.",
      });
      onQuizImported?.(resolvedQuizId);
      onClose();
    } catch (error) {
      toast.error("Import Failed", {
        description: getAdminApiError(
          error,
          "Could not import selected questions into the quiz.",
        ),
      });
    } finally {
      setIsImporting(false);
    }
  };

  const historyItems = historyQuery.data?.data ?? [];
  const totalSelectable =
    activeRecord?.type === "QUIZ"
      ? quizQuestions.length
      : activeRecord?.type === "QUESTION"
        ? practiceQuestions.length
        : 0;

  return (
    <>
      <DialogHeader className="border-b border-border px-6 py-4">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-primary" />
          <DialogTitle className="font-heading text-[17px]">
            AI Content Generator
          </DialogTitle>
        </div>
        <DialogDescription className="truncate">
          Lesson: {lessonTitle}
        </DialogDescription>
      </DialogHeader>

      {/* Tabs */}
      <div className="flex items-center gap-5 border-b border-border bg-muted/30 px-6">
        <button
          type="button"
          onClick={() => setModalTab("generate")}
          className={cn(
            "inline-flex cursor-pointer items-center gap-1.5 border-b-2 py-2.5 text-[12.5px] font-semibold transition-colors",
            modalTab === "generate"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          <Sparkles className="size-3.5" />
          <span>Generate</span>
        </button>
        <button
          type="button"
          onClick={() => setModalTab("history")}
          className={cn(
            "inline-flex cursor-pointer items-center gap-1.5 border-b-2 py-2.5 text-[12.5px] font-semibold transition-colors",
            modalTab === "history"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          <History className="size-3.5" />
          <span>History</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {modalTab === "generate" ? (
          <div className="space-y-5">
            {/* Type selector pills */}
            <div className="space-y-1.5">
              <Label className="text-[12px] font-semibold">Content Type</Label>
              <div className="flex flex-wrap gap-2">
                {TYPE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSelectedType(opt.value)}
                    className={cn(
                      "cursor-pointer rounded-[8px] border px-3 py-1.5 text-[12.5px] font-semibold transition-colors",
                      selectedType === opt.value
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-background text-muted-foreground hover:bg-muted",
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Optional prompt */}
            <div className="space-y-1.5">
              <Label htmlFor="ai-gen-prompt" className="text-[12px] font-semibold">
                Custom Instructions{" "}
                <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Textarea
                id="ai-gen-prompt"
                rows={2}
                maxLength={2000}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g. Focus on practical examples, keep difficulty intermediate..."
                className="rounded-[8px] text-[13px]"
              />
            </div>

            {selectedType === "SUMMARY" ? (
              <label className="flex cursor-pointer items-center gap-2 text-[12.5px] text-foreground">
                <Checkbox
                  checked={saveSummary}
                  onCheckedChange={(checked) => setSaveSummary(Boolean(checked))}
                />
                <span>Save as official lesson summary (visible to students)</span>
              </label>
            ) : null}

            <Button
              type="button"
              disabled={createGenMutation.isPending}
              onClick={handleGenerate}
              className="h-9 rounded-[8px] px-4 text-[12.5px] font-semibold"
            >
              {createGenMutation.isPending ? (
                <RefreshCw className="size-3.5 animate-spin" />
              ) : (
                <Sparkles className="size-3.5" />
              )}
              <span>
                {createGenMutation.isPending
                  ? "Generating..."
                  : `Generate ${TYPE_OPTIONS.find((t) => t.value === selectedType)?.label}`}
              </span>
            </Button>

            {/* Preview */}
            {activeRecord ? (
              <div className="space-y-4 border-t border-border pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-heading text-[14px] font-bold text-foreground">
                      Preview
                    </span>
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10.5px] font-semibold text-primary">
                      {activeRecord.type}
                    </span>
                    {activeRecord.modelName ? (
                      <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                        {activeRecord.modelName}
                      </span>
                    ) : null}
                  </div>

                  {activeRecord.type === "SUMMARY" ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleCopy(summaryText)}
                      className="h-7 rounded-[6px] text-[11.5px]"
                    >
                      {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
                      <span>{copied ? "Copied" : "Copy"}</span>
                    </Button>
                  ) : activeRecord.type === "QUESTION" ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        handleCopy(
                          practiceQuestions
                            .map(
                              (q, i) =>
                                `${i + 1}. ${q.questionText}\nSample Answer: ${q.sampleAnswer}`,
                            )
                            .join("\n\n"),
                        )
                      }
                      className="h-7 rounded-[6px] text-[11.5px]"
                    >
                      {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
                      <span>Copy All</span>
                    </Button>
                  ) : null}
                </div>

                {activeRecord.type === "SUMMARY" ? (
                  <div className="rounded-[10px] border border-border bg-muted/30 p-4">
                    <MarkdownContent content={summaryText} />
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between text-[12px] text-muted-foreground">
                      <span>
                        {selectedIndices.size} of {totalSelectable} selected
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (selectedIndices.size === totalSelectable) {
                            setSelectedIndices(new Set());
                          } else {
                            setSelectedIndices(
                              new Set(
                                Array.from({ length: totalSelectable }, (_, i) => i),
                              ),
                            );
                          }
                        }}
                        className="cursor-pointer font-semibold text-primary hover:underline"
                      >
                        {selectedIndices.size === totalSelectable
                          ? "Deselect all"
                          : "Select all"}
                      </button>
                    </div>

                    {activeRecord.type === "QUIZ" ? (
                      quizQuestions.length === 0 ? (
                        <p className="rounded-[8px] border border-border bg-muted/30 p-3 text-[12.5px] whitespace-pre-wrap text-muted-foreground">
                          {activeRecord.generatedContent || "No structured quiz questions available."}
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {quizQuestions.map((q, idx) => (
                            <label
                              key={idx}
                              className="flex cursor-pointer items-start gap-3 rounded-[9px] border border-border bg-card p-3.5 hover:bg-muted/20"
                            >
                              <Checkbox
                                checked={selectedIndices.has(idx)}
                                onCheckedChange={() => toggleIndex(idx)}
                                className="mt-0.5"
                              />
                              <div className="min-w-0 flex-1 space-y-2">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <p className="text-[13px] font-semibold text-foreground">
                                    {idx + 1}. {q.questionText}
                                  </p>
                                  <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
                                    {q.questionType} · {q.marks} pts
                                  </span>
                                </div>
                                <ul className="space-y-1 text-[12px]">
                                  {q.options.map((opt, oIdx) => (
                                    <li
                                      key={oIdx}
                                      className={cn(
                                        "flex items-center gap-1.5 rounded px-2 py-1",
                                        opt.isCorrect
                                          ? "bg-success/10 font-medium text-success"
                                          : "text-muted-foreground",
                                      )}
                                    >
                                      {opt.isCorrect ? (
                                        <Check className="size-3 shrink-0" />
                                      ) : (
                                        <span className="size-3 shrink-0" />
                                      )}
                                      <span>{opt.optionText}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </label>
                          ))}
                        </div>
                      )
                    ) : practiceQuestions.length === 0 ? (
                      <p className="rounded-[8px] border border-border bg-muted/30 p-3 text-[12.5px] whitespace-pre-wrap text-muted-foreground">
                        {activeRecord.generatedContent || "No structured practice questions available."}
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {practiceQuestions.map((q, idx) => (
                          <label
                            key={idx}
                            className="flex cursor-pointer items-start gap-3 rounded-[9px] border border-border bg-card p-3.5 hover:bg-muted/20"
                          >
                            <Checkbox
                              checked={selectedIndices.has(idx)}
                              onCheckedChange={() => toggleIndex(idx)}
                              className="mt-0.5"
                            />
                            <div className="min-w-0 flex-1 space-y-1.5">
                              <p className="text-[13px] font-semibold text-foreground">
                                {idx + 1}. {q.questionText}
                              </p>
                              <p className="rounded bg-muted/50 px-2.5 py-1.5 text-[12px] text-muted-foreground">
                                <span className="font-semibold text-foreground/80">
                                  Sample answer:{" "}
                                </span>
                                {q.sampleAnswer}
                              </p>
                            </div>
                          </label>
                        ))}
                      </div>
                    )}

                    {/* Target quiz import controls */}
                    {totalSelectable > 0 ? (
                      <div className="space-y-3 rounded-[10px] border border-border bg-muted/30 p-4">
                        <div className="space-y-1.5">
                          <Label
                            htmlFor="target-quiz-select"
                            className="text-[12px] font-semibold"
                          >
                            Import Target Quiz
                          </Label>
                          <select
                            id="target-quiz-select"
                            value={targetQuizId}
                            onChange={(e) => setPickedQuizId(e.target.value)}
                            className="h-9 w-full rounded-[8px] border border-input bg-background px-3 text-[12.5px] text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                          >
                            {lessonQuizzes.map((qz) => (
                              <option key={qz.id} value={qz.id}>
                                {qz.title} ({qz._count?.questions ?? 0} Q)
                              </option>
                            ))}
                            <option value={CREATE_NEW_QUIZ_VALUE}>
                              + Create new quiz &amp; import
                            </option>
                          </select>
                        </div>

                        {targetQuizId === CREATE_NEW_QUIZ_VALUE ? (
                          <div className="space-y-1.5">
                            <Label
                              htmlFor="new-ai-quiz-title"
                              className="text-[12px] font-semibold"
                            >
                              New Quiz Title
                            </Label>
                            <Input
                              id="new-ai-quiz-title"
                              value={newQuizTitle}
                              onChange={(e) => setNewQuizTitle(e.target.value)}
                              placeholder="Enter quiz title..."
                              className="h-9 rounded-[8px] bg-background text-[12.5px]"
                            />
                          </div>
                        ) : null}

                        <Button
                          type="button"
                          size="sm"
                          disabled={isImporting || selectedIndices.size === 0}
                          onClick={handleImport}
                          className="h-8 rounded-[7px] px-3.5 text-[12px] font-semibold"
                        >
                          <Plus className="size-3.5" />
                          <span>
                            {isImporting
                              ? "Importing..."
                              : activeRecord.type === "QUIZ"
                                ? `Import Selected (${selectedIndices.size}) to Quiz`
                                : `Import Selected (${selectedIndices.size}) as Short-Answer`}
                          </span>
                        </Button>
                      </div>
                    ) : null}
                  </>
                )}
              </div>
            ) : null}
          </div>
        ) : (
          <div className="space-y-3">
            {historyQuery.isLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full rounded-[9px]" />
              ))
            ) : historyItems.length === 0 ? (
              <p className="py-10 text-center text-[13px] text-muted-foreground">
                No past AI generations for this lesson yet.
              </p>
            ) : (
              historyItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-[9px] border border-border bg-card p-3.5"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10.5px] font-semibold text-primary">
                        {item.type}
                      </span>
                      {item.modelName ? (
                        <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                          {item.modelName}
                        </span>
                      ) : null}
                      <span className="font-mono text-[10.5px] text-muted-foreground">
                        {formatDateShort(item.createdAt)}
                      </span>
                    </div>
                    {item.prompt ? (
                      <p className="truncate text-[12px] text-muted-foreground">
                        Prompt: {item.prompt}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        applyRecord(item);
                        setModalTab("generate");
                      }}
                      className="h-7 rounded-[6px] text-[11.5px] font-semibold"
                    >
                      View
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={deleteGenMutation.isPending}
                      onClick={() => deleteGenMutation.mutate(item.id)}
                      aria-label="Delete generation"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </>
  );
}

export function LessonAiGeneratorDialog({
  open,
  onOpenChange,
  lessonId,
  lessonTitle,
  defaultType = "SUMMARY",
  defaultQuizId = null,
  onQuizImported,
}: LessonAiGeneratorDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[88vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        {open ? (
          <LessonAiGeneratorBody
            key={`${lessonId}-${defaultType}-${defaultQuizId ?? ""}`}
            lessonId={lessonId}
            lessonTitle={lessonTitle}
            defaultType={defaultType}
            defaultQuizId={defaultQuizId}
            onQuizImported={onQuizImported}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
