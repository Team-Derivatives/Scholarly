"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PublicError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[50vh] w-full items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-sm">
        <AlertTriangle className="mx-auto mb-3 size-8 text-destructive" />
        <h2 className="text-base font-bold text-foreground">
          Unable to load page
        </h2>
        <p className="mt-1.5 text-xs text-muted-foreground">
          {error.message || "Something went wrong while loading this section."}
        </p>
        <Button size="sm" onClick={reset} className="mt-4 gap-2">
          <RotateCcw className="size-3.5" />
          <span>Retry</span>
        </Button>
      </div>
    </div>
  );
}
