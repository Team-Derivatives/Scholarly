"use client";

import {
  AlertCircle,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { getAdminApiError } from "@/hooks/admin.hooks";
import {
  useCreateQuiz,
  useCreateQuizQuestion,
  useDeleteQuiz,
  useDeleteQuizQuestion,
  useLessonQuizzes,
  useQuizDetail,
  useReorderQuizQuestions,
  useSaveQuizQuestion,
  useUpdateQuiz,
} from "@/hooks/quiz.hooks";
import { cn } from "@/lib/utils";
import type { InstructorModule } from "@/types/instructor.types";
import type {
  CreateQuestionPayload,
  QuestionType,
  QuizDetail,
  QuizQuestion,
  SyncQuestionChangesPayload,
} from "@/types/quiz.types";
import { LessonAiGeneratorDialog } from "./LessonAiGeneratorDialog";
import { QuizQuestionCard } from "./QuizQuestionCard";

interface StudioQuizzesTabProps {
  courseId: string;
  modules: InstructorModule[];
  initialLessonId?: string | null;
  onSavingChange?: (saving: boolean) => void;
  onSelectedQuizChange?: (hasQuiz: boolean) => void;
}

interface DraftQuestionEntry {
  draftId: string;
  initialType: QuestionType;
}

function formatNumberDisplay(value: number): string {
  return Number.isInteger(value)
    ? String(value)
    : value.toFixed(2).replace(/\.?0+$/, "");
}

function makeDraftId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `draft-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function toInputValue(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "";
  const num = Number(value);
  return Number.isFinite(num) ? formatNumberDisplay(num) : "";
}

function sortQuestions(questions: QuizQuestion[]): QuizQuestion[] {
  return [...questions].sort((a, b) => {
    const aIdx = a.orderIndex ?? Number.MAX_SAFE_INTEGER;
    const bIdx = b.orderIndex ?? Number.MAX_SAFE_INTEGER;
    return aIdx - bIdx;
  });
}

function validateQuizMeta(fields: {
  title: string;
  totalMarksStr: string;
  passingMarksStr: string;
  timeLimitStr: string;
}):
  | {
      ok: true;
      title: string;
      totalMarks: number | null;
      passingMarks: number | null;
      timeLimit: number | null;
    }
  | { ok: false; title: string; message: string } {
  const title = fields.title.trim();
  if (title.length < 3 || title.length > 255) {
    return {
      ok: false,
      title: "Invalid Title",
      message: "Quiz title must be between 3 and 255 characters.",
    };
  }

  let totalMarks: number | null = null;
  if (fields.totalMarksStr.trim() !== "") {
    const parsed = Number(fields.totalMarksStr);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return {
        ok: false,
        title: "Invalid Total Marks",
        message: "Total marks must be a positive number.",
      };
    }
    totalMarks = parsed;
  }

  let passingMarks: number | null = null;
  if (fields.passingMarksStr.trim() !== "") {
    const parsed = Number(fields.passingMarksStr);
    if (!Number.isFinite(parsed) || parsed < 0) {
      return {
        ok: false,
        title: "Invalid Passing Marks",
        message: "Passing marks must be 0 or greater.",
      };
    }
    if (totalMarks !== null && parsed > totalMarks) {
      return {
        ok: false,
        title: "Invalid Passing Marks",
        message: "Passing marks cannot exceed total marks.",
      };
    }
    passingMarks = parsed;
  }

  let timeLimit: number | null = null;
  if (fields.timeLimitStr.trim() !== "") {
    const parsed = Number(fields.timeLimitStr);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      return {
        ok: false,
        title: "Invalid Time Limit",
        message: "Time limit must be a positive whole number of minutes.",
      };
    }
    timeLimit = parsed;
  }

  return { ok: true, title, totalMarks, passingMarks, timeLimit };
}

interface QuizEditorPaneProps {
  quiz: QuizDetail;
  lessonId: string;
  moduleIndex: number;
  lessonIndex: number;
  lessonTitle: string;
  onDeleted: () => void;
  onSavingChange?: (saving: boolean) => void;
}

function QuizEditorPane({
  quiz,
  lessonId,
  moduleIndex,
  lessonIndex,
  lessonTitle,
  onDeleted,
  onSavingChange,
}: QuizEditorPaneProps) {
  const updateQuizMutation = useUpdateQuiz(lessonId);
  const deleteQuizMutation = useDeleteQuiz(lessonId);
  const createQuestionMutation = useCreateQuizQuestion(quiz.id, lessonId);
  const saveQuestionMutation = useSaveQuizQuestion(quiz.id, lessonId);
  const deleteQuestionMutation = useDeleteQuizQuestion(quiz.id, lessonId);
  const reorderQuestionsMutation = useReorderQuizQuestions(quiz.id);

  const [title, setTitle] = useState(quiz.title);
  const [description, setDescription] = useState(quiz.description ?? "");
  const [totalMarksStr, setTotalMarksStr] = useState(
    toInputValue(quiz.totalMarks),
  );
  const [passingMarksStr, setPassingMarksStr] = useState(
    toInputValue(quiz.passingMarks),
  );
  const [timeLimitStr, setTimeLimitStr] = useState(
    toInputValue(quiz.timeLimit),
  );
  const [drafts, setDrafts] = useState<DraftQuestionEntry[]>([]);
  const [confirmDeleteQuizOpen, setConfirmDeleteQuizOpen] = useState(false);
  const [aiDialogOpen, setAiDialogOpen] = useState(false);
  const [savingQuestionId, setSavingQuestionId] = useState<string | null>(null);
  const [deletingQuestionId, setDeletingQuestionId] = useState<string | null>(
    null,
  );
  const [creatingDraftId, setCreatingDraftId] = useState<string | null>(null);

  const draftsEndRef = useRef<HTMLDivElement>(null);

  const sortedQuestions = useMemo(
    () => sortQuestions(quiz.questions ?? []),
    [quiz.questions],
  );

  const questionsMarksSum = useMemo(
    () =>
      sortedQuestions.reduce((sum, q) => {
        const val = Number(q.marks);
        return Number.isFinite(val) ? sum + val : sum;
      }, 0),
    [sortedQuestions],
  );

  const objectiveCount = sortedQuestions.filter(
    (q) => q.questionType === "MCQ" || q.questionType === "TRUE_FALSE",
  ).length;
  const manualCount = sortedQuestions.length - objectiveCount;

  const isSettingsDirty =
    title.trim() !== quiz.title.trim() ||
    description.trim() !== (quiz.description ?? "").trim() ||
    totalMarksStr.trim() !== toInputValue(quiz.totalMarks) ||
    passingMarksStr.trim() !== toInputValue(quiz.passingMarks) ||
    timeLimitStr.trim() !== toInputValue(quiz.timeLimit);

  const parsedTotalMarks =
    totalMarksStr.trim() !== "" && Number.isFinite(Number(totalMarksStr))
      ? Number(totalMarksStr)
      : null;
  const marksMismatch =
    parsedTotalMarks !== null &&
    sortedQuestions.length > 0 &&
    Math.abs(parsedTotalMarks - questionsMarksSum) > 0.001;

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateQuizMeta({
      title,
      totalMarksStr,
      passingMarksStr,
      timeLimitStr,
    });
    if (!validation.ok) {
      toast.error(validation.title, { description: validation.message });
      return;
    }

    onSavingChange?.(true);
    updateQuizMutation.mutate(
      {
        quizId: quiz.id,
        payload: {
          title: validation.title,
          description: description.trim() ? description.trim() : null,
          totalMarks: validation.totalMarks,
          passingMarks: validation.passingMarks,
          timeLimit: validation.timeLimit,
        },
      },
      {
        onSettled: () => onSavingChange?.(false),
      },
    );
  };

  const handleSyncTotalMarks = () => {
    if (questionsMarksSum <= 0) return;
    setTotalMarksStr(formatNumberDisplay(questionsMarksSum));
    toast.success("Total Marks Updated", {
      description: `Set to ${formatNumberDisplay(questionsMarksSum)} pts. Click Save Quiz to persist.`,
    });
  };

  const handleAddDraft = (initialType: QuestionType = "MCQ") => {
    setDrafts((prev) => [...prev, { draftId: makeDraftId(), initialType }]);
    requestAnimationFrame(() => {
      draftsEndRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    });
  };

  const handleCreateQuestion = (
    draftId: string,
    payload: CreateQuestionPayload,
  ) => {
    setCreatingDraftId(draftId);
    createQuestionMutation.mutate(payload, {
      onSuccess: () => {
        setDrafts((prev) => prev.filter((d) => d.draftId !== draftId));
      },
      onSettled: () => setCreatingDraftId(null),
    });
  };

  const handleSaveQuestion = (input: SyncQuestionChangesPayload) => {
    setSavingQuestionId(input.question.id);
    saveQuestionMutation.mutate(input, {
      onSettled: () => setSavingQuestionId(null),
    });
  };

  const handleDeleteQuestion = (questionId: string) => {
    setDeletingQuestionId(questionId);
    deleteQuestionMutation.mutate(questionId, {
      onSettled: () => setDeletingQuestionId(null),
    });
  };

  const handleMoveQuestion = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= sortedQuestions.length) return;

    const current = sortedQuestions[index];
    const adjacent = sortedQuestions[targetIndex];
    const currentOrder = current.orderIndex ?? index;
    const adjacentOrder = adjacent.orderIndex ?? targetIndex;

    const nextCurrentOrder =
      currentOrder === adjacentOrder ? targetIndex : adjacentOrder;
    const nextAdjacentOrder =
      currentOrder === adjacentOrder ? index : currentOrder;

    reorderQuestionsMutation.mutate([
      { id: current.id, orderIndex: nextCurrentOrder },
      { id: adjacent.id, orderIndex: nextAdjacentOrder },
    ]);
  };

  return (
    <>
      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto bg-card">
        <div className="space-y-6 p-5 sm:p-7">
          {/* Quiz Settings Form */}
          <form
            id="studio-quiz-settings-form"
            onSubmit={handleSaveSettings}
            className="space-y-5 rounded-[12px] border border-border bg-card p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="font-mono text-[11px] font-medium text-muted-foreground">
                  Module {String(moduleIndex + 1).padStart(2, "0")} / Lesson{" "}
                  {moduleIndex + 1}.{lessonIndex + 1} · {lessonTitle}
                </p>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  aria-label="Quiz title"
                  placeholder="Quiz title"
                  className="h-10 rounded-[8px] border-transparent bg-transparent px-0 font-heading text-[22px] font-bold tracking-[-0.02em] text-foreground shadow-none focus-visible:border-input focus-visible:bg-background focus-visible:px-3"
                />
              </div>

              <div className="flex shrink-0 items-center gap-2 pt-3">
                {isSettingsDirty ? (
                  <span className="rounded-full bg-warning/12 px-2.5 py-0.5 text-[11px] font-semibold text-warning">
                    Unsaved
                  </span>
                ) : null}

                <Button
                  type="submit"
                  size="sm"
                  disabled={updateQuizMutation.isPending || !isSettingsDirty}
                  className="h-8 rounded-[7px] bg-primary px-3 text-[12px] font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  <Save className="size-3.5" />
                  <span>
                    {updateQuizMutation.isPending
                      ? "Saving..."
                      : "Save Quiz Settings"}
                  </span>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  onClick={() => setConfirmDeleteQuizOpen(true)}
                  aria-label="Delete quiz"
                  className="size-8 rounded-[7px] text-muted-foreground hover:border-destructive/40 hover:text-destructive"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="quiz-description"
                className="text-[12px] font-semibold"
              >
                Description / Instructions
              </Label>
              <Textarea
                id="quiz-description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain what this quiz covers and any instructions for students..."
                className="rounded-[8px] bg-background text-[13px]"
              />
            </div>

            {/* 3-Column Metadata Row */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label
                  htmlFor="quiz-total-marks"
                  className="text-[12px] font-semibold"
                >
                  Total Marks
                </Label>
                <Input
                  id="quiz-total-marks"
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={totalMarksStr}
                  onChange={(e) => setTotalMarksStr(e.target.value)}
                  placeholder="Optional"
                  className="h-9 rounded-[8px] bg-background font-mono text-[13px]"
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="quiz-passing-marks"
                  className="text-[12px] font-semibold"
                >
                  Passing Marks
                </Label>
                <Input
                  id="quiz-passing-marks"
                  type="number"
                  min="0"
                  step="0.5"
                  value={passingMarksStr}
                  onChange={(e) => setPassingMarksStr(e.target.value)}
                  placeholder="Optional"
                  className="h-9 rounded-[8px] bg-background font-mono text-[13px]"
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="quiz-time-limit"
                  className="text-[12px] font-semibold"
                >
                  Time Limit (minutes)
                </Label>
                <Input
                  id="quiz-time-limit"
                  type="number"
                  min="1"
                  step="1"
                  value={timeLimitStr}
                  onChange={(e) => setTimeLimitStr(e.target.value)}
                  placeholder="No limit"
                  className="h-9 rounded-[8px] bg-background font-mono text-[13px]"
                />
              </div>
            </div>

            {/* Live Marks Sum & Sync Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[8px] border border-border bg-background/70 px-3.5 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11.5px] font-semibold",
                    marksMismatch
                      ? "bg-warning/12 text-warning"
                      : "bg-success/12 text-success",
                  )}
                >
                  {marksMismatch ? <AlertCircle className="size-3.5" /> : null}
                  Questions sum: {formatNumberDisplay(questionsMarksSum)} pts
                </span>

                {marksMismatch ? (
                  <span className="text-[12px] text-muted-foreground">
                    Differs from Total Marks (
                    {formatNumberDisplay(parsedTotalMarks ?? 0)} pts)
                  </span>
                ) : sortedQuestions.length === 0 ? (
                  <span className="text-[12px] text-muted-foreground">
                    Add questions below to calculate total points.
                  </span>
                ) : (
                  <span className="text-[12px] text-muted-foreground">
                    {parsedTotalMarks === null
                      ? "Total marks is currently unset."
                      : "Total marks matches question sum."}
                  </span>
                )}
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleSyncTotalMarks}
                disabled={
                  questionsMarksSum <= 0 ||
                  (parsedTotalMarks !== null && !marksMismatch)
                }
                className="h-7 rounded-[6px] px-2.5 text-[11.5px] font-semibold"
              >
                <RefreshCw className="size-3" />
                <span>Sync</span>
              </Button>
            </div>
          </form>

          {/* Questions Builder Section */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-heading text-[17px] font-bold tracking-[-0.01em] text-foreground">
                  Questions
                </h2>
                <span className="rounded-full bg-muted px-2.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">
                  {sortedQuestions.length}
                </span>
                {sortedQuestions.length > 0 ? (
                  <span className="text-[12px] text-muted-foreground">
                    {objectiveCount} Auto-graded · {manualCount} Manual review
                  </span>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setAiDialogOpen(true)}
                  className="h-8 rounded-[7px] border-primary/40 text-[12px] font-semibold text-primary hover:bg-primary/10"
                >
                  <Sparkles className="size-3.5" />
                  <span>AI Generate</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleAddDraft("MCQ")}
                  className="h-8 rounded-[7px] text-[12px] font-semibold"
                >
                  <Plus className="size-3.5" />
                  <span>Add Question</span>
                </Button>
              </div>
            </div>

            {sortedQuestions.length === 0 && drafts.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-4 rounded-[12px] border border-dashed border-border bg-background/40 px-6 py-10 text-center">
                <div className="flex size-11 items-center justify-center rounded-[10px] border border-border bg-card text-muted-foreground">
                  <ClipboardList className="size-5" />
                </div>
                <div className="space-y-1">
                  <p className="font-heading text-[15px] font-semibold text-foreground">
                    No questions yet
                  </p>
                  <p className="max-w-sm text-[12.5px] text-muted-foreground">
                    Add objective questions for instant auto-grading, or
                    short/long answers for manual and AI-assisted review.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {(
                    [
                      ["MCQ", "MCQ"],
                      ["TRUE_FALSE", "True / False"],
                      ["SHORT_ANSWER", "Short Answer"],
                      ["LONG_ANSWER", "Long Answer"],
                    ] as Array<[QuestionType, string]>
                  ).map(([type, label]) => (
                    <Button
                      key={type}
                      type="button"
                      variant={type === "MCQ" ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleAddDraft(type)}
                      className="h-8 rounded-[7px] text-[12px] font-semibold"
                    >
                      <Plus className="size-3.5" />
                      <span>{label}</span>
                    </Button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {sortedQuestions.map((question, idx) => {
                  const questionKey = `${question.id}-${question.questionText}-${question.marks}-${question.orderIndex ?? idx}-${(question.options ?? []).map((o) => `${o.id}:${o.optionText}:${o.isCorrect ? 1 : 0}`).join("|")}`;
                  return (
                    <QuizQuestionCard
                      key={questionKey}
                      mode="edit"
                      question={question}
                      index={idx}
                      totalQuestions={sortedQuestions.length}
                      defaultExpanded={false}
                      isSaving={savingQuestionId === question.id}
                      isDeleting={deletingQuestionId === question.id}
                      isReordering={reorderQuestionsMutation.isPending}
                      onSave={handleSaveQuestion}
                      onDelete={handleDeleteQuestion}
                      onMoveUp={() => handleMoveQuestion(idx, -1)}
                      onMoveDown={() => handleMoveQuestion(idx, 1)}
                    />
                  );
                })}

                {drafts.map((draft, draftIdx) => (
                  <QuizQuestionCard
                    key={draft.draftId}
                    mode="create"
                    initialQuestionType={draft.initialType}
                    index={sortedQuestions.length + draftIdx}
                    totalQuestions={sortedQuestions.length + drafts.length}
                    orderIndex={sortedQuestions.length + draftIdx}
                    defaultExpanded
                    isSaving={creatingDraftId === draft.draftId}
                    onCreate={(payload) =>
                      handleCreateQuestion(draft.draftId, payload)
                    }
                    onDiscard={() =>
                      setDrafts((prev) =>
                        prev.filter((d) => d.draftId !== draft.draftId),
                      )
                    }
                  />
                ))}
              </div>
            )}

            <div ref={draftsEndRef} />
          </section>
        </div>
      </div>

      {/* Delete Quiz Confirmation */}
      <LessonAiGeneratorDialog
        open={aiDialogOpen}
        onOpenChange={setAiDialogOpen}
        lessonId={lessonId}
        lessonTitle={lessonTitle}
        defaultType="QUIZ"
        defaultQuizId={quiz.id}
      />

      <AlertDialog
        open={confirmDeleteQuizOpen}
        onOpenChange={setConfirmDeleteQuizOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete quiz?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes &ldquo;{quiz.title}&rdquo;, all its
              questions, and student attempts.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                deleteQuizMutation.mutate(quiz.id, {
                  onSuccess: () => {
                    setConfirmDeleteQuizOpen(false);
                    onDeleted();
                  },
                });
              }}
              disabled={deleteQuizMutation.isPending}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleteQuizMutation.isPending ? "Deleting..." : "Delete Quiz"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function StudioQuizzesTab({
  modules,
  initialLessonId = null,
  onSavingChange,
  onSelectedQuizChange,
}: StudioQuizzesTabProps) {
  const sortedModules = useMemo(
    () =>
      [...modules]
        .sort((a, b) => a.orderIndex - b.orderIndex)
        .map((mod) => ({
          ...mod,
          lessons: [...(mod.lessons ?? [])].sort(
            (a, b) => a.orderIndex - b.orderIndex,
          ),
        })),
    [modules],
  );

  const flatLessons = useMemo(() => {
    const list: Array<{
      moduleId: string;
      moduleIndex: number;
      lessonIndex: number;
      lessonId: string;
      title: string;
    }> = [];
    sortedModules.forEach((mod, modIdx) => {
      mod.lessons.forEach((lesson, lessonIdx) => {
        list.push({
          moduleId: mod.id,
          moduleIndex: modIdx,
          lessonIndex: lessonIdx,
          lessonId: lesson.id,
          title: lesson.title,
        });
      });
    });
    return list;
  }, [sortedModules]);

  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(
    () => {
      if (
        initialLessonId &&
        flatLessons.some((l) => l.lessonId === initialLessonId)
      ) {
        return initialLessonId;
      }
      return flatLessons[0]?.lessonId ?? null;
    },
  );

  const [collapsedModuleIds, setCollapsedModuleIds] = useState<
    Record<string, boolean>
  >({});
  const [selectedQuizId, setSelectedQuizId] = useState<string | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [emptyAiDialogOpen, setEmptyAiDialogOpen] = useState(false);

  // Create Quiz Dialog Form State
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newTotalMarks, setNewTotalMarks] = useState("");
  const [newPassingMarks, setNewPassingMarks] = useState("");
  const [newTimeLimit, setNewTimeLimit] = useState("");

  // Resolve valid lesson ID if modules changed
  const activeLessonMeta = useMemo(() => {
    if (selectedLessonId) {
      const found = flatLessons.find((l) => l.lessonId === selectedLessonId);
      if (found) return found;
    }
    return flatLessons[0] ?? null;
  }, [flatLessons, selectedLessonId]);

  const activeLessonId = activeLessonMeta?.lessonId ?? null;

  const lessonQuizzesQuery = useLessonQuizzes(activeLessonId);
  const quizzes = useMemo(
    () => lessonQuizzesQuery.data?.data ?? [],
    [lessonQuizzesQuery.data?.data],
  );

  const effectiveQuizId = useMemo(() => {
    if (selectedQuizId && quizzes.some((q) => q.id === selectedQuizId)) {
      return selectedQuizId;
    }
    return quizzes[0]?.id ?? null;
  }, [quizzes, selectedQuizId]);

  useEffect(() => {
    onSelectedQuizChange?.(Boolean(effectiveQuizId));
  }, [effectiveQuizId, onSelectedQuizChange]);

  const quizDetailQuery = useQuizDetail(effectiveQuizId);
  const createQuizMutation = useCreateQuiz(activeLessonId);

  const handleToggleModule = (moduleId: string) => {
    setCollapsedModuleIds((prev) => ({
      ...prev,
      [moduleId]: !prev[moduleId],
    }));
  };

  const handleSelectLesson = (lessonId: string) => {
    if (lessonId === activeLessonId) return;
    setSelectedLessonId(lessonId);
    setSelectedQuizId(null);
  };

  const openCreateQuizDialog = () => {
    setNewTitle("");
    setNewDescription("");
    setNewTotalMarks("");
    setNewPassingMarks("");
    setNewTimeLimit("");
    setCreateDialogOpen(true);
  };

  const handleCreateQuizSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLessonId) return;

    const validation = validateQuizMeta({
      title: newTitle,
      totalMarksStr: newTotalMarks,
      passingMarksStr: newPassingMarks,
      timeLimitStr: newTimeLimit,
    });
    if (!validation.ok) {
      toast.error(validation.title, { description: validation.message });
      return;
    }

    createQuizMutation.mutate(
      {
        lessonId: activeLessonId,
        title: validation.title,
        description: newDescription.trim() || undefined,
        totalMarks: validation.totalMarks ?? undefined,
        passingMarks: validation.passingMarks ?? undefined,
        timeLimit: validation.timeLimit ?? undefined,
      },
      {
        onSuccess: (res) => {
          setCreateDialogOpen(false);
          if (res.data?.id) {
            setSelectedQuizId(res.data.id);
          }
        },
      },
    );
  };

  if (flatLessons.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 bg-card p-10 text-center">
        <div className="flex size-12 items-center justify-center rounded-[12px] border border-border bg-muted text-muted-foreground">
          <BookOpen className="size-5" />
        </div>
        <p className="font-heading text-[16px] font-semibold text-foreground">
          No lessons available yet
        </p>
        <p className="max-w-sm text-[13px] text-muted-foreground">
          Quizzes are linked to lessons. Add a module and at least one lesson in
          the Curriculum &amp; Lessons tab first.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-1 flex-col lg:flex-row">
        {/* Left Sidebar: Modules -> Lessons -> Active Lesson Quizzes */}
        <aside className="flex w-full shrink-0 flex-col border-b border-border bg-background/60 lg:w-[330px] lg:border-r lg:border-b-0">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div>
              <h2 className="font-heading text-[13.5px] font-bold text-foreground">
                Lesson Quizzes
              </h2>
              <p className="font-mono text-[10.5px] text-muted-foreground">
                {sortedModules.length} mod · {flatLessons.length} lesson
                {flatLessons.length === 1 ? "" : "s"}
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              disabled={!activeLessonId}
              onClick={openCreateQuizDialog}
              className="h-7 rounded-[6px] bg-primary px-2.5 text-[11.5px] font-semibold text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="size-3.5" />
              <span>New Quiz</span>
            </Button>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto p-3">
            {sortedModules.map((mod, modIdx) => {
              const collapsed = Boolean(collapsedModuleIds[mod.id]);
              return (
                <div
                  key={mod.id}
                  className="overflow-hidden rounded-[8px] border border-border bg-card"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleModule(mod.id)}
                    className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left transition-colors hover:bg-muted/50"
                  >
                    {collapsed ? (
                      <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
                    )}
                    <span className="shrink-0 font-mono text-[10.5px] font-semibold text-muted-foreground">
                      M{String(modIdx + 1).padStart(2, "0")}
                    </span>
                    <span className="truncate text-[12.5px] font-semibold text-foreground">
                      {mod.title}
                    </span>
                  </button>

                  {!collapsed ? (
                    <div className="space-y-1 border-t border-border p-1.5">
                      {mod.lessons.length === 0 ? (
                        <p className="px-2 py-1.5 text-[11.5px] text-muted-foreground italic">
                          No lessons in this module
                        </p>
                      ) : (
                        mod.lessons.map((lesson, lessonIdx) => {
                          const isLessonActive = lesson.id === activeLessonId;
                          return (
                            <div key={lesson.id} className="space-y-1">
                              <button
                                type="button"
                                onClick={() => handleSelectLesson(lesson.id)}
                                className={cn(
                                  "flex w-full cursor-pointer items-center justify-between gap-2 rounded-[6px] px-2.5 py-2 text-left text-[12.5px] transition-colors",
                                  isLessonActive
                                    ? "bg-primary/10 font-semibold text-primary"
                                    : "font-medium text-foreground hover:bg-muted",
                                )}
                              >
                                <span className="flex min-w-0 items-center gap-1.5">
                                  <span className="shrink-0 font-mono text-[10.5px] opacity-75">
                                    {modIdx + 1}.{lessonIdx + 1}
                                  </span>
                                  <span className="truncate">
                                    {lesson.title}
                                  </span>
                                </span>
                                {isLessonActive &&
                                !lessonQuizzesQuery.isLoading ? (
                                  <span className="shrink-0 rounded-full bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
                                    {quizzes.length}
                                  </span>
                                ) : null}
                              </button>

                              {/* Nested Quizzes for Active Lesson */}
                              {isLessonActive ? (
                                <div className="ml-3 space-y-1 border-l border-border pl-2.5">
                                  {lessonQuizzesQuery.isLoading ? (
                                    <div className="space-y-1.5 py-1">
                                      <Skeleton className="h-8 w-full rounded-[6px]" />
                                      <Skeleton className="h-8 w-4/5 rounded-[6px]" />
                                    </div>
                                  ) : lessonQuizzesQuery.isError ? (
                                    <div className="rounded-[6px] border border-destructive/30 bg-destructive/5 p-2 text-[11.5px] text-destructive">
                                      <p className="font-medium">
                                        Could not load quizzes
                                      </p>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          lessonQuizzesQuery.refetch()
                                        }
                                        className="mt-1 cursor-pointer font-semibold underline"
                                      >
                                        Retry
                                      </button>
                                    </div>
                                  ) : quizzes.length === 0 ? (
                                    <p className="px-1.5 py-1 text-[11.5px] text-muted-foreground">
                                      No quizzes yet
                                    </p>
                                  ) : (
                                    quizzes.map((quiz) => {
                                      const activeQuiz =
                                        quiz.id === effectiveQuizId;
                                      const qCount =
                                        quiz._count?.questions ?? 0;
                                      return (
                                        <button
                                          key={quiz.id}
                                          type="button"
                                          onClick={() =>
                                            setSelectedQuizId(quiz.id)
                                          }
                                          className={cn(
                                            "flex w-full cursor-pointer flex-col gap-0.5 rounded-[6px] border px-2.5 py-1.5 text-left transition-colors",
                                            activeQuiz
                                              ? "border-primary/40 bg-card shadow-xs"
                                              : "border-transparent hover:bg-muted/70",
                                          )}
                                        >
                                          <span
                                            className={cn(
                                              "truncate text-[12px]",
                                              activeQuiz
                                                ? "font-semibold text-foreground"
                                                : "font-medium text-foreground/85",
                                            )}
                                          >
                                            {quiz.title}
                                          </span>
                                          <span className="flex items-center gap-2 font-mono text-[10px] text-muted-foreground">
                                            <span>{qCount} Q</span>
                                            {quiz.timeLimit ? (
                                              <span className="inline-flex items-center gap-0.5">
                                                <Clock className="size-2.5" />
                                                {quiz.timeLimit}m
                                              </span>
                                            ) : null}
                                            {quiz.totalMarks !== null &&
                                            quiz.totalMarks !== undefined ? (
                                              <span>
                                                {toInputValue(quiz.totalMarks)}{" "}
                                                pts
                                              </span>
                                            ) : null}
                                          </span>
                                        </button>
                                      );
                                    })
                                  )}

                                  <button
                                    type="button"
                                    onClick={openCreateQuizDialog}
                                    className="flex w-full cursor-pointer items-center gap-1 rounded-[6px] px-2 py-1.5 text-[11.5px] font-medium text-primary transition-colors hover:bg-primary/8"
                                  >
                                    <Plus className="size-3" />
                                    <span>Add quiz to this lesson</span>
                                  </button>
                                </div>
                              ) : null}
                            </div>
                          );
                        })
                      )}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </aside>

        {/* Right Pane: Quiz Editor */}
        {lessonQuizzesQuery.isError ? (
          <div className="flex flex-1 items-center justify-center bg-card p-8">
            <AdminErrorState
              title="Could not load lesson quizzes"
              message={getAdminApiError(
                lessonQuizzesQuery.error,
                "The quizzes endpoint may not be mounted yet or you do not have access.",
              )}
              onRetry={() => lessonQuizzesQuery.refetch()}
            />
          </div>
        ) : lessonQuizzesQuery.isLoading ? (
          <div className="flex-1 space-y-4 bg-card p-7">
            <Skeleton className="h-44 w-full rounded-[12px]" />
            <Skeleton className="h-24 w-full rounded-[10px]" />
            <Skeleton className="h-24 w-full rounded-[10px]" />
          </div>
        ) : !effectiveQuizId ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3.5 bg-card p-10 text-center">
            <div className="flex size-12 items-center justify-center rounded-[12px] border border-border bg-muted text-muted-foreground">
              <ClipboardList className="size-5" />
            </div>
            <div className="space-y-1">
              <p className="font-heading text-[16px] font-semibold text-foreground">
                No quizzes for &ldquo;{activeLessonMeta?.title}&rdquo;
              </p>
              <p className="max-w-sm text-[13px] text-muted-foreground">
                Create a quiz linked to this lesson with optional marks, passing
                threshold, and countdown time limit.
              </p>
            </div>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={openCreateQuizDialog}
                className="h-9 rounded-[8px] bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-primary/90"
              >
                <Plus className="size-3.5" />
                <span>Create First Quiz</span>
              </Button>
              {activeLessonId ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEmptyAiDialogOpen(true)}
                  className="h-9 rounded-[8px] border-primary/40 px-4 text-[12.5px] font-semibold text-primary hover:bg-primary/10"
                >
                  <Sparkles className="size-3.5" />
                  <span>AI Generate Quiz</span>
                </Button>
              ) : null}
            </div>
          </div>
        ) : quizDetailQuery.isLoading ? (
          <div className="flex-1 space-y-4 bg-card p-7">
            <Skeleton className="h-48 w-full rounded-[12px]" />
            <Skeleton className="h-20 w-full rounded-[10px]" />
            <Skeleton className="h-20 w-full rounded-[10px]" />
          </div>
        ) : quizDetailQuery.isError || !quizDetailQuery.data?.data ? (
          <div className="flex flex-1 items-center justify-center bg-card p-8">
            <AdminErrorState
              title="Could not load quiz details"
              message={getAdminApiError(
                quizDetailQuery.error,
                "Quiz could not be retrieved.",
              )}
              onRetry={() => quizDetailQuery.refetch()}
            />
          </div>
        ) : (
          <QuizEditorPane
            key={quizDetailQuery.data.data.id}
            quiz={quizDetailQuery.data.data}
            lessonId={activeLessonId as string}
            moduleIndex={activeLessonMeta?.moduleIndex ?? 0}
            lessonIndex={activeLessonMeta?.lessonIndex ?? 0}
            lessonTitle={activeLessonMeta?.title ?? ""}
            onDeleted={() => setSelectedQuizId(null)}
            onSavingChange={onSavingChange}
          />
        )}
      </div>

      {/* Create Quiz Dialog */}
      {activeLessonId ? (
        <LessonAiGeneratorDialog
          open={emptyAiDialogOpen}
          onOpenChange={setEmptyAiDialogOpen}
          lessonId={activeLessonId}
          lessonTitle={activeLessonMeta?.title ?? ""}
          defaultType="QUIZ"
          onQuizImported={(id) => setSelectedQuizId(id)}
        />
      ) : null}

      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Quiz</DialogTitle>
            <DialogDescription>
              Link a new quiz to{" "}
              <span className="font-medium text-foreground">
                {activeLessonMeta?.title}
              </span>
              . You can add questions immediately after creation.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateQuizSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="create-quiz-title" className="text-[12.5px]">
                Quiz Title *
              </Label>
              <Input
                id="create-quiz-title"
                autoFocus
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Module 1 Checkpoint Quiz"
                className="h-9 rounded-[8px]"
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="create-quiz-description"
                className="text-[12.5px]"
              >
                Description
              </Label>
              <Textarea
                id="create-quiz-description"
                rows={3}
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Optional instructions or topics covered..."
                className="rounded-[8px]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label
                  htmlFor="create-quiz-total-marks"
                  className="text-[12px]"
                >
                  Total Marks
                </Label>
                <Input
                  id="create-quiz-total-marks"
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={newTotalMarks}
                  onChange={(e) => setNewTotalMarks(e.target.value)}
                  placeholder="Optional"
                  className="h-9 rounded-[8px] font-mono text-[13px]"
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="create-quiz-passing-marks"
                  className="text-[12px]"
                >
                  Passing Marks
                </Label>
                <Input
                  id="create-quiz-passing-marks"
                  type="number"
                  min="0"
                  step="0.5"
                  value={newPassingMarks}
                  onChange={(e) => setNewPassingMarks(e.target.value)}
                  placeholder="Optional"
                  className="h-9 rounded-[8px] font-mono text-[13px]"
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="create-quiz-time-limit"
                  className="text-[12px]"
                >
                  Time Limit (min)
                </Label>
                <Input
                  id="create-quiz-time-limit"
                  type="number"
                  min="1"
                  step="1"
                  value={newTimeLimit}
                  onChange={(e) => setNewTimeLimit(e.target.value)}
                  placeholder="No limit"
                  className="h-9 rounded-[8px] font-mono text-[13px]"
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateDialogOpen(false)}
                disabled={createQuizMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createQuizMutation.isPending}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {createQuizMutation.isPending ? "Creating..." : "Create Quiz"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
