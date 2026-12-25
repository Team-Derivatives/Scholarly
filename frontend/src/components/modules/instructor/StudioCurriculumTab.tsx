"use client";

import {
  ArrowDown,
  ArrowUp,
  Bold,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Code2,
  FileText,
  Film,
  GripVertical,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AdminSwitch } from "@/components/admin/AdminStateViews";
import { LessonVideoPlayer } from "@/components/common";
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
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  useCreateLesson,
  useCreateModule,
  useDeleteLesson,
  useDeleteModule,
  useLessonDetail,
  useReorderLessons,
  useReorderModules,
  useUpdateLesson,
  useUpdateModule,
} from "@/hooks/instructor.hooks";
import { useCloudinaryUpload } from "@/hooks/upload.hooks";
import { cn } from "@/lib/utils";
import type {
  InstructorLesson,
  InstructorModule,
} from "@/types/instructor.types";
import {
  formatDurationInput,
  insertMarkdownSyntax,
  type MarkdownToken,
  parseDurationInput,
  reorderArray,
} from "./instructor.utils";
import { LessonAiGeneratorDialog } from "./LessonAiGeneratorDialog";
import type { AiGenerationType } from "@/types/ai.types";

const ALLOWED_VIDEO_TYPES = [
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/ogg",
];
const MAX_VIDEO_BYTES = 500 * 1024 * 1024;

