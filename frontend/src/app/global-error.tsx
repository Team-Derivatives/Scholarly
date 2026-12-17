"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-background p-4 text-foreground">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
          <h2 className="text-lg font-bold">Critical Application Error</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {error.message || "A fatal error occurred while rendering the app."}
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-6 inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
          >
            Reload Application
          </button>
        </div>
      </body>
    </html>
  );
}
