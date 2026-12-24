import { useCallback, useEffect, useRef, useState } from "react";
import { getSignedUploadParams, uploadFileToCloudinary } from "@/api/admin.api";
import { getAdminApiError } from "@/hooks/admin.hooks";
import type { SignedUploadRequest } from "@/types/admin.types";

export type UploadStatus = "idle" | "signing" | "uploading" | "success" | "error";

export interface UseCloudinaryUploadOptions {
  folder: string;
  resourceType: SignedUploadRequest["resourceType"];
  maxSizeBytes?: number;
  acceptTypes?: string[];
  onSuccess?: (url: string, file: File) => void | Promise<void>;
  onError?: (message: string) => void;
}

export function useCloudinaryUpload({
  folder,
  resourceType,
  maxSizeBytes,
  acceptTypes,
  onSuccess,
  onError,
}: UseCloudinaryUploadOptions) {
  const [status, setStatus] = useState<UploadStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const revokePreview = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      revokePreview();
    };
  }, [revokePreview]);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    revokePreview();
    setStatus("idle");
    setProgress(0);
    setPreviewUrl(null);
    setUploadedUrl(null);
    setFileName(null);
    setError(null);
  }, [revokePreview]);

  const abort = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    revokePreview();
    setStatus("idle");
    setProgress(0);
    setPreviewUrl(null);
  }, [revokePreview]);

  const upload = useCallback(
    async (file: File): Promise<string | null> => {
      if (acceptTypes && acceptTypes.length > 0 && !acceptTypes.includes(file.type)) {
        const msg = "Unsupported file type.";
        setError(msg);
        setStatus("error");
        onError?.(msg);
        return null;
      }

      if (maxSizeBytes && file.size > maxSizeBytes) {
        const maxMb = (maxSizeBytes / (1024 * 1024)).toFixed(
          maxSizeBytes % (1024 * 1024) === 0 ? 0 : 1,
        );
        const msg = `File must be ${maxMb} MB or smaller.`;
        setError(msg);
        setStatus("error");
        onError?.(msg);
        return null;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      revokePreview();
      const nextPreview =
        file.type.startsWith("image/") || file.type.startsWith("video/")
          ? URL.createObjectURL(file)
          : null;
      if (nextPreview) {
        objectUrlRef.current = nextPreview;
      }

      setPreviewUrl(nextPreview);
      setFileName(file.name);
      setError(null);
      setProgress(0);
      setStatus("signing");

      try {
        const signedRes = await getSignedUploadParams({ folder, resourceType });
        if (controller.signal.aborted) return null;
        if (!signedRes.data) {
          throw new Error("Signed upload parameters were not returned.");
        }

        setStatus("uploading");
        const secureUrl = await uploadFileToCloudinary(file, signedRes.data, {
          onProgress: (pct) => setProgress(pct),
          signal: controller.signal,
        });

        if (controller.signal.aborted) return null;
        setUploadedUrl(secureUrl);
        setProgress(100);
        setStatus("success");
        await onSuccess?.(secureUrl, file);
        return secureUrl;
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") {
          return null;
        }
        const msg = getAdminApiError(
          err,
          "Upload failed. Please try again.",
        );
        setError(msg);
        setStatus("error");
        onError?.(msg);
        return null;
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    },
    [
      acceptTypes,
      folder,
      maxSizeBytes,
      onError,
      onSuccess,
      resourceType,
      revokePreview,
    ],
  );

  return {
    upload,
    abort,
    reset,
    status,
    progress,
    isUploading: status === "signing" || status === "uploading",
    previewUrl,
    uploadedUrl,
    fileName,
    error,
  };
}