function MarkdownPreview({ content }: { content: string }) {
  const blocks = content.split(/\n{2,}/).filter((b) => b.trim().length > 0);
  if (blocks.length === 0) {
    return (
      <p className="text-[13px] text-muted-foreground italic">
        Nothing to preview yet.
      </p>
    );
  }

  return (
    <div className="space-y-3 text-[13.5px] leading-[22px] text-foreground">
      {blocks.map((block, idx) => {
        const trimmed = block.trim();
        if (trimmed.startsWith("```")) {
          const code = trimmed
            .replace(/^```[^\n]*\n?/, "")
            .replace(/\n?```$/, "");
          return (
            <pre
              key={idx}
              className="overflow-x-auto rounded-[8px] border border-border bg-muted p-3.5 font-mono text-[12px] leading-[19px]"
            >
              <code>{code}</code>
            </pre>
          );
        }
        if (trimmed.startsWith("### ")) {
          return (
            <h4 key={idx} className="font-heading text-[15px] font-semibold">
              {trimmed.slice(4)}
            </h4>
          );
        }
        if (trimmed.startsWith("## ")) {
          return (
            <h3 key={idx} className="font-heading text-[17px] font-bold">
              {trimmed.slice(3)}
            </h3>
          );
        }
        if (trimmed.startsWith("- ")) {
          const items = trimmed
            .split("\n")
            .map((l) => l.replace(/^-\s+/, "").trim())
            .filter(Boolean);
          return (
            <ul key={idx} className="list-disc space-y-1 pl-5">
              {items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={idx} className="whitespace-pre-wrap">
            {trimmed}
          </p>
        );
      })}
    </div>
  );
}

interface LessonEditorPaneProps {
  courseId: string;
  moduleIndex: number;
  lessonIndex: number;
  lesson: InstructorLesson;
  onDeleted: () => void;
  onSavingChange?: (saving: boolean) => void;
  onManageQuizzes?: (lessonId: string) => void;
  onManageAssignments?: (lessonId: string) => void;
}

function LessonEditorPane({
  courseId,
  moduleIndex,
  lessonIndex,
  lesson,
  onDeleted,
  onSavingChange,
  onManageQuizzes,
  onManageAssignments,
}: LessonEditorPaneProps) {
  const updateLessonMutation = useUpdateLesson(courseId);
  const deleteLessonMutation = useDeleteLesson(courseId);
  const lessonDetailQuery = useLessonDetail(lesson.id);

  const [aiDialogOpen, setAiDialogOpen] = useState(false);
  const [aiDefaultType, setAiDefaultType] =
    useState<AiGenerationType>("SUMMARY");

  const [title, setTitle] = useState(lesson.title);
  const [videoUrl, setVideoUrl] = useState(lesson.videoUrl ?? "");
  const [durationStr, setDurationStr] = useState(
    formatDurationInput(lesson.duration),
  );
  const [content, setContent] = useState(lesson.content ?? "");
  const [isPublished, setIsPublished] = useState(Boolean(lesson.isPublished));
  const [isPreview, setIsPreview] = useState(Boolean(lesson.isPreview));
  const [editorMode, setEditorMode] = useState<"write" | "preview">("write");
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const videoUpload = useCloudinaryUpload({
    folder: "lesson-videos",
    resourceType: "video",
    acceptTypes: ALLOWED_VIDEO_TYPES,
    maxSizeBytes: MAX_VIDEO_BYTES,
    onSuccess: (url) => {
      setVideoUrl(url);
      toast.success("Video Uploaded", {
        description: "Click Save Lesson to attach it to this lesson.",
      });
    },
    onError: (msg) => {
      toast.error("Video Upload Failed", { description: msg });
    },
  });

  const cachedSummary = lessonDetailQuery.data?.data?.summary ?? null;

  const handleToolbarClick = (token: MarkdownToken) => {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? content.length;
    const end = el?.selectionEnd ?? content.length;
    const { nextText, cursorPos } = insertMarkdownSyntax(
      content,
      start,
      end,
      token,
    );
    setContent(nextText);
    setEditorMode("write");
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(cursorPos, cursorPos);
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 2) {
      toast.error("Invalid Title", {
        description: "Lesson title must be at least 2 characters.",
      });
      return;
    }

    const trimmedVideo = videoUrl.trim();
    if (trimmedVideo) {
      try {
        new URL(trimmedVideo);
      } catch {
        toast.error("Invalid Video URL", {
          description: "Please enter a valid video URL or leave it blank.",
        });
        return;
      }
    }

    let parsedDuration: number | null = null;
    if (durationStr.trim()) {
      parsedDuration = parseDurationInput(durationStr);
      if (parsedDuration === null) {
        toast.error("Invalid Duration", {
          description: "Use MM:SS (e.g. 18:45), H:MM:SS, or seconds.",
        });
        return;
      }
    }

    onSavingChange?.(true);
    updateLessonMutation.mutate(
      {
        lessonId: lesson.id,
        payload: {
          title: trimmedTitle,
          videoUrl: trimmedVideo || null,
          duration: parsedDuration,
          content: content.trim() ? content : null,
          isPublished,
          isPreview,
        },
      },
      {
        onSettled: () => onSavingChange?.(false),
      },
    );
  };

  const handleConfirmDelete = () => {
    deleteLessonMutation.mutate(lesson.id, {
      onSuccess: () => {
        setConfirmDeleteOpen(false);
        onDeleted();
      },
    });
  };

  return (
    <>
      <form
        id="studio-lesson-form"
        onSubmit={handleSave}
        className="flex min-w-0 flex-1 flex-col bg-card"
      >
        <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-7">
          {/* Lesson Header */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="font-mono text-[11px] font-medium text-muted-foreground">
                Module {String(moduleIndex + 1).padStart(2, "0")} / Lesson{" "}
                {moduleIndex + 1}.{lessonIndex + 1}
              </p>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                aria-label="Lesson title"
                placeholder="Lesson title"
                className="h-10 rounded-[8px] border-transparent bg-transparent px-0 font-heading text-[22px] font-bold tracking-[-0.02em] text-foreground shadow-none focus-visible:border-input focus-visible:bg-background focus-visible:px-3"
              />
            </div>

            <div className="flex shrink-0 items-center gap-3 pt-4">
              <div className="flex items-center gap-2">
                <span className="text-[12.5px] font-medium text-foreground">
                  Free Preview
                </span>
                <AdminSwitch
                  checked={isPreview}
                  onCheckedChange={setIsPreview}
                  ariaLabel="Toggle lesson free preview status"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[12.5px] font-medium text-foreground">
                  Published
                </span>
                <AdminSwitch
                  checked={isPublished}
                  onCheckedChange={setIsPublished}
                  ariaLabel="Toggle lesson published status"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={() => setConfirmDeleteOpen(true)}
                aria-label="Delete lesson"
                className="rounded-[8px] text-muted-foreground hover:border-destructive/40 hover:text-destructive"
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          </div>

          {/* Video Section */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-[290px_minmax(0,1fr)]">
            <div className="relative aspect-video overflow-hidden rounded-[10px] border border-border bg-[#09090b]">
              {videoUpload.previewUrl || videoUrl ? (
                <LessonVideoPlayer
                  src={videoUpload.previewUrl || videoUrl}
                  title={title || "Lesson video preview"}
                  className="h-full w-full"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#99f6e4]">
                  <Film className="size-6 opacity-80" />
                  <span className="font-mono text-[11px] text-[#a1a1aa]">
                    No video attached
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <Label
                  htmlFor="lesson-video-url"
                  className="text-[12px] font-semibold"
                >
                  Video URL (Cloudinary)
                </Label>
                <Input
                  id="lesson-video-url"
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://res.cloudinary.com/..."
                  className="h-9 rounded-[8px] bg-background font-mono text-[12px]"
                />
              </div>

              <div className="flex flex-wrap items-end gap-2.5">
                <div className="w-[120px] space-y-1.5">
                  <Label
                    htmlFor="lesson-duration"
                    className="text-[12px] font-semibold"
                  >
                    Duration
                  </Label>
                  <Input
                    id="lesson-duration"
                    value={durationStr}
                    onChange={(e) => setDurationStr(e.target.value)}
                    placeholder="18:45"
                    className="h-9 rounded-[8px] bg-background font-mono text-[12.5px]"
                  />
                </div>

                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,video/ogg"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) void videoUpload.upload(file);
                  }}
                />

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={videoUpload.isUploading}
                  onClick={() => videoInputRef.current?.click()}
                  className="h-9 rounded-[8px] px-3 text-[12.5px] font-semibold"
                >
                  <Upload className="size-3.5" />
                  <span>
                    {videoUpload.isUploading ? "Uploading..." : "Upload Video"}
                  </span>
                </Button>

                {videoUrl ? (
                  <button
                    type="button"
                    onClick={() => {
                      setVideoUrl("");
                      videoUpload.reset();
                    }}
                    className="h-9 cursor-pointer px-2 text-[12px] font-medium text-destructive hover:underline"
                  >
                    Remove
                  </button>
                ) : null}
              </div>

              {videoUpload.isUploading ? (
                <div className="space-y-1 rounded-[8px] border border-border bg-muted/40 px-3 py-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="truncate font-medium text-foreground">
                      {videoUpload.status === "signing"
                        ? "Preparing signed upload..."
                        : `Uploading ${videoUpload.fileName ?? "video"}`}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-muted-foreground tabular-nums">
                        {videoUpload.progress}%
                      </span>
                      <button
                        type="button"
                        onClick={videoUpload.abort}
                        aria-label="Cancel video upload"
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  </div>
                  <Progress value={videoUpload.progress} className="gap-0" />
                </div>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  Direct signed upload to Cloudinary · MP4 or WebM up to 500 MB
                </p>
              )}
            </div>
          </div>

          {/* Markdown Content Editor */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label
                htmlFor="lesson-markdown"
                className="text-[12.5px] font-semibold"
              >
                Lesson Content (Markdown)
              </Label>
              <span className="font-mono text-[11px] text-muted-foreground">
                {content.length} chars
              </span>
            </div>

            <div className="overflow-hidden rounded-[10px] border border-border bg-background">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-3 py-2">
                <div className="flex items-center gap-1">
                  {(
                    [
                      { token: "h2", icon: Heading2, label: "Heading 2" },
                      { token: "h3", icon: Heading3, label: "Heading 3" },
                      { token: "bold", icon: Bold, label: "Bold" },
                      { token: "italic", icon: Italic, label: "Italic" },
                      { token: "code", icon: Code2, label: "Code block" },
                      { token: "list", icon: List, label: "Bullet list" },
                      { token: "link", icon: Link2, label: "Link" },
                    ] as const
                  ).map(({ token, icon: Icon, label }) => (
                    <button
                      key={token}
                      type="button"
                      title={label}
                      aria-label={label}
                      onClick={() => handleToolbarClick(token)}
                      className="flex size-7 cursor-pointer items-center justify-center rounded-[6px] text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
                    >
                      <Icon className="size-3.5" />
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-0.5 rounded-[7px] border border-border bg-card p-0.5">
                  {(["write", "preview"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setEditorMode(mode)}
                      className={cn(
                        "cursor-pointer rounded-[5px] px-2.5 py-1 text-[11.5px] font-medium capitalize transition-colors",
                        editorMode === mode
                          ? "bg-muted font-semibold text-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              {editorMode === "write" ? (
                <textarea
                  ref={textareaRef}
                  id="lesson-markdown"
                  rows={10}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="## Key Concepts&#10;&#10;Write lesson notes, code blocks, and takeaways in Markdown..."
                  className="w-full resize-y bg-transparent p-4 font-mono text-[13px] leading-[21px] text-foreground placeholder:text-muted-foreground focus:outline-none"
                />
              ) : (
                <div className="min-h-[240px] p-4">
                  <MarkdownPreview content={content} />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom AI Lesson Assist Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/35 px-5 py-3.5 sm:px-7">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-[8px] bg-primary/12 text-primary">
              <Sparkles className="size-4" />
            </div>
            <div>
              <p className="text-[12.5px] font-semibold text-foreground">
                AI Lesson Assist
              </p>
              <p className="text-[11px] text-muted-foreground">
                {cachedSummary
                  ? "Summary cached for this lesson"
                  : "Generate lesson summaries or draft quizzes with AI"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onManageQuizzes ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onManageQuizzes(lesson.id)}
                className="h-8 rounded-[7px] text-[12px] font-semibold"
              >
                <ClipboardList className="size-3.5" />
                <span>Manage Quizzes</span>
              </Button>
            ) : null}
            {onManageAssignments ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onManageAssignments(lesson.id)}
                className="h-8 rounded-[7px] text-[12px] font-semibold"
              >
                <FileText className="size-3.5" />
                <span>Assignments</span>
              </Button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setAiDefaultType("SUMMARY");
                setAiDialogOpen(true);
              }}
              className="h-8 rounded-[7px] text-[12px] font-semibold"
            >
              AI Summary
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setAiDefaultType("QUIZ");
                setAiDialogOpen(true);
              }}
              className="h-8 rounded-[7px] text-[12px] font-semibold"
            >
              AI Quiz
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setAiDefaultType("QUESTION");
                setAiDialogOpen(true);
              }}
              className="h-8 rounded-[7px] text-[12px] font-semibold"
            >
              Practice Q&amp;A
            </Button>
            {cachedSummary ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSummaryOpen(true)}
                className="h-8 rounded-[7px] text-[12px] font-semibold text-primary"
              >
                View Summary
              </Button>
            ) : null}
          </div>
        </div>
      </form>

      <LessonAiGeneratorDialog
        open={aiDialogOpen}
        onOpenChange={setAiDialogOpen}
        lessonId={lesson.id}
        lessonTitle={lesson.title}
        defaultType={aiDefaultType}
        onQuizImported={() => onManageQuizzes?.(lesson.id)}
      />

      {/* Delete Lesson Dialog */}
      <AlertDialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete lesson?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes &ldquo;{lesson.title}&rdquo; from this
              module.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={deleteLessonMutation.isPending}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleteLessonMutation.isPending ? "Deleting..." : "Delete Lesson"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Cached Summary Modal */}
      <Dialog open={summaryOpen} onOpenChange={setSummaryOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-[17px]">
              Lesson Summary
            </DialogTitle>
            <DialogDescription>{lesson.title}</DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto rounded-[8px] border border-border bg-muted/30 p-4 text-[13.5px] leading-relaxed whitespace-pre-wrap text-foreground">
            {cachedSummary?.summary}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

interface StudioCurriculumTabProps {
  courseId: string;
  modules: InstructorModule[];
  onSavingChange?: (saving: boolean) => void;
  onManageQuizzes?: (lessonId: string) => void;
  onManageAssignments?: (lessonId: string) => void;
}

export function StudioCurriculumTab({
  courseId,
  modules,
  onSavingChange,
  onManageQuizzes,
  onManageAssignments,
}: StudioCurriculumTabProps) {
  const createModuleMutation = useCreateModule(courseId);
  const updateModuleMutation = useUpdateModule(courseId);
  const reorderModulesMutation = useReorderModules(courseId);
  const deleteModuleMutation = useDeleteModule(courseId);
  const createLessonMutation = useCreateLesson(courseId);
  const reorderLessonsMutation = useReorderLessons(courseId);

  const sortedModules = useMemo(
    () =>
      [...modules]
        .sort((a, b) => a.orderIndex - b.orderIndex)
        .map((m) => ({
          ...m,
          lessons: [...(m.lessons ?? [])].sort(
            (a, b) => a.orderIndex - b.orderIndex,
          ),
        })),
    [modules],
  );

  const firstLessonId = sortedModules[0]?.lessons[0]?.id ?? null;

  const [collapsedModules, setCollapsedModules] = useState<
    Record<string, boolean>
  >({});
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(
    firstLessonId,
  );
  const [addingModule, setAddingModule] = useState(false);
  const [newModuleTitle, setNewModuleTitle] = useState("");
  const [editingModuleId, setEditingModuleId] = useState<string | null>(null);
  const [editingModuleTitle, setEditingModuleTitle] = useState("");
  const [deleteModuleTarget, setDeleteModuleTarget] =
    useState<InstructorModule | null>(null);
  const [addingLessonForModuleId, setAddingLessonForModuleId] = useState<
    string | null
  >(null);
  const [newLessonTitle, setNewLessonTitle] = useState("");

  // Drag-and-drop state
  const [dragModuleId, setDragModuleId] = useState<string | null>(null);
  const [dropModuleId, setDropModuleId] = useState<string | null>(null);
  const [dragLesson, setDragLesson] = useState<{
    moduleId: string;
    lessonId: string;
  } | null>(null);
  const [dropLessonId, setDropLessonId] = useState<string | null>(null);

  let activeSelection: {
    moduleIndex: number;
    lessonIndex: number;
    lesson: InstructorLesson;
  } | null = null;
  const targetLessonId = selectedLessonId ?? firstLessonId;
  for (let mIdx = 0; mIdx < sortedModules.length; mIdx += 1) {
    const mod = sortedModules[mIdx];
    const lIdx = mod.lessons.findIndex((l) => l.id === targetLessonId);
    if (lIdx !== -1) {
      activeSelection = {
        moduleIndex: mIdx,
        lessonIndex: lIdx,
        lesson: mod.lessons[lIdx],
      };
      break;
    }
  }

  const isSyncing =
    reorderModulesMutation.isPending || reorderLessonsMutation.isPending;

  const handleAddModule = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newModuleTitle.trim();
    if (title.length < 2) return;
    createModuleMutation.mutate(
      { title, orderIndex: sortedModules.length },
      {
        onSuccess: () => {
          setNewModuleTitle("");
          setAddingModule(false);
        },
      },
    );
  };

  const handleSaveModuleRename = (moduleId: string) => {
    const title = editingModuleTitle.trim();
    if (title.length < 2) {
      setEditingModuleId(null);
      return;
    }
    updateModuleMutation.mutate(
      { moduleId, payload: { title } },
      {
        onSuccess: () => setEditingModuleId(null),
      },
    );
  };

  const handleAddLesson = (e: React.FormEvent, moduleId: string) => {
    e.preventDefault();
    const title = newLessonTitle.trim();
    if (title.length < 2) return;
    const mod = sortedModules.find((m) => m.id === moduleId);
    createLessonMutation.mutate(
      {
        moduleId,
        payload: {
          title,
          orderIndex: mod?.lessons.length ?? 0,
          isPublished: false,
        },
      },
      {
        onSuccess: (res) => {
          setNewLessonTitle("");
          setAddingLessonForModuleId(null);
          if (res.data?.id) {
            setSelectedLessonId(res.data.id);
          }
        },
      },
    );
  };

  const commitModuleReorder = (fromIndex: number, toIndex: number) => {
    const reordered = reorderArray(sortedModules, fromIndex, toIndex);
    if (reordered === sortedModules) return;
    reorderModulesMutation.mutate(
      reordered.map((m, idx) => ({ id: m.id, orderIndex: idx })),
    );
  };

  const commitLessonReorder = (
    moduleId: string,
    fromIndex: number,
    toIndex: number,
  ) => {
    const mod = sortedModules.find((m) => m.id === moduleId);
    if (!mod) return;
    const reordered = reorderArray(mod.lessons, fromIndex, toIndex);
    if (reordered === mod.lessons) return;
    reorderLessonsMutation.mutate({
      moduleId,
      items: reordered.map((l, idx) => ({ id: l.id, orderIndex: idx })),
    });
  };

  return (
    <div className="grid flex-1 grid-cols-1 lg:grid-cols-[368px_minmax(0,1fr)]">
      {/* Left Pane: Modules & Lessons Tree */}
      <aside className="flex flex-col border-b border-border bg-background lg:border-r lg:border-b-0">
        <div className="flex h-[52px] shrink-0 items-center justify-between border-b border-border px-4">
          <div className="flex items-center gap-2">
            <h2 className="font-heading text-[13px] font-semibold text-foreground">
              Modules &amp; Lessons
            </h2>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                isSyncing
                  ? "bg-warning/15 text-warning"
                  : "bg-success/12 text-success",
              )}
            >
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  isSyncing ? "bg-warning" : "bg-success",
                )}
              />
              {isSyncing ? "Syncing..." : "Order synced"}
            </span>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setAddingModule(true)}
            className="h-7 rounded-[6px] px-2 text-[11.5px] font-semibold"
          >
            <Plus className="size-3" />
            <span>Module</span>
          </Button>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
          {addingModule ? (
            <form
              onSubmit={handleAddModule}
              className="space-y-2 rounded-[8px] border border-primary/50 bg-card p-2.5"
            >
              <Input
                autoFocus
                placeholder="New module title..."
                value={newModuleTitle}
                onChange={(e) => setNewModuleTitle(e.target.value)}
                className="h-8 text-[12.5px]"
              />
              <div className="flex justify-end gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setAddingModule(false);
                    setNewModuleTitle("");
                  }}
                  className="h-7 px-2 text-[11.5px]"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={createModuleMutation.isPending}
                  className="h-7 bg-primary px-2.5 text-[11.5px] text-primary-foreground"
                >
                  Add
                </Button>
              </div>
            </form>
          ) : null}

          {sortedModules.length === 0 && !addingModule ? (
            <div className="rounded-[10px] border border-dashed border-border bg-card px-4 py-8 text-center">
              <p className="text-[13px] font-medium text-foreground">
                No modules yet
              </p>
              <p className="mt-1 text-[12px] text-muted-foreground">
                Add your first module to start organizing lessons.
              </p>
            </div>
          ) : null}

          {sortedModules.map((mod, mIdx) => {
            const collapsed = Boolean(collapsedModules[mod.id]);
            const isModuleDropTarget =
              dragModuleId && dragModuleId !== mod.id && dropModuleId === mod.id;

            return (
              <div key={mod.id} className="space-y-1.5">
                {isModuleDropTarget ? (
                  <div className="h-[2px] w-full rounded-full bg-primary" />
                ) : null}

                <div
                  draggable
                  onDragStart={(e) => {
                    setDragModuleId(mod.id);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDragOver={(e) => {
                    if (dragModuleId && dragModuleId !== mod.id) {
                      e.preventDefault();
                      setDropModuleId(mod.id);
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragModuleId && dragModuleId !== mod.id) {
                      const from = sortedModules.findIndex(
                        (m) => m.id === dragModuleId,
                      );
                      commitModuleReorder(from, mIdx);
                    }
                    setDragModuleId(null);
                    setDropModuleId(null);
                  }}
                  onDragEnd={() => {
                    setDragModuleId(null);
                    setDropModuleId(null);
                  }}
                  className={cn(
                    "group flex items-center gap-1.5 rounded-[7px] border border-border bg-card p-2 transition-shadow",
                    dragModuleId === mod.id && "border-primary opacity-75",
                  )}
                >
                  <GripVertical
                    aria-hidden="true"
                    className="size-3.5 shrink-0 cursor-grab text-muted-foreground"
                  />

                  <button
                    type="button"
                    aria-label={collapsed ? "Expand module" : "Collapse module"}
                    onClick={() =>
                      setCollapsedModules((prev) => ({
                        ...prev,
                        [mod.id]: !collapsed,
                      }))
                    }
                    className="cursor-pointer text-muted-foreground hover:text-foreground"
                  >
                    {collapsed ? (
                      <ChevronRight className="size-3.5" />
                    ) : (
                      <ChevronDown className="size-3.5" />
                    )}
                  </button>

                  {editingModuleId === mod.id ? (
                    <div className="flex min-w-0 flex-1 items-center gap-1">
                      <Input
                        autoFocus
                        value={editingModuleTitle}
                        onChange={(e) => setEditingModuleTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleSaveModuleRename(mod.id);
                          }
                          if (e.key === "Escape") setEditingModuleId(null);
                        }}
                        className="h-6 text-[12px]"
                      />
                      <button
                        type="button"
                        aria-label="Save module name"
                        onClick={() => handleSaveModuleRename(mod.id)}
                        className="text-primary"
                      >
                        <Check className="size-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onDoubleClick={() => {
                        setEditingModuleId(mod.id);
                        setEditingModuleTitle(mod.title);
                      }}
                      title="Double-click to rename"
                      className="min-w-0 flex-1 cursor-pointer truncate text-left text-[12.5px] font-semibold text-foreground"
                    >
                      {String(mIdx + 1).padStart(2, "0")} · {mod.title}
                    </button>
                  )}

                  <span className="shrink-0 font-mono text-[10.5px] text-muted-foreground tabular-nums">
                    {mod.lessons.length}
                  </span>

                  <div className="hidden items-center gap-0.5 group-hover:flex">
                    <button
                      type="button"
                      disabled={mIdx === 0}
                      aria-label="Move module up"
                      onClick={() => commitModuleReorder(mIdx, mIdx - 1)}
                      className="rounded p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-30"
                    >
                      <ArrowUp className="size-3" />
                    </button>
                    <button
                      type="button"
                      disabled={mIdx === sortedModules.length - 1}
                      aria-label="Move module down"
                      onClick={() => commitModuleReorder(mIdx, mIdx + 1)}
                      className="rounded p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-30"
                    >
                      <ArrowDown className="size-3" />
                    </button>
                    <button
                      type="button"
                      aria-label="Delete module"
                      onClick={() => setDeleteModuleTarget(mod)}
                      className="rounded p-0.5 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>

                  <button
                    type="button"
                    aria-label={`Add lesson to ${mod.title}`}
                    onClick={() => {
                      setCollapsedModules((prev) => ({
                        ...prev,
                        [mod.id]: false,
                      }));
                      setAddingLessonForModuleId(mod.id);
                      setNewLessonTitle("");
                    }}
                    className="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-[5px] bg-primary/10 text-primary transition-colors hover:bg-primary/20"
                  >
                    <Plus className="size-3" />
                  </button>
                </div>

                {!collapsed ? (
                  <div className="space-y-1.5 pl-3.5">
                    {mod.lessons.map((lesson, lIdx) => {
                      const isActive = activeSelection?.lesson.id === lesson.id;
                      const isLessonDropTarget =
                        dragLesson &&
                        dragLesson.moduleId === mod.id &&
                        dragLesson.lessonId !== lesson.id &&
                        dropLessonId === lesson.id;

                      return (
                        <div key={lesson.id} className="space-y-1">
                          {isLessonDropTarget ? (
                            <div className="h-[2px] w-full rounded-full bg-primary" />
                          ) : null}

                          <div
                            draggable
                            onDragStart={(e) => {
                              e.stopPropagation();
                              setDragLesson({
                                moduleId: mod.id,
                                lessonId: lesson.id,
                              });
                              e.dataTransfer.effectAllowed = "move";
                            }}
                            onDragOver={(e) => {
                              if (
                                dragLesson &&
                                dragLesson.moduleId === mod.id &&
                                dragLesson.lessonId !== lesson.id
                              ) {
                                e.preventDefault();
                                setDropLessonId(lesson.id);
                              }
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              if (
                                dragLesson &&
                                dragLesson.moduleId === mod.id &&
                                dragLesson.lessonId !== lesson.id
                              ) {
                                const from = mod.lessons.findIndex(
                                  (l) => l.id === dragLesson.lessonId,
                                );
                                commitLessonReorder(mod.id, from, lIdx);
                              }
                              setDragLesson(null);
                              setDropLessonId(null);
                            }}
                            onDragEnd={() => {
                              setDragLesson(null);
                              setDropLessonId(null);
                            }}
                            onClick={() => setSelectedLessonId(lesson.id)}
                            className={cn(
                              "group relative flex cursor-pointer items-center gap-2 overflow-hidden rounded-[7px] border border-border p-2 transition-colors",
                              isActive
                                ? "bg-muted pl-2.5"
                                : "bg-card hover:bg-muted/40",
                              dragLesson?.lessonId === lesson.id &&
                                "border-primary opacity-75",
                            )}
                          >
                            {isActive ? (
                              <span
                                aria-hidden="true"
                                className="absolute inset-y-0 left-0 w-[3px] bg-primary"
                              />
                            ) : null}

                            <GripVertical
                              aria-hidden="true"
                              className="size-3 shrink-0 cursor-grab text-muted-foreground"
                            />

                            <div className="min-w-0 flex-1">
                              <p
                                className={cn(
                                  "truncate text-[12px]",
                                  isActive
                                    ? "font-semibold text-primary"
                                    : "font-medium text-foreground",
                                )}
                              >
                                {lesson.title}
                              </p>
                              <div className="flex items-center gap-1.5 font-mono text-[10.5px] text-muted-foreground">
                                <span>
                                  {formatDurationInput(lesson.duration) ||
                                    "Draft"}
                                </span>
                                {lesson.isPublished ? (
                                  <span className="rounded-full bg-primary/12 px-1.5 py-px font-sans text-[9.5px] font-semibold text-primary">
                                    Live
                                  </span>
                                ) : null}
                                {lesson.isPreview ? (
                                  <span className="rounded-full bg-accent px-1.5 py-px font-sans text-[9.5px] font-semibold text-accent-foreground">
                                    Preview
                                  </span>
                                ) : null}
                              </div>
                            </div>

                            {lesson.isPublished ? (
                              <span
                                aria-label="Published lesson"
                                className="size-[7px] shrink-0 rounded-full bg-success"
                              />
                            ) : null}
                          </div>
                        </div>
                      );
                    })}

                    {addingLessonForModuleId === mod.id ? (
                      <form
                        onSubmit={(e) => handleAddLesson(e, mod.id)}
                        className="space-y-1.5 rounded-[7px] border border-primary/50 bg-card p-2"
                      >
                        <Input
                          autoFocus
                          placeholder="New lesson title..."
                          value={newLessonTitle}
                          onChange={(e) => setNewLessonTitle(e.target.value)}
                          className="h-7 text-[12px]"
                        />
                        <div className="flex justify-end gap-1.5">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setAddingLessonForModuleId(null)}
                            className="h-6 px-2 text-[11px]"
                          >
                            Cancel
                          </Button>
                          <Button
                            type="submit"
                            size="sm"
                            disabled={createLessonMutation.isPending}
                            className="h-6 bg-primary px-2 text-[11px] text-primary-foreground"
                          >
                            Add
                          </Button>
                        </div>
                      </form>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}

          <p className="px-1 pt-2 font-mono text-[10.5px] text-muted-foreground">
            Drag grip handle to reorder · Double-click module to rename
          </p>
        </div>

        <div className="border-t border-border p-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => setAddingModule(true)}
            className="h-9 w-full rounded-[8px] border-dashed text-[12.5px] font-medium"
          >
            <Plus className="size-3.5" />
            <span>Add new module</span>
          </Button>
        </div>
      </aside>

      {/* Right Pane: Selected Lesson Editor */}
      {activeSelection ? (
        <LessonEditorPane
          key={activeSelection.lesson.id}
          courseId={courseId}
          moduleIndex={activeSelection.moduleIndex}
          lessonIndex={activeSelection.lessonIndex}
          lesson={activeSelection.lesson}
          onDeleted={() => setSelectedLessonId(null)}
          onSavingChange={onSavingChange}
          onManageQuizzes={onManageQuizzes}
          onManageAssignments={onManageAssignments}
        />
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 bg-card p-10 text-center">
          <div className="flex size-12 items-center justify-center rounded-[12px] border border-border bg-muted text-muted-foreground">
            <Film className="size-5" />
          </div>
          <p className="font-heading text-[16px] font-semibold text-foreground">
            Select or create a lesson
          </p>
          <p className="max-w-sm text-[13px] text-muted-foreground">
            Add a module on the left, then add a lesson to attach a Cloudinary
            video and write Markdown notes.
          </p>
        </div>
      )}

      {/* Delete Module Dialog */}
      <AlertDialog
        open={Boolean(deleteModuleTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteModuleTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete module?</AlertDialogTitle>
            <AlertDialogDescription>
              Deleting &ldquo;{deleteModuleTarget?.title}&rdquo; will also
              remove all lessons inside it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!deleteModuleTarget) return;
                deleteModuleMutation.mutate(deleteModuleTarget.id, {
                  onSuccess: () => setDeleteModuleTarget(null),
                });
              }}
              disabled={deleteModuleMutation.isPending}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleteModuleMutation.isPending ? "Deleting..." : "Delete Module"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
