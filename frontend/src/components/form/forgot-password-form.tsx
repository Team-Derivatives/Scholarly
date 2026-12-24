"use client";

import { useForm } from "@tanstack/react-form";
import { KeyRound } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { useAuthShowcase } from "@/components/layouts/public/AuthLayout";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useForgotPassword } from "@/hooks/auth.hooks";
import { ForgotPasswordSchema } from "@/validation";

function ForgotPasswordFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") || "";
  const { setPreset } = useAuthShowcase();
  const { mutate: requestReset, isPending } = useForgotPassword();

  useEffect(() => {
    setPreset("reset-password");
  }, [setPreset]);

  const form = useForm({
    defaultValues: {
      email: initialEmail,
    },
    validators: {
      onSubmit: ForgotPasswordSchema,
    },
    onSubmit: ({ value }) => {
      const trimmedEmail = value.email.trim();
      requestReset(
        { email: trimmedEmail },
        {
          onSuccess: () => {
            router.push(
              `/reset-password?email=${encodeURIComponent(trimmedEmail)}`,
            );
          },
        },
      );
    },
  });

  return (
    <div className="flex w-full flex-col">
      <Link
        href="/login"
        className="w-fit text-[13px] font-medium text-primary hover:underline"
      >
        ← Back to Log In
      </Link>

      <div className="mt-6 flex size-[52px] items-center justify-center rounded-full bg-accent text-accent-foreground">
        <KeyRound className="size-6" />
      </div>

      <h1 className="mt-5 font-heading text-[30px] leading-tight font-bold tracking-[-0.03em] text-foreground">
        Forgot password?
      </h1>
      <p className="mt-2 text-[14px] leading-[21px] text-muted-foreground">
        Enter your account email and we&apos;ll send a password reset code or
        link.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          form.handleSubmit();
        }}
        className="mt-6"
      >
        <FieldGroup>
          <form.Field name="email">
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid;
              return (
                <Field data-invalid={isInvalid} className="gap-1.5">
                  <FieldLabel
                    htmlFor={field.name}
                    className="text-[13px] font-medium text-foreground"
                  >
                    Email address
                  </FieldLabel>
                  <Input
                    id={field.name}
                    name={field.name}
                    type="email"
                    autoComplete="email"
                    placeholder="nafis.rahman@bracu.ac.bd"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={isInvalid}
                    className="h-[44px] rounded-[10px] border-border bg-card px-3.5 text-[14px] text-foreground placeholder:text-muted-foreground/70 focus-visible:border-[1.5px] focus-visible:border-primary focus-visible:ring-0 dark:bg-card"
                  />
                  {isInvalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              );
            }}
          </form.Field>
        </FieldGroup>

        <button
          type="submit"
          disabled={isPending}
          className="mt-[22px] flex h-[46px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-primary font-heading text-[14px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? (
            <Spinner>Sending reset code...</Spinner>
          ) : (
            "Send Reset Code →"
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-[13px] text-muted-foreground">
        Already have a reset code?{" "}
        <Link
          href="/reset-password"
          className="font-semibold text-primary hover:underline"
        >
          Reset password
        </Link>
      </p>
    </div>
  );
}

export function ForgotPasswordForm() {
  return (
    <Suspense
      fallback={
        <div className="flex h-64 items-center justify-center">
          <Spinner />
        </div>
      }
    >
      <ForgotPasswordFormInner />
    </Suspense>
  );
}
