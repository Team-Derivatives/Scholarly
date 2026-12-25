"use client";

import {
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Pencil,
  Upload,
  X,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AdminErrorState } from "@/components/admin/AdminStateViews";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { getAdminApiError } from "@/hooks/admin.hooks";
import {
  useCreateSubmission,
  useLessonAssignments,
  useMySubmissions,
  useUpdateSubmission,
} from "@/hooks/assignment.hooks";
import { useCloudinaryUpload } from "@/hooks/upload.hooks";
import { formatDateShort } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type {
  AssignmentRecord,
  AssignmentSubmissionRecord,
  SubmissionStatus,
} from "@/types/assignment.types";

const MAX_ATTACHMENT_BYTES = 25 * 1024 * 1024;

function fmtMarks(val: number | string | null | undefined): string {
  const num = Number(val ?? 0);
  if (!Number.isFinite(num)) return "0";
  return Number.isInteger(num) ? String(num) : num.toFixed(2).replace(/\.?0+$/, "");
}

function isPastDeadline(iso?: string | null): boolean {
  if (!iso) return false;
  const ms = new Date(iso).getTime();
  return Number.isFinite(ms) && ms < Date.now();
}

function isValidUrl(val: string): boolean {
  try {
    new URL(val);
    return true;
  } catch {
    return false;
  }
}

function statusPill(status: SubmissionStatus) {
  if (status === "GRADED") {
    return { label: "Graded", cls: "bg-success/12 text-success" };
  }
  if (status === "LATE") {
    return { label: "Submitted Late", cls: "bg-warning/15 text-warning" };
  }
  return { label: "Submitted", cls: "bg-primary/12 text-primary" };
}

