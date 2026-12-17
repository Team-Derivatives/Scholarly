"use client";

import { useForm } from "@tanstack/react-form";
import { CheckCircle2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useVerifyEmailOtp } from "@/hooks/auth.hooks";
import { getRoleDashboardUrl } from "@/lib/authUtils";
import { VerifyEmailOtpSchema } from "@/validation";

function VerifyEmailFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const defaultEmail = searchParams.get("email") || "";
  const { mutate: verifyOtp, isPending } = useVerifyEmailOtp();

  const form = useForm({
    defaultValues: {
      email: defaultEmail,
      otp: "",
    },
    validators: {
      onSubmit: VerifyEmailOtpSchema,
    },
    onSubmit: ({ value }) => {
      verifyOtp(
        {
          email: value.email.trim(),
          otp: value.otp.trim(),
        },
        {
          onSuccess: (res) => {
            const target = getRoleDashboardUrl(res?.data?.user?.role);
            router.push(target);
            router.refresh();
          },
        },
      );
    },
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
      className="space-y-5"
    >
      <FieldGroup>
        <form.Field name="email">
          {(field) => {
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid;
            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>Email Address</FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  type="email"
                  placeholder="student@scholarly.edu"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  aria-invalid={isInvalid}
                />
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="otp">
          {(field) => {
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid;
            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>
                  6-Digit Verification Code
                </FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="482910"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  aria-invalid={isInvalid}
                />
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <Button type="submit" disabled={isPending} className="w-full gap-2">
          {isPending ? (
            <Spinner>Verifying Code...</Spinner>
          ) : (
            <>
              <CheckCircle2 className="size-4" />
              <span>Verify Email</span>
            </>
          )}
        </Button>
      </FieldGroup>
    </form>
  );
}

export function VerifyEmailForm() {
  return (
    <Suspense
      fallback={
        <div className="flex h-48 items-center justify-center">
          <Spinner />
        </div>
      }
    >
      <VerifyEmailFormInner />
    </Suspense>
  );
}
