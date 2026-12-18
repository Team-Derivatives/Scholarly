"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[70vh] w-full items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-sm sm:p-8">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertTriangle className="size-6" />
        </div>
        <h2 className="text-lg font-bold text-foreground">
          Something went wrong
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          {error.message || "An unexpected application error occurred."}
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button size="sm" onClick={reset} className="gap-2">
            <RotateCcw className="size-3.5" />
            <span>Try Again</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            render={<Link href="/" />}
            nativeButton={false}
          >
            Return Home
          </Button>
        </div>
      </div>
    </div>
  );
}
