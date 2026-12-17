import { Loader2Icon } from "lucide-react";
import type * as React from "react";
import { cn } from "@/lib/utils";

function Spinner({
  className,
  children,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      role="status"
      aria-live="polite"
      data-slot="spinner"
      className={cn("inline-flex items-center gap-2", className)}
      {...props}
    >
      <Loader2Icon className="size-4 animate-spin shrink-0" />
      {children}
    </span>
  );
}

export { Spinner };