function AssignmentCard({
  assignment,
  submission,
  lessonId,
}: {
  assignment: AssignmentRecord;
  submission: AssignmentSubmissionRecord | null;
  lessonId: string;
}) {
  const createMutation = useCreateSubmission(lessonId);
  const updateMutation = useUpdateSubmission(lessonId);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isEditing, setIsEditing] = useState(!submission);
  const [submissionText, setSubmissionText] = useState(
    submission?.submissionText ?? "",
  );
  const [fileUrl, setFileUrl] = useState(submission?.fileUrl ?? "");

  const fileUpload = useCloudinaryUpload({
    folder: "assignment-submissions",
    resourceType: "raw",
    maxSizeBytes: MAX_ATTACHMENT_BYTES,
    onSuccess: (url) => {
      setFileUrl(url);
      toast.success("File Uploaded", {
        description: "Submit to attach this file to your assignment.",
      });
    },
    onError: (msg) => {
      toast.error("Upload Failed", {
        description: `${msg} You can also paste a direct file URL below.`,
      });
    },
  });

  const overdue = isPastDeadline(assignment.deadline);
  const isGraded = submission?.status === "GRADED";
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedText = submissionText.trim();
    const trimmedUrl = fileUrl.trim();

    if (!trimmedText && !trimmedUrl) {
      toast.error("Nothing to Submit", {
        description: "Add a written response or attach a file URL.",
      });
      return;
    }

    if (trimmedUrl && (trimmedUrl.length > 500 || !isValidUrl(trimmedUrl))) {
      toast.error("Invalid File URL", {
        description: "Enter a valid URL (max 500 characters).",
      });
      return;
    }

    const payload = {
      ...(trimmedText ? { submissionText: trimmedText } : {}),
      ...(trimmedUrl ? { fileUrl: trimmedUrl } : {}),
    };

    if (submission) {
      updateMutation.mutate(
        { submissionId: submission.id, payload },
        { onSuccess: () => setIsEditing(false) },
      );
    } else {
      createMutation.mutate(
        { assignmentId: assignment.id, payload },
        { onSuccess: () => setIsEditing(false) },
      );
    }
  };

  const pill = submission ? statusPill(submission.status) : null;

  return (
    <article className="space-y-4 rounded-[10px] border border-border bg-card p-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="font-heading text-[16px] font-bold text-foreground">
            {assignment.title}
          </h3>
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
            {assignment.totalMarks !== null &&
            assignment.totalMarks !== undefined ? (
              <span>{fmtMarks(assignment.totalMarks)} pts</span>
            ) : null}
            {assignment.deadline ? (
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-sans text-[11px] font-medium",
                  overdue && !submission
                    ? "bg-warning/15 text-warning"
                    : "bg-muted text-muted-foreground",
                )}
              >
                <CalendarClock className="size-3" />
                {overdue && !submission
                  ? `Past deadline (${formatDateShort(assignment.deadline)}) — marked LATE`
                  : `Due ${formatDateShort(assignment.deadline)}`}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3" />
                No deadline
              </span>
            )}
          </div>
        </div>

        <span
          className={cn(
            "shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
            pill ? pill.cls : "bg-muted text-muted-foreground",
          )}
        >
          {pill ? pill.label : "Not Submitted"}
        </span>
      </div>

      {/* Brief */}
      {assignment.description ? (
        <p className="whitespace-pre-wrap text-[13.5px] leading-[21px] text-foreground/90">
          {assignment.description}
        </p>
      ) : null}

      {/* Submission View or Form */}
      {submission && (!isEditing || isGraded) ? (
        <div className="space-y-3 rounded-[9px] border border-border bg-background/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-foreground">
              <CheckCircle2 className="size-3.5 text-success" />
              Your Submission
              {submission.submittedAt ? (
                <span className="font-mono text-[11px] font-normal text-muted-foreground">
                  · {formatDateShort(submission.submittedAt)}
                </span>
              ) : null}
            </span>

            {!isGraded ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsEditing(true)}
                className="h-7 rounded-[6px] px-2.5 text-[11.5px] font-semibold"
              >
                <Pencil className="size-3" />
                <span>Edit &amp; Resubmit</span>
              </Button>
            ) : null}
          </div>

          {submission.submissionText ? (
            <p className="whitespace-pre-wrap text-[13px] leading-[20px] text-foreground/85">
              {submission.submissionText}
            </p>
          ) : null}

          {submission.fileUrl ? (
            <a
              href={submission.fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-primary hover:underline"
            >
              <ExternalLink className="size-3.5" />
              <span className="max-w-[360px] truncate">
                {submission.fileUrl}
              </span>
            </a>
          ) : null}

          {isGraded ? (
            <p className="text-[11.5px] text-muted-foreground">
              This submission has been graded and can no longer be edited.
            </p>
          ) : null}
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-[9px] border border-border bg-background/60 p-4"
        >
          <div className="space-y-1.5">
            <Label
              htmlFor={`sub-text-${assignment.id}`}
              className="text-[12px] font-semibold"
            >
              Written Response
            </Label>
            <Textarea
              id={`sub-text-${assignment.id}`}
              rows={4}
              value={submissionText}
              onChange={(e) => setSubmissionText(e.target.value)}
              placeholder="Write your response, notes, or approach..."
              className="rounded-[8px] bg-card text-[13px]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label
                htmlFor={`sub-url-${assignment.id}`}
                className="text-[12px] font-semibold"
              >
                Attachment (Cloudinary upload or File URL)
              </Label>

              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) {
                    void fileUpload.upload(file);
                  }
                }}
              />

              <div className="flex items-center gap-1.5">
                {fileUpload.isUploading ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={fileUpload.abort}
                    className="h-7 rounded-[6px] px-2.5 text-[11.5px]"
                  >
                    <X className="size-3" />
                    Cancel
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    className="h-7 rounded-[6px] px-2.5 text-[11.5px] font-semibold"
                  >
                    <Upload className="size-3" />
                    <span>Upload File</span>
                  </Button>
                )}
              </div>
            </div>

            {fileUpload.isUploading ? (
              <div className="space-y-1">
                <Progress value={fileUpload.progress} className="gap-0" />
                <p className="font-mono text-[10.5px] text-muted-foreground">
                  {fileUpload.status === "signing"
                    ? "Requesting upload signature..."
                    : `Uploading ${fileUpload.fileName ?? "file"}... ${fileUpload.progress}%`}
                </p>
              </div>
            ) : null}

            <div className="flex items-center gap-2">
              <Input
                id={`sub-url-${assignment.id}`}
                type="url"
                maxLength={500}
                value={fileUrl}
                onChange={(e) => setFileUrl(e.target.value)}
                placeholder="https://... (auto-filled after upload, or paste a link)"
                className="h-9 flex-1 rounded-[8px] bg-card font-mono text-[12px]"
              />
              {fileUrl ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => {
                    setFileUrl("");
                    fileUpload.reset();
                  }}
                  aria-label="Clear file URL"
                  className="size-8 shrink-0 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </Button>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            {submission ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSubmitting}
                onClick={() => {
                  setSubmissionText(submission.submissionText ?? "");
                  setFileUrl(submission.fileUrl ?? "");
                  setIsEditing(false);
                }}
                className="h-8 rounded-[7px] text-[12px]"
              >
                Cancel
              </Button>
            ) : null}
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting || fileUpload.isUploading}
              className="h-8 rounded-[7px] bg-primary px-4 text-[12px] font-semibold text-primary-foreground hover:bg-primary/90"
            >
              {isSubmitting
                ? "Submitting..."
                : submission
                  ? "Save Resubmission"
                  : "Submit Assignment"}
            </Button>
          </div>
        </form>
      )}
    </article>
  );
}

