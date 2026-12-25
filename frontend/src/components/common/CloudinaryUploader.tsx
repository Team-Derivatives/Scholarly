"use client";

import { FileText, Film, Upload, X } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";
import { useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useCloudinaryUpload } from "@/hooks/upload.hooks";
import { getInitials } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type { SignedUploadRequest } from "@/types/admin.types";

export interface CloudinaryUploaderProps {
  folder: string;
  resourceType: SignedUploadRequest["resourceType"];
  value?: string | null;
  fallbackName?: string | null;
  variant?: "avatar" | "dropzone";
  label?: string;
  hint?: string;
  buttonLabel?: string;
  accept?: string;
  acceptTypes?: string[];
  maxSizeBytes?: number;
  disabled?: boolean;
  onUploaded: (url: string) => void | Promise<void>;
  actions?: ReactNode;
  className?: string;
}

export function CloudinaryUploader({
  folder,
  resourceType,
  value,
  fallbackName,
  variant = "dropzone",
  label = "Upload file",
  hint,
  buttonLabel = "Choose file",
  accept,
  acceptTypes,
  maxSizeBytes,
  disabled = false,
  onUploaded,
  actions,
  className,
}: CloudinaryUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const {
    upload,
    abort,
    status,
    progress,
    isUploading,
    previewUrl,
    fileName,
    error,
  } = useCloudinaryUpload({
    folder,
    resourceType,
    maxSizeBytes,
    acceptTypes,
    onSuccess: (url) => onUploaded(url),
    onError: (msg) => {
      toast.error("Upload Failed", { description: msg });
    },
  });

  const activePreview = previewUrl || value || null;
  const isBusy = disabled || isUploading;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    void upload(file);
  };

  if (variant === "avatar") {
    return (
      <div className={cn("space-y-3", className)}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative size-16 shrink-0 overflow-hidden rounded-full border border-border bg-accent">
              {activePreview ? (
                <Image
                  src={activePreview}
                  alt={fallbackName || "Avatar preview"}
                  width={64}
                  height={64}
                  unoptimized
                  className={cn(
                    "size-full object-cover transition-opacity",
                    isUploading && "opacity-75",
                  )}
                />
              ) : (
                <span className="flex size-full items-center justify-center font-heading text-[22px] font-bold text-accent-foreground">
                  {getInitials(fallbackName)}
                </span>
              )}
            </div>

            <div className="space-y-0.5">
              <p className="text-[14.5px] font-semibold text-foreground">
                {label}
              </p>
              {hint ? (
                <p className="text-[12px] text-muted-foreground">{hint}</p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              ref={inputRef}
              type="file"
              accept={accept}
              className="hidden"
              onChange={handleFileChange}
            />

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isBusy}
              onClick={() => inputRef.current?.click()}
              className="h-9 rounded-[8px] px-3.5 text-[12.5px] font-semibold"
            >
              <Upload className="size-3.5" />
              <span>{isUploading ? "Uploading..." : buttonLabel}</span>
            </Button>

            {actions}
          </div>
        </div>

        {isUploading ? (
          <div className="space-y-1.5 rounded-[8px] border border-border bg-muted/40 px-3 py-2.5">
            <div className="flex items-center justify-between gap-2 text-[11.5px]">
              <span className="truncate font-medium text-foreground">
                {status === "signing"
                  ? "Preparing direct upload..."
                  : `Uploading ${fileName ?? "image"}`}
              </span>
              <div className="flex shrink-0 items-center gap-2">
                <span className="font-mono text-muted-foreground tabular-nums">
                  {progress}%
                </span>
                <button
                  type="button"
                  onClick={abort}
                  aria-label="Cancel upload"
                  className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            </div>
            <Progress value={progress} className="gap-0" />
          </div>
        ) : null}

        {error ? (
          <p className="text-[12px] text-destructive" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className={cn("space-y-2.5", className)}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="overflow-hidden rounded-[12px] border border-dashed border-border bg-card">
        {activePreview ? (
          <div className="relative">
            {resourceType === "image" ? (
              <Image
                src={activePreview}
                alt={fileName || label}
                width={640}
                height={176}
                unoptimized
                className={cn(
                  "h-44 w-full object-cover transition-opacity",
                  isUploading && "opacity-70",
                )}
              />
            ) : resourceType === "video" ? (
              <div className="flex h-36 flex-col items-center justify-center gap-2 bg-muted/40 px-4 text-center">
                <Film className="size-7 text-primary" />
                <p className="max-w-full truncate text-[13px] font-medium text-foreground">
                  {fileName || "Video uploaded"}
                </p>
              </div>
            ) : (
              <div className="flex h-28 items-center gap-3 bg-muted/40 px-4">
                <FileText className="size-6 shrink-0 text-primary" />
                <p className="truncate text-[13px] font-medium text-foreground">
                  {fileName || activePreview}
                </p>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 border-t border-border bg-card px-3.5 py-2.5">
              <span className="truncate text-[12px] text-muted-foreground">
                {fileName || "Uploaded asset"}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isBusy}
                onClick={() => inputRef.current?.click()}
                className="h-7 rounded-[6px] px-2.5 text-[12px]"
              >
                Replace
              </Button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => inputRef.current?.click()}
            className="flex w-full cursor-pointer flex-col items-center justify-center gap-2 px-4 py-8 text-center transition-colors hover:bg-muted/40 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Upload className="size-4" />
            </div>
            <div className="space-y-0.5">
              <p className="text-[13.5px] font-semibold text-foreground">
                {label}
              </p>
              {hint ? (
                <p className="text-[12px] text-muted-foreground">{hint}</p>
              ) : null}
            </div>
          </button>
        )}
      </div>

      {isUploading ? (
        <div className="space-y-1.5 rounded-[8px] border border-border bg-muted/40 px-3 py-2.5">
          <div className="flex items-center justify-between gap-2 text-[11.5px]">
            <span className="truncate font-medium text-foreground">
              {status === "signing"
                ? "Preparing direct upload..."
                : `Uploading ${fileName ?? "file"}`}
            </span>
            <div className="flex shrink-0 items-center gap-2">
              <span className="font-mono text-muted-foreground tabular-nums">
                {progress}%
              </span>
              <button
                type="button"
                onClick={abort}
                aria-label="Cancel upload"
                className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            </div>
          </div>
          <Progress value={progress} className="gap-0" />
        </div>
      ) : null}

      {error ? (
        <p className="text-[12px] text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
