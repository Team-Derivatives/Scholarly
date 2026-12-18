"use client";

import { useForm } from "@tanstack/react-form";
import { Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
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

export function ForgotPasswordForm() {
  const router = useRouter();
  const { mutate: requestReset, isPending } = useForgotPassword();

  const form = useForm({
    defaultValues: {
      email: "",
    },
    validators: {
      onSubmit: ForgotPasswordSchema,
    },
    onSubmit: ({ value }) => {
      requestReset(
        { email: value.email.trim() },
        {
          onSuccess: () => {
            router.push(
              `/reset-password?email=${encodeURIComponent(value.email.trim())}`,
            );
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

        <Button type="submit" disabled={isPending} className="w-full gap-2">
          {isPending ? (
            <Spinner>Sending Reset Code...</Spinner>
          ) : (
            <>
              <Mail className="size-4" />
              <span>Send Reset Instructions</span>
            </>
          )}
        </Button>
      </FieldGroup>
    </form>
  );
}
