"use client";

import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  Info,
  Lock,
  Plus,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type {
  CreateQuestionPayload,
  DraftQuestionOption,
  QuestionType,
  QuizQuestion,
  SyncQuestionChangesPayload,
} from "@/types/quiz.types";

const QUESTION_TYPE_OPTIONS: Array<{ value: QuestionType; label: string }> = [
  { value: "MCQ", label: "MCQ" },
  { value: "TRUE_FALSE", label: "True / False" },
  { value: "SHORT_ANSWER", label: "Short Answer" },
  { value: "LONG_ANSWER", label: "Long Answer" },
];

const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  MCQ: "MCQ",
  TRUE_FALSE: "True / False",
  SHORT_ANSWER: "Short Answer",
  LONG_ANSWER: "Long Answer",
};

function getQuestionTypePillClass(type: QuestionType): string {
  if (type === "MCQ") return "bg-primary/12 text-primary";
  if (type === "TRUE_FALSE") return "bg-success/12 text-success";
  if (type === "SHORT_ANSWER") return "bg-warning/12 text-warning";
  return "bg-muted text-muted-foreground";
}

function makeClientId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `opt-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function makeDefaultMcqOptions(): DraftQuestionOption[] {
  return [
    { clientId: makeClientId(), optionText: "", isCorrect: true },
    { clientId: makeClientId(), optionText: "", isCorrect: false },
    { clientId: makeClientId(), optionText: "", isCorrect: false },
    { clientId: makeClientId(), optionText: "", isCorrect: false },
  ];
}

function makeTrueFalseOptions(): DraftQuestionOption[] {
  return [
    { clientId: makeClientId(), optionText: "True", isCorrect: true },
    { clientId: makeClientId(), optionText: "False", isCorrect: false },
  ];
}

function isObjectiveType(type: QuestionType): boolean {
  return type === "MCQ" || type === "TRUE_FALSE";
}

function toDraftOptions(question: QuizQuestion): DraftQuestionOption[] {
  if (!question.options || question.options.length === 0) {
    if (question.questionType === "TRUE_FALSE") return makeTrueFalseOptions();
    if (question.questionType === "MCQ") return makeDefaultMcqOptions();
    return [];
  }
  return question.options.map((opt) => ({
    clientId: opt.id,
    id: opt.id,
    optionText: opt.optionText,
    isCorrect: Boolean(opt.isCorrect),
  }));
}

function isTrueFalseDefaultPair(options: DraftQuestionOption[]): boolean {
  if (options.length !== 2) return false;
  const texts = options.map((o) => o.optionText.trim().toLowerCase());
  return texts.includes("true") && texts.includes("false");
}

function formatMarksLabel(value: number | string): string {
  const num = Number(value);
  if (!Number.isFinite(num)) return "0";
  return Number.isInteger(num)
    ? String(num)
    : num.toFixed(1).replace(/\.0$/, "");
}

interface BaseProps {
  index: number;
  totalQuestions: number;
  defaultExpanded?: boolean;
  isSaving?: boolean;
}

interface CreateModeProps extends BaseProps {
  mode: "create";
  initialQuestionType?: QuestionType;
  orderIndex: number;
  onCreate: (payload: CreateQuestionPayload) => void;
  onDiscard: () => void;
}

interface EditModeProps extends BaseProps {
  mode: "edit";
  question: QuizQuestion;
  isDeleting?: boolean;
  isReordering?: boolean;
  onSave: (input: SyncQuestionChangesPayload) => void;
  onDelete: (questionId: string) => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}

export type QuizQuestionCardProps = CreateModeProps | EditModeProps;

export function QuizQuestionCard(props: QuizQuestionCardProps) {
  const isCreate = props.mode === "create";
  const initialType: QuestionType = isCreate
    ? (props.initialQuestionType ?? "MCQ")
    : props.question.questionType;

  const [expanded, setExpanded] = useState(props.defaultExpanded ?? isCreate);
  const [questionType, setQuestionType] = useState<QuestionType>(initialType);
  const [questionText, setQuestionText] = useState(
    isCreate ? "" : props.question.questionText,
  );
  const [marksStr, setMarksStr] = useState(
    isCreate ? "1" : formatMarksLabel(props.question.marks),
  );
  const [options, setOptions] = useState<DraftQuestionOption[]>(() => {
    if (isCreate) {
      if (initialType === "MCQ") return makeDefaultMcqOptions();
      if (initialType === "TRUE_FALSE") return makeTrueFalseOptions();
      return [];
    }
    return toDraftOptions(props.question);
  });
  const [validationError, setValidationError] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const objective = isObjectiveType(questionType);
  const isDirty = (() => {
    if (isCreate) return true;
    const orig = props.question;
    if (questionText.trim() !== orig.questionText.trim()) return true;
    if (Number(marksStr) !== Number(orig.marks)) return true;
    if (isObjectiveType(orig.questionType)) {
      const origOpts = orig.options ?? [];
      if (options.length !== origOpts.length) return true;
      for (let i = 0; i < options.length; i += 1) {
        const draft = options[i];
        const match = origOpts.find((o) => o.id === draft.id);
        if (!match) return true;
        if (draft.optionText.trim() !== match.optionText.trim()) return true;
        if (Boolean(draft.isCorrect) !== Boolean(match.isCorrect)) return true;
      }
    }
    return false;
  })();

  const handleTypeChange = (nextType: QuestionType) => {
    if (!isCreate || nextType === questionType) return;
    setValidationError(null);
    setQuestionType(nextType);

    if (nextType === "TRUE_FALSE") {
      setOptions(makeTrueFalseOptions());
    } else if (nextType === "MCQ") {
      if (options.length < 2 || isTrueFalseDefaultPair(options)) {
        setOptions(makeDefaultMcqOptions());
      }
    } else {
      setOptions([]);
    }
  };

  const handleSelectCorrect = (targetClientId: string) => {
    setValidationError(null);
    setOptions((prev) =>
      prev.map((opt) => ({
        ...opt,
        isCorrect: opt.clientId === targetClientId,
      })),
    );
  };

  const handleOptionTextChange = (targetClientId: string, text: string) => {
    setValidationError(null);
    setOptions((prev) =>
      prev.map((opt) =>
        opt.clientId === targetClientId ? { ...opt, optionText: text } : opt,
      ),
    );
  };

  const handleAddOption = () => {
    setValidationError(null);
    setOptions((prev) => [
      ...prev,
      { clientId: makeClientId(), optionText: "", isCorrect: false },
    ]);
  };

  const handleRemoveOption = (targetClientId: string) => {
    if (options.length <= 2) return;
    setValidationError(null);
    setOptions((prev) => {
      const next = prev.filter((opt) => opt.clientId !== targetClientId);
      if (next.length > 0 && !next.some((opt) => opt.isCorrect)) {
        next[0] = { ...next[0], isCorrect: true };
      }
      return next;
    });
  };

  const handleReset = () => {
    setValidationError(null);
    if (isCreate) {
      props.onDiscard();
      return;
    }
    setQuestionText(props.question.questionText);
    setMarksStr(formatMarksLabel(props.question.marks));
    setOptions(toDraftOptions(props.question));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedText = questionText.trim();
    if (!trimmedText) {
      const msg = "Question prompt is required.";
      setValidationError(msg);
      toast.error("Invalid Question", { description: msg });
      return;
    }

    const parsedMarks = Number(marksStr);
    if (
      !marksStr.trim() ||
      !Number.isFinite(parsedMarks) ||
      parsedMarks <= 0
    ) {
      const msg = "Marks must be a number greater than 0.";
      setValidationError(msg);
      toast.error("Invalid Marks", { description: msg });
      return;
    }

    if (objective) {
      if (questionType === "MCQ" && options.length < 2) {
        const msg = "MCQ questions require at least 2 options.";
        setValidationError(msg);
        toast.error("Invalid Options", { description: msg });
        return;
      }

      if (questionType === "TRUE_FALSE" && options.length !== 2) {
        const msg = "True / False questions require exactly 2 options.";
        setValidationError(msg);
        toast.error("Invalid Options", { description: msg });
        return;
      }

      if (options.some((opt) => !opt.optionText.trim())) {
        const msg = "Every option must have text.";
        setValidationError(msg);
        toast.error("Incomplete Options", { description: msg });
        return;
      }

      const correctCount = options.filter((opt) => opt.isCorrect).length;
      if (correctCount !== 1) {
        const msg = "Select exactly one correct option.";
        setValidationError(msg);
        toast.error("Invalid Options", { description: msg });
        return;
      }
    }

    setValidationError(null);

    if (isCreate) {
      const payload: CreateQuestionPayload = {
        questionText: trimmedText,
        questionType,
        marks: parsedMarks,
        orderIndex: props.orderIndex,
      };
      if (objective) {
        payload.options = options.map((opt) => ({
          optionText: opt.optionText.trim(),
          isCorrect: Boolean(opt.isCorrect),
        }));
      }
      props.onCreate(payload);
    } else {
      props.onSave({
        question: props.question,
        questionText: trimmedText,
        marks: parsedMarks,
        options,
      });
    }
  };

  const correctOptionIndex = objective
    ? options.findIndex((o) => o.isCorrect)
    : -1;
  const previewText =
    questionText.trim() ||
    (isCreate ? "New question draft" : "Untitled question");
  const displayMarks =
    Number.isFinite(Number(marksStr)) && Number(marksStr) > 0
      ? formatMarksLabel(marksStr)
      : isCreate
        ? "1"
        : formatMarksLabel(props.question.marks);

  return (
    <>
      <div
        className={cn(
          "overflow-hidden rounded-[10px] border bg-card transition-colors",
          isCreate
            ? "border-primary/50 ring-1 ring-primary/15"
            : isDirty
              ? "border-warning/60"
              : "border-border",
        )}
      >
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
            aria-expanded={expanded}
          >
            {expanded ? (
              <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
            ) : (
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            )}

            <span className="shrink-0 rounded-[6px] bg-muted px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground">
              {isCreate ? "NEW" : `Q${props.index + 1}`}
            </span>

            <span
              className={cn(
                "shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                getQuestionTypePillClass(questionType),
              )}
            >
              {QUESTION_TYPE_LABELS[questionType]}
            </span>

            <span className="truncate text-[13.5px] font-medium text-foreground">
              {previewText}
            </span>
          </button>

          <div className="flex shrink-0 items-center gap-2">
            {objective && correctOptionIndex >= 0 && !expanded ? (
              <span className="hidden rounded-full bg-success/10 px-2 py-0.5 font-mono text-[10.5px] font-medium text-success sm:inline-flex">
                {options.length} opts
              </span>
            ) : null}

            <span className="rounded-full border border-border bg-background px-2.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">
              {displayMarks} pts
            </span>

            {!isCreate ? (
              <div className="flex items-center gap-0.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={props.onMoveUp}
                  disabled={
                    props.index === 0 || props.isReordering || props.isSaving
                  }
                  aria-label={`Move question ${props.index + 1} up`}
                  className="size-7 rounded-[6px] text-muted-foreground hover:text-foreground"
                >
                  <ArrowUp className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={props.onMoveDown}
                  disabled={
                    props.index >= props.totalQuestions - 1 ||
                    props.isReordering ||
                    props.isSaving
                  }
                  aria-label={`Move question ${props.index + 1} down`}
                  className="size-7 rounded-[6px] text-muted-foreground hover:text-foreground"
                >
                  <ArrowDown className="size-3.5" />
                </Button>
              </div>
            ) : null}

            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => {
                if (isCreate) {
                  props.onDiscard();
                } else {
                  setConfirmDeleteOpen(true);
                }
              }}
              disabled={props.isSaving || (!isCreate && props.isDeleting)}
              aria-label={
                isCreate ? "Discard draft question" : "Delete question"
              }
              className="size-7 rounded-[6px] text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>

        {/* Expanded Editor Body */}
        {expanded ? (
          <form
            onSubmit={handleSubmit}
            className="space-y-4 border-t border-border bg-background/40 p-4 sm:p-5"
          >
            {/* Question Type & Marks Row */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Label className="text-[12px] font-semibold">
                    Question Type
                  </Label>
                  {!isCreate ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground">
                      <Lock className="size-2.5" />
                      Locked after creation
                    </span>
                  ) : null}
                </div>

                {isCreate ? (
                  <div
                    role="group"
                    aria-label="Select question type"
                    className="flex flex-wrap items-center gap-1 rounded-[8px] border border-border bg-background p-1"
                  >
                    {QUESTION_TYPE_OPTIONS.map((opt) => {
                      const active = questionType === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={active}
                          onClick={() => handleTypeChange(opt.value)}
                          className={cn(
                            "cursor-pointer rounded-[6px] px-2.5 py-1 text-[12px] font-medium transition-colors",
                            active
                              ? "bg-card font-semibold text-foreground shadow-xs ring-1 ring-border"
                              : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[12px] text-muted-foreground">
                    <span className="font-medium text-foreground">
                      {QUESTION_TYPE_LABELS[questionType]}
                    </span>{" "}
                    — Delete and recreate to change question type.
                  </p>
                )}
              </div>

              <div className="w-full space-y-1.5 sm:w-[130px]">
                <Label
                  htmlFor={
                    isCreate
                      ? `new-q-marks-${props.orderIndex}`
                      : `q-marks-${props.question.id}`
                  }
                  className="text-[12px] font-semibold"
                >
                  Marks
                </Label>
                <Input
                  id={
                    isCreate
                      ? `new-q-marks-${props.orderIndex}`
                      : `q-marks-${props.question.id}`
                  }
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={marksStr}
                  onChange={(e) => {
                    setValidationError(null);
                    setMarksStr(e.target.value);
                  }}
                  placeholder="1"
                  className="h-9 rounded-[8px] bg-card font-mono text-[13px]"
                />
              </div>
            </div>

            {/* Question Prompt */}
            <div className="space-y-1.5">
              <Label
                htmlFor={
                  isCreate
                    ? `new-q-text-${props.orderIndex}`
                    : `q-text-${props.question.id}`
                }
                className="text-[12px] font-semibold"
              >
                Question Prompt
              </Label>
              <Textarea
                id={
                  isCreate
                    ? `new-q-text-${props.orderIndex}`
                    : `q-text-${props.question.id}`
                }
                rows={3}
                value={questionText}
                onChange={(e) => {
                  setValidationError(null);
                  setQuestionText(e.target.value);
                }}
                placeholder="Write a clear, unambiguous question..."
                className="rounded-[8px] bg-card text-[13.5px] leading-[20px]"
              />
            </div>

            {/* Answer Options Editor */}
            {objective ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <Label className="text-[12px] font-semibold">
                    Answer Options{" "}
                    <span className="font-normal text-muted-foreground">
                      (select the single correct answer)
                    </span>
                  </Label>
                  {questionType === "MCQ" ? (
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {options.length} options
                    </span>
                  ) : (
                    <span className="font-mono text-[11px] text-muted-foreground">
                      Fixed 2 options
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  {options.map((opt, optIdx) => (
                    <div
                      key={opt.clientId}
                      className={cn(
                        "flex items-center gap-2.5 rounded-[8px] border p-2 transition-colors",
                        opt.isCorrect
                          ? "border-success/50 bg-success/6"
                          : "border-border bg-card",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectCorrect(opt.clientId)}
                        aria-label={`Mark option ${optIdx + 1} as correct`}
                        aria-pressed={Boolean(opt.isCorrect)}
                        title="Mark as correct option"
                        className={cn(
                          "flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors",
                          opt.isCorrect
                            ? "border-success bg-success text-white"
                            : "border-border bg-background text-transparent hover:border-primary",
                        )}
                      >
                        <Check className="size-3.5" />
                      </button>

                      <Input
                        value={opt.optionText}
                        onChange={(e) =>
                          handleOptionTextChange(opt.clientId, e.target.value)
                        }
                        placeholder={
                          questionType === "TRUE_FALSE"
                            ? optIdx === 0
                              ? "True"
                              : "False"
                            : `Option ${optIdx + 1}`
                        }
                        aria-label={`Option ${optIdx + 1} text`}
                        className="h-8 flex-1 border-transparent bg-transparent px-2 text-[13px] shadow-none focus-visible:border-input focus-visible:bg-background"
                      />

                      {questionType === "MCQ" ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => handleRemoveOption(opt.clientId)}
                          disabled={options.length <= 2}
                          title={
                            options.length <= 2
                              ? "MCQ questions must have at least 2 options"
                              : "Remove option"
                          }
                          aria-label={`Remove option ${optIdx + 1}`}
                          className="size-7 shrink-0 rounded-[6px] text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-35"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      ) : null}
                    </div>
                  ))}
                </div>

                {questionType === "MCQ" ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddOption}
                    className="h-8 rounded-[7px] border-dashed text-[12px] font-medium"
                  >
                    <Plus className="size-3.5" />
                    <span>Add Option</span>
                  </Button>
                ) : null}
              </div>
            ) : (
              <div className="flex items-start gap-2.5 rounded-[8px] border border-border bg-muted/40 p-3.5 text-[12.5px] text-muted-foreground">
                <Info className="mt-0.5 size-4 shrink-0 text-primary" />
                <p>
                  {questionType === "SHORT_ANSWER"
                    ? "Short answer"
                    : "Long answer"}{" "}
                  responses are queued for manual instructor review or
                  AI-assisted grading after student submission.
                </p>
              </div>
            )}

            {/* Inline Validation & Footer */}
            {validationError ? (
              <p className="text-[12px] font-medium text-destructive">
                {validationError}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleReset}
                disabled={props.isSaving || (!isCreate && !isDirty)}
                className="h-8 rounded-[7px] text-[12px]"
              >
                {isCreate ? "Discard" : "Reset"}
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={props.isSaving || (!isCreate && !isDirty)}
                className="h-8 rounded-[7px] bg-primary px-3.5 text-[12px] font-semibold text-primary-foreground hover:bg-primary/90"
              >
                {props.isSaving
                  ? isCreate
                    ? "Adding..."
                    : "Saving..."
                  : isCreate
                    ? "Add Question"
                    : "Save Question"}
              </Button>
            </div>
          </form>
        ) : null}
      </div>

      {!isCreate ? (
        <AlertDialog
          open={confirmDeleteOpen}
          onOpenChange={setConfirmDeleteOpen}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete question?</AlertDialogTitle>
              <AlertDialogDescription>
                This permanently removes Question {props.index + 1} and all of
                its answer options from this quiz.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  setConfirmDeleteOpen(false);
                  props.onDelete(props.question.id);
                }}
                disabled={props.isDeleting}
                className="bg-destructive text-white hover:bg-destructive/90"
              >
                {props.isDeleting ? "Deleting..." : "Delete Question"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
    </>
  );
}