export function LessonAssignmentsPanel({ lessonId }: { lessonId: string }) {
  const assignmentsQuery = useLessonAssignments(lessonId);
  const mySubmissionsQuery = useMySubmissions();

  const submissionMap = useMemo(() => {
    const map = new Map<string, AssignmentSubmissionRecord>();
    for (const sub of mySubmissionsQuery.data?.data ?? []) {
      map.set(sub.assignmentId, sub);
    }
    return map;
  }, [mySubmissionsQuery.data?.data]);

  if (assignmentsQuery.isLoading) {
    return (
      <div className="space-y-3 rounded-[12px] border border-border bg-background/60 p-5">
        <Skeleton className="h-32 w-full rounded-[10px]" />
        <Skeleton className="h-32 w-full rounded-[10px]" />
      </div>
    );
  }

  if (assignmentsQuery.isError) {
    return (
      <AdminErrorState
        title="Could not load lesson assignments"
        message={getAdminApiError(
          assignmentsQuery.error,
          "Assignments are currently unavailable for this lesson.",
        )}
        endpoint={`GET /api/v1/assignments/lesson/${lessonId}`}
        onRetry={() => assignmentsQuery.refetch()}
      />
    );
  }

  const assignments = assignmentsQuery.data?.data ?? [];
  if (assignments.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-[12px] border border-border bg-background/60 px-6 py-10 text-center">
        <div className="flex size-10 items-center justify-center rounded-[10px] bg-primary/10 text-primary">
          <FileText className="size-4" />
        </div>
        <p className="font-heading text-[14px] font-semibold text-foreground">
          No assignments for this lesson yet
        </p>
        <p className="max-w-sm text-[12.5px] text-muted-foreground">
          Your instructor hasn&apos;t added any assignments to this lesson.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-[12px] border border-border bg-background/60 p-4 sm:p-5">
      {assignments.map((assignment) => {
        const submission = submissionMap.get(assignment.id) ?? null;
        return (
          <AssignmentCard
            key={`${assignment.id}-${submission?.id ?? "none"}-${submission?.updatedAt ?? ""}`}
            assignment={assignment}
            submission={submission}
            lessonId={lessonId}
          />
        );
      })}
    </div>
  );
}
