"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface AdminErrorStateProps {
  title?: string;
  message: string;
  endpoint?: string;
  onRetry?: () => void;
  className?: string;
}

export function AdminErrorState({
  title = "Unable to load data",
  message,
  endpoint,
  onRetry,
  className,
}: AdminErrorStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-[12px] border border-destructive/25 bg-destructive/5 px-6 py-10 text-center",
        className,
      )}
    >
      <div className="flex size-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <AlertCircle className="size-5" />
      </div>
      <div className="space-y-1">
        <p className="font-heading text-[14.5px] font-semibold text-foreground">
          {title}
        </p>
        <p className="max-w-md text-[12.5px] text-muted-foreground">{message}</p>
        {endpoint ? (
          <p className="inline-block rounded-[6px] border border-border bg-card px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
            {endpoint}
          </p>
        ) : null}
      </div>
      {onRetry ? (
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="size-3.5" />
          <span>Retry</span>
        </Button>
      ) : null}
    </div>
  );
}

interface AdminEmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function AdminEmptyState({
  icon,
  title,
  description,
  action,
  className,
}: AdminEmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 px-6 py-14 text-center",
        className,
      )}
    >
      <div className="flex size-11 items-center justify-center rounded-[12px] border border-border bg-muted text-muted-foreground">
        {icon}
      </div>
      <div className="space-y-1">
        <p className="font-heading text-[14.5px] font-semibold text-foreground">
          {title}
        </p>
        <p className="max-w-sm text-[12.5px] text-muted-foreground">
          {description}
        </p>
      </div>
      {action ? <div className="pt-1">{action}</div> : null}
    </div>
  );
}

export function AdminTableSkeleton({
  rows = 6,
  columns = 6,
}: {
  rows?: number;
  columns?: number;
}) {
  return (
    <div className="divide-y divide-border">
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div
          key={rowIdx}
          className="flex items-center gap-4 px-6 py-4"
        >
          {Array.from({ length: columns }).map((__, colIdx) => (
            <Skeleton
              key={colIdx}
              className={cn(
                "h-4 rounded-md",
                colIdx === 0 ? "w-5 shrink-0" : colIdx === 1 ? "w-44" : "flex-1",
              )}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

interface AdminSwitchProps {
  checked: boolean;
  disabled?: boolean;
  onCheckedChange: (checked: boolean) => void;
  ariaLabel: string;
}

export function AdminSwitch({
  checked,
  disabled = false,
  onCheckedChange,
  ariaLabel,
}: AdminSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onCheckedChange(!checked);
      }}
      className={cn(
        "relative inline-flex h-[20px] w-[36px] shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50",
        checked ? "bg-primary" : "bg-border",
      )}
    >
      <span
        className={cn(
          "pointer-events-none block size-[14px] rounded-full bg-white shadow-xs transition-transform dark:bg-zinc-950",
          checked ? "translate-x-[17px]" : "translate-x-[1px]",
        )}
      />
    </button>
  );
}
