"use client";

import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { KeyRound } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { toast } from "sonner";
import { getMe } from "@/api/auth.api";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useLogin } from "@/hooks/auth.hooks";
import {
  decodeJwtPayload,
  resolvePostAuthUrl,
  syncClientAuthCookie,
} from "@/lib/authUtils";
import { LoginZodSchema } from "@/validation";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get("redirect");
  const queryClient = useQueryClient();
  const { mutate: login, isPending } = useLogin();

  const form = useForm({
    defaultValues: {
      email: "",
      password: "",
    },
    validators: {
      onSubmit: LoginZodSchema,
    },
    onSubmit: ({ value }) => {
      login(
        { email: value.email.trim(), password: value.password },
        {
          onSuccess: async (res) => {
            toast.success("Login Successful", {
              description: "Welcome back to Scholarly.",
            });

            const token = res?.data?.accessToken;
            if (token) syncClientAuthCookie(token);

            let tokenRole = decodeJwtPayload(token)?.role || res?.data?.user?.role;
            try {
              const meRes = await getMe();
              queryClient.setQueryData(["user"], meRes);
              if (meRes?.data?.role) tokenRole = meRes.data.role;
            } catch {
              // Fall back to token/response role if /users/me fails transiently
            }
            queryClient.invalidateQueries({ queryKey: ["user"] });

            const targetUrl = resolvePostAuthUrl({
              accessToken: token,
              userRole: tokenRole,
              redirectUrl,
            });
            router.push(targetUrl);
            router.refresh();
          },
          onError: (err: unknown) => {
            const apiErr = err as {
              message?: string;
              data?: { message?: string; error?: { message?: string } };
            };
            toast.error("Authentication Failed", {
              description:
                apiErr?.data?.error?.message ||
                apiErr?.data?.message ||
                apiErr?.message ||
                "Invalid credentials.",
            });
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

        <form.Field name="password">
          {(field) => {
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid;
            return (
              <Field data-invalid={isInvalid}>
                <div className="flex items-center justify-between">
                  <FieldLabel htmlFor={field.name}>Password</FieldLabel>
                  <Link
                    href="/forgot-password"
                    className="text-xs text-muted-foreground hover:text-primary"
                  >
                    Forgot password?
                  </Link>
                </div>
                <Input
                  id={field.name}
                  name={field.name}
                  type="password"
                  placeholder="••••••••"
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
            <Spinner>Authenticating...</Spinner>
          ) : (
            <>
              <KeyRound className="size-4" />
              <span>Sign In</span>
            </>
          )}
        </Button>
      </FieldGroup>
    </form>
  );
}

export function LoginForm() {
  return (
    <Suspense
      fallback={
        <div className="flex h-48 items-center justify-center">
          <Spinner />
        </div>
      }
    >
      <LoginFormInner />
    </Suspense>
  );
}
