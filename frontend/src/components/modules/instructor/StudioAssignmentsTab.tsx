"use client";

import {
  BookOpen,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  FileText,
  Plus,
  Save,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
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
  useCreateAssignment,
  useDeleteAssignment,
  useLessonAssignments,
  useUpdateAssignment,
} from "@/hooks/assignment.hooks";
import { formatDateShort } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type {
  AssignmentRecord,
  UpdateAssignmentPayload,
} from "@/types/assignment.types";
import type { InstructorModule } from "@/types/instructor.types";

interface StudioAssignmentsTabProps {
  courseId: string;
  modules: InstructorModule[];
  initialLessonId?: string | null;
  onSavingChange?: (saving: boolean) => void;
  onSelectedAssignmentChange?: (hasAssignment: boolean) => void;
}

function fmtMarks(val: number | string | null | undefined): string {
  if (val === null || val === undefined || val === "") return "";
  const num = Number(val);
  if (!Number.isFinite(num)) return "";
  return Number.isInteger(num) ? String(num) : num.toFixed(2).replace(/\.?0+$/, "");
}

function isoToLocalInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function localInputToIso(localVal: string): string | null {
  if (!localVal.trim()) return null;
  const d = new Date(localVal);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function isFutureIso(iso: string): boolean {
  return new Date(iso).getTime() > Date.now();
}

function isPastDeadline(iso?: string | null): boolean {
  if (!iso) return false;
  const ms = new Date(iso).getTime();
  return Number.isFinite(ms) && ms < Date.now();
}

function AssignmentEditorPane({
  assignment,
  lessonId,
  moduleIndex,
  lessonIndex,
  lessonTitle,
  onDeleted,
  onSavingChange,
}: {
  assignment: AssignmentRecord;
  lessonId: string;
  moduleIndex: number;
  lessonIndex: number;
  lessonTitle: string;
  onDeleted: () => void;
  onSavingChange?: (saving: boolean) => void;
}) {
  const updateMutation = useUpdateAssignment(lessonId);
  const deleteMutation = useDeleteAssignment(lessonId);

  const initialDeadlineInput = isoToLocalInput(assignment.deadline);

  const [title, setTitle] = useState(assignment.title);
  const [description, setDescription] = useState(assignment.description ?? "");
  const [totalMarksStr, setTotalMarksStr] = useState(fmtMarks(assignment.totalMarks));
  const [deadlineStr, setDeadlineStr] = useState(initialDeadlineInput);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const deadlineChanged = deadlineStr !== initialDeadlineInput;
  const isDirty =
    title.trim() !== assignment.title.trim() ||
    description.trim() !== (assignment.description ?? "").trim() ||
    totalMarksStr.trim() !== fmtMarks(assignment.totalMarks) ||
    deadlineChanged;

  const submissionCount = assignment._count?.submissions ?? 0;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 3 || trimmedTitle.length > 255) {
      toast.error("Invalid Title", {
        description: "Assignment title must be between 3 and 255 characters.",
      });
      return;
    }

    let totalMarks: number | null = null;
    if (totalMarksStr.trim() !== "") {
      const parsed = Number(totalMarksStr);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        toast.error("Invalid Total Marks", {
          description: "Total marks must be a positive number.",
        });
        return;
      }
      totalMarks = parsed;
    }

    const payload: UpdateAssignmentPayload = {
      title: trimmedTitle,
      description: description.trim() ? description.trim() : null,
      totalMarks,
    };

    // Only send deadline if changed so editing an already-past assignment won't 400.
    if (deadlineChanged) {
      if (deadlineStr.trim() === "") {
        payload.deadline = null;
      } else {
        const nextIso = localInputToIso(deadlineStr);
        if (!nextIso || !isFutureIso(nextIso)) {
          toast.error("Invalid Deadline", {
            description: "New assignment deadline must be in the future.",
          });
          return;
        }
        payload.deadline = nextIso;
      }
    }

    onSavingChange?.(true);
    updateMutation.mutate(
      { assignmentId: assignment.id, payload },
      { onSettled: () => onSavingChange?.(false) },
    );
  };

  return (
    <>
      <form
        id="studio-assignment-form"
        onSubmit={handleSave}
        className="flex min-w-0 flex-1 flex-col overflow-y-auto bg-card"
      >
        <div className="space-y-6 p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="font-mono text-[11px] font-medium text-muted-foreground">
                Module {String(moduleIndex + 1).padStart(2, "0")} / Lesson{" "}
                {moduleIndex + 1}.{lessonIndex + 1} · {lessonTitle}
              </p>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                aria-label="Assignment title"
                placeholder="Assignment title"
                className="h-10 rounded-[8px] border-transparent bg-transparent px-0 font-heading text-[22px] font-bold tracking-[-0.02em] text-foreground shadow-none focus-visible:border-input focus-visible:bg-background focus-visible:px-3"
              />
            </div>

            <div className="flex shrink-0 items-center gap-2 pt-3">
              {isDirty ? (
                <span className="rounded-full bg-warning/12 px-2.5 py-0.5 text-[11px] font-semibold text-warning">
                  Unsaved
                </span>
              ) : null}

              <Button
                type="submit"
                size="sm"
                disabled={updateMutation.isPending || !isDirty}
                className="h-8 rounded-[7px] bg-primary px-3 text-[12px] font-semibold text-primary-foreground hover:bg-primary/90"
              >
                <Save className="size-3.5" />
                <span>
                  {updateMutation.isPending ? "Saving..." : "Save Assignment"}
                </span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={() => setConfirmDeleteOpen(true)}
                aria-label="Delete assignment"
                className="size-8 rounded-[7px] text-muted-foreground hover:border-destructive/40 hover:text-destructive"
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="assignment-description"
              className="text-[12px] font-semibold"
            >
              Assignment Brief / Instructions
            </Label>
            <Textarea
              id="assignment-description"
              rows={6}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the task, deliverables, rubric expectations, and acceptable file types..."
              className="rounded-[8px] bg-background text-[13.5px] leading-[21px]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label
                htmlFor="assignment-total-marks"
                className="text-[12px] font-semibold"
              >
                Total Marks
              </Label>
              <Input
                id="assignment-total-marks"
                type="number"
                min="0.5"
                step="0.5"
                value={totalMarksStr}
                onChange={(e) => setTotalMarksStr(e.target.value)}
                placeholder="Optional (e.g. 100)"
                className="h-9 rounded-[8px] bg-background font-mono text-[13px]"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="assignment-deadline"
                  className="text-[12px] font-semibold"
                >
                  Deadline
                </Label>
                {deadlineStr ? (
                  <button
                    type="button"
                    onClick={() => setDeadlineStr("")}
                    className="inline-flex cursor-pointer items-center gap-0.5 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3" />
                    Clear
                  </button>
                ) : null}
              </div>
              <Input
                id="assignment-deadline"
                type="datetime-local"
                value={deadlineStr}
                onChange={(e) => setDeadlineStr(e.target.value)}
                className="h-9 rounded-[8px] bg-background font-mono text-[12.5px]"
              />
              {assignment.deadline && !deadlineChanged && isPastDeadline(assignment.deadline) ? (
                <p className="text-[11px] text-warning">
                  Deadline has passed — new submissions are marked LATE.
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded-[8px] border border-border bg-background/70 px-4 py-3 text-[12px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
              <Users className="size-3.5 text-primary" />
              {submissionCount} submission{submissionCount === 1 ? "" : "s"}
            </span>
            <span>·</span>
            <span className="font-mono text-[11.5px]">
              Created {formatDateShort(assignment.createdAt)}
            </span>
          </div>
        </div>
      </form>

      <AlertDialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete assignment?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes &ldquo;{assignment.title}&rdquo; and all
              student submissions.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                deleteMutation.mutate(assignment.id, {
                  onSuccess: () => {
                    setConfirmDeleteOpen(false);
                    onDeleted();
                  },
                });
              }}
              disabled={deleteMutation.isPending}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete Assignment"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function StudioAssignmentsTab({
  modules,
  initialLessonId = null,
  onSavingChange,
  onSelectedAssignmentChange,
}: StudioAssignmentsTabProps) {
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
      moduleIndex: number;
      lessonIndex: number;
      lessonId: string;
      title: string;
    }> = [];
    sortedModules.forEach((mod, modIdx) => {
      mod.lessons.forEach((lesson, lessonIdx) => {
        list.push({
          moduleIndex: modIdx,
          lessonIndex: lessonIdx,
          lessonId: lesson.id,
          title: lesson.title,
        });
      });
    });
    return list;
  }, [sortedModules]);

  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(() => {
    if (
      initialLessonId &&
      flatLessons.some((l) => l.lessonId === initialLessonId)
    ) {
      return initialLessonId;
    }
    return flatLessons[0]?.lessonId ?? null;
  });

  const [collapsedModuleIds, setCollapsedModuleIds] = useState<
    Record<string, boolean>
  >({});
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<
    string | null
  >(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newTotalMarks, setNewTotalMarks] = useState("");
  const [newDeadline, setNewDeadline] = useState("");

  const activeLessonMeta = useMemo(() => {
    if (selectedLessonId) {
      const found = flatLessons.find((l) => l.lessonId === selectedLessonId);
      if (found) return found;
    }
    return flatLessons[0] ?? null;
  }, [flatLessons, selectedLessonId]);

  const activeLessonId = activeLessonMeta?.lessonId ?? null;
  const assignmentsQuery = useLessonAssignments(activeLessonId);
  const assignments = useMemo(
    () => assignmentsQuery.data?.data ?? [],
    [assignmentsQuery.data?.data],
  );

  const activeAssignment = useMemo(() => {
    if (selectedAssignmentId) {
      const match = assignments.find((a) => a.id === selectedAssignmentId);
      if (match) return match;
    }
    return assignments[0] ?? null;
  }, [assignments, selectedAssignmentId]);

  useEffect(() => {
    onSelectedAssignmentChange?.(Boolean(activeAssignment));
  }, [activeAssignment, onSelectedAssignmentChange]);

  const createMutation = useCreateAssignment(activeLessonId);

  const openCreateDialog = () => {
    setNewTitle("");
    setNewDescription("");
    setNewTotalMarks("");
    setNewDeadline("");
    setCreateDialogOpen(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLessonId) return;

    const trimmedTitle = newTitle.trim();
    if (trimmedTitle.length < 3 || trimmedTitle.length > 255) {
      toast.error("Invalid Title", {
        description: "Assignment title must be between 3 and 255 characters.",
      });
      return;
    }

    let totalMarks: number | undefined;
    if (newTotalMarks.trim() !== "") {
      const parsed = Number(newTotalMarks);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        toast.error("Invalid Total Marks", {
          description: "Total marks must be a positive number.",
        });
        return;
      }
      totalMarks = parsed;
    }

    let deadlineIso: string | undefined;
    if (newDeadline.trim() !== "") {
      const converted = localInputToIso(newDeadline);
      if (!converted || !isFutureIso(converted)) {
        toast.error("Invalid Deadline", {
          description: "Assignment deadline must be in the future.",
        });
        return;
      }
      deadlineIso = converted;
    }

    createMutation.mutate(
      {
        lessonId: activeLessonId,
        title: trimmedTitle,
        description: newDescription.trim() || undefined,
        totalMarks,
        deadline: deadlineIso,
      },
      {
        onSuccess: (res) => {
          setCreateDialogOpen(false);
          if (res.data?.id) {
            setSelectedAssignmentId(res.data.id);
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
          Assignments are linked to lessons. Add a module and at least one
          lesson in the Curriculum &amp; Lessons tab first.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-1 flex-col lg:flex-row">
        {/* Left Sidebar */}
        <aside className="flex w-full shrink-0 flex-col border-b border-border bg-background/60 lg:w-[330px] lg:border-r lg:border-b-0">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div>
              <h2 className="font-heading text-[13.5px] font-bold text-foreground">
                Lesson Assignments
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
              onClick={openCreateDialog}
              className="h-7 rounded-[6px] bg-primary px-2.5 text-[11.5px] font-semibold text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="size-3.5" />
              <span>New</span>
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
                    onClick={() =>
                      setCollapsedModuleIds((prev) => ({
                        ...prev,
                        [mod.id]: !prev[mod.id],
                      }))
                    }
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
                                onClick={() => {
                                  if (lesson.id !== activeLessonId) {
                                    setSelectedLessonId(lesson.id);
                                    setSelectedAssignmentId(null);
                                  }
                                }}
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
                                  <span className="truncate">{lesson.title}</span>
                                </span>
                                {isLessonActive && !assignmentsQuery.isLoading ? (
                                  <span className="shrink-0 rounded-full bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
                                    {assignments.length}
                                  </span>
                                ) : null}
                              </button>

                              {isLessonActive ? (
                                <div className="ml-3 space-y-1 border-l border-border pl-2.5">
                                  {assignmentsQuery.isLoading ? (
                                    <Skeleton className="h-8 w-full rounded-[6px]" />
                                  ) : assignmentsQuery.isError ? (
                                    <div className="rounded-[6px] border border-destructive/30 bg-destructive/5 p-2 text-[11.5px] text-destructive">
                                      <p className="font-medium">
                                        Could not load assignments
                                      </p>
                                      <button
                                        type="button"
                                        onClick={() => assignmentsQuery.refetch()}
                                        className="mt-1 cursor-pointer font-semibold underline"
                                      >
                                        Retry
                                      </button>
                                    </div>
                                  ) : assignments.length === 0 ? (
                                    <p className="px-1.5 py-1 text-[11.5px] text-muted-foreground">
                                      No assignments yet
                                    </p>
                                  ) : (
                                    assignments.map((item) => {
                                      const active =
                                        item.id === activeAssignment?.id;
                                      return (
                                        <button
                                          key={item.id}
                                          type="button"
                                          onClick={() =>
                                            setSelectedAssignmentId(item.id)
                                          }
                                          className={cn(
                                            "flex w-full cursor-pointer flex-col gap-0.5 rounded-[6px] border px-2.5 py-1.5 text-left transition-colors",
                                            active
                                              ? "border-primary/40 bg-card shadow-xs"
                                              : "border-transparent hover:bg-muted/70",
                                          )}
                                        >
                                          <span
                                            className={cn(
                                              "truncate text-[12px]",
                                              active
                                                ? "font-semibold text-foreground"
                                                : "font-medium text-foreground/85",
                                            )}
                                          >
                                            {item.title}
                                          </span>
                                          <span className="flex flex-wrap items-center gap-2 font-mono text-[10px] text-muted-foreground">
                                            <span>
                                              {item._count?.submissions ?? 0} sub
                                            </span>
                                            {item.totalMarks !== null &&
                                            item.totalMarks !== undefined ? (
                                              <span>
                                                {fmtMarks(item.totalMarks)} pts
                                              </span>
                                            ) : null}
                                            {item.deadline ? (
                                              <span
                                                className={cn(
                                                  "inline-flex items-center gap-0.5",
                                                  isPastDeadline(item.deadline) &&
                                                    "text-warning",
                                                )}
                                              >
                                                <CalendarClock className="size-2.5" />
                                                {formatDateShort(item.deadline)}
                                              </span>
                                            ) : null}
                                          </span>
                                        </button>
                                      );
                                    })
                                  )}

                                  <button
                                    type="button"
                                    onClick={openCreateDialog}
                                    className="flex w-full cursor-pointer items-center gap-1 rounded-[6px] px-2 py-1.5 text-[11.5px] font-medium text-primary transition-colors hover:bg-primary/8"
                                  >
                                    <Plus className="size-3" />
                                    <span>Add assignment</span>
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

        {/* Right Editor Pane */}
        {assignmentsQuery.isError ? (
          <div className="flex flex-1 items-center justify-center bg-card p-8">
            <AdminErrorState
              title="Could not load lesson assignments"
              message={getAdminApiError(
                assignmentsQuery.error,
                "The assignments endpoint may not be mounted yet or you do not have access.",
              )}
              onRetry={() => assignmentsQuery.refetch()}
            />
          </div>
        ) : assignmentsQuery.isLoading ? (
          <div className="flex-1 space-y-4 bg-card p-7">
            <Skeleton className="h-12 w-2/3 rounded-[8px]" />
            <Skeleton className="h-44 w-full rounded-[10px]" />
          </div>
        ) : !activeAssignment ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3.5 bg-card p-10 text-center">
            <div className="flex size-12 items-center justify-center rounded-[12px] border border-border bg-muted text-muted-foreground">
              <FileText className="size-5" />
            </div>
            <div className="space-y-1">
              <p className="font-heading text-[16px] font-semibold text-foreground">
                No assignments for &ldquo;{activeLessonMeta?.title}&rdquo;
              </p>
              <p className="max-w-sm text-[13px] text-muted-foreground">
                Create an assignment brief with optional total marks and a
                submission deadline.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={openCreateDialog}
              className="mt-1 h-9 rounded-[8px] bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="size-3.5" />
              <span>Create First Assignment</span>
            </Button>
          </div>
        ) : (
          <AssignmentEditorPane
            key={`${activeAssignment.id}-${activeAssignment.title}-${activeAssignment.deadline ?? ""}-${activeAssignment.totalMarks ?? ""}`}
            assignment={activeAssignment}
            lessonId={activeLessonId as string}
            moduleIndex={activeLessonMeta?.moduleIndex ?? 0}
            lessonIndex={activeLessonMeta?.lessonIndex ?? 0}
            lessonTitle={activeLessonMeta?.title ?? ""}
            onDeleted={() => setSelectedAssignmentId(null)}
            onSavingChange={onSavingChange}
          />
        )}
      </div>

      {/* Create Assignment Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Assignment</DialogTitle>
            <DialogDescription>
              Link a new assignment to{" "}
              <span className="font-medium text-foreground">
                {activeLessonMeta?.title}
              </span>
              .
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="create-asg-title" className="text-[12.5px]">
                Title *
              </Label>
              <Input
                id="create-asg-title"
                autoFocus
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Week 2 Architecture Write-up"
                className="h-9 rounded-[8px]"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="create-asg-desc" className="text-[12.5px]">
                Brief / Instructions
              </Label>
              <Textarea
                id="create-asg-desc"
                rows={4}
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Outline the deliverables and grading expectations..."
                className="rounded-[8px]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="create-asg-marks" className="text-[12px]">
                  Total Marks
                </Label>
                <Input
                  id="create-asg-marks"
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
                <Label htmlFor="create-asg-deadline" className="text-[12px]">
                  Deadline
                </Label>
                <Input
                  id="create-asg-deadline"
                  type="datetime-local"
                  value={newDeadline}
                  onChange={(e) => setNewDeadline(e.target.value)}
                  className="h-9 rounded-[8px] font-mono text-[12px]"
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateDialogOpen(false)}
                disabled={createMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {createMutation.isPending
                  ? "Creating..."
                  : "Create Assignment"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
