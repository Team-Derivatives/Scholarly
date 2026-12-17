import type * as React from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

function FieldGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="field-group"
      className={cn("flex flex-col gap-4", className)}
      {...props}
    />
  );
}

function Field({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="field"
      className={cn("group flex flex-col gap-1.5", className)}
      {...props}
    />
  );
}

function FieldLabel({
  className,
  ...props
}: React.ComponentProps<typeof Label>) {
  return (
    <Label
      data-slot="field-label"
      className={cn(
        "text-xs font-semibold text-foreground group-data-[invalid=true]:text-destructive",
        className,
      )}
      {...props}
    />
  );
}

function FieldDescription({
  className,
  ...props
}: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="field-description"
      className={cn("text-xs text-muted-foreground", className)}
      {...props}
    />
  );
}

type FieldErrorInput =
  | string
  | { message?: string }
  | Array<string | { message?: string } | undefined>
  | undefined;

function extractErrorMessages(errors?: FieldErrorInput): string[] {
  if (!errors) return [];
  const list = Array.isArray(errors) ? errors : [errors];
  return list
    .map((err) => (typeof err === "string" ? err : err?.message))
    .filter((msg): msg is string => Boolean(msg));
}

function FieldError({
  className,
  errors,
  children,
  ...props
}: React.ComponentProps<"p"> & { errors?: FieldErrorInput }) {
  const messages = extractErrorMessages(errors);
  if (messages.length === 0 && !children) return null;

  return (
    <p
      role="alert"
      data-slot="field-error"
      className={cn("text-xs font-medium text-destructive", className)}
      {...props}
    >
      {children ?? messages[0]}
    </p>
  );
}

export { Field, FieldDescription, FieldError, FieldGroup, FieldLabel };
