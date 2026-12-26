"use client";

import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { getMe } from "@/api/auth.api";
import { GoogleAuthButton } from "@/components/form/google-auth-button";
import {
  AuthModeToggle,
  useAuthShowcase,
} from "@/components/layouts/public/AuthLayout";
import { Checkbox } from "@/components/ui/checkbox";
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
  syncClientRefreshToken,
} from "@/lib/authUtils";
import { useAuth } from "@/providers/authProvider";
import type { UserRole } from "@/types/auth.types";
import { LoginZodSchema } from "@/validation";

const FOURTEEN_DAYS_SECONDS = 14 * 24 * 60 * 60;

const DEMO_ACCOUNTS: Array<{
  role: UserRole;
  label: string;
  email: string;
  password: string;
}> = [
  {
    role: "STUDENT",
    label: "Student",
    email: process.env.NEXT_PUBLIC_DEMO_STUDENT_EMAIL || "student@scholarly.dev",
    password: process.env.NEXT_PUBLIC_DEMO_STUDENT_PASSWORD || "Student@12345",
  },
  {
    role: "INSTRUCTOR",
    label: "Instructor",
    email:
      process.env.NEXT_PUBLIC_DEMO_INSTRUCTOR_EMAIL ||
      "instructor@scholarly.dev",
    password:
      process.env.NEXT_PUBLIC_DEMO_INSTRUCTOR_PASSWORD || "Instructor@12345",
  },
  {
    role: "ADMIN",
    label: "Admin",
    email: process.env.NEXT_PUBLIC_DEMO_ADMIN_EMAIL || "admin@scholarly.dev",
    password: process.env.NEXT_PUBLIC_DEMO_ADMIN_PASSWORD || "Admin@12345",
  },
];

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get("redirect");
  const authError = searchParams.get("error");
  const initialEmail = searchParams.get("email") || "";
  const queryClient = useQueryClient();
  const { setPreset } = useAuthShowcase();
  const { isAuthenticated, role: authRole } = useAuth();
  const { mutate: login, isPending } = useLogin();
  const errorToastedRef = useRef(false);

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [pendingRole, setPendingRole] = useState<UserRole | null>(null);

  useEffect(() => {
    setPreset("login");
  }, [setPreset]);

  useEffect(() => {
    if (isAuthenticated && authRole) {
      router.replace(resolvePostAuthUrl({ userRole: authRole, redirectUrl }));
    }
  }, [isAuthenticated, authRole, redirectUrl, router]);

  useEffect(() => {
    if (authError && !errorToastedRef.current) {
      errorToastedRef.current = true;
      toast.error("Google Sign-In Failed", {
        description: "Authentication could not be completed. Please try again.",
      });
    }
  }, [authError]);

  const submitCredentials = (
    email: string,
    password: string,
    options?: { demoRole?: UserRole },
  ) => {
    if (options?.demoRole) {
      setPendingRole(options.demoRole);
    }
    login(
      { email: email.trim(), password },
      {
        onSuccess: async (res) => {
          toast.success("Login Successful", {
            description: "Welcome back to Scholarly.",
          });

          const token = res?.data?.accessToken;
          if (token) {
            syncClientAuthCookie(
              token,
              rememberMe ? FOURTEEN_DAYS_SECONDS : 86400,
            );
          }
          if (res?.data?.refreshToken) {
            syncClientRefreshToken(res.data.refreshToken);
          }

          if (res?.data?.user) {
            queryClient.setQueryData(["user"], {
              success: true,
              message: res.message,
              data: res.data.user,
            });
          }

          let tokenRole =
            decodeJwtPayload(token)?.role || res?.data?.user?.role;
          try {
            const meRes = await getMe();
            queryClient.setQueryData(["user"], meRes);
            if (meRes?.data?.role) tokenRole = meRes.data.role;
          } catch {
            // Fall back to token/response role if /users/me fails transiently
            queryClient.invalidateQueries({ queryKey: ["user"] });
          }

          const targetUrl = resolvePostAuthUrl({
            accessToken: token,
            userRole: tokenRole,
            redirectUrl,
          });
          router.replace(targetUrl);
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
        onSettled: () => {
          setPendingRole(null);
        },
      },
    );
  };

  const form = useForm({
    defaultValues: {
      email: initialEmail,
      password: "",
    },
    validators: {
      onSubmit: LoginZodSchema,
    },
    onSubmit: ({ value }) => {
      submitCredentials(value.email, value.password);
    },
  });

  const handleDemoLogin = (account: (typeof DEMO_ACCOUNTS)[number]) => {
    form.setFieldValue("email", account.email);
    form.setFieldValue("password", account.password);
    submitCredentials(account.email, account.password, {
      demoRole: account.role,
    });
  };

  return (
    <div className="flex w-full flex-col">
      <AuthModeToggle active="login" />

      <h1 className="mt-6 font-heading text-[30px] leading-tight font-bold tracking-[-0.03em] text-foreground">
        Welcome back
      </h1>
      <p className="mt-2 text-[14px] leading-[21px] text-muted-foreground">
        Sign in to continue your courses, AI tutoring, and grading studio.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          form.handleSubmit();
        }}
        className="mt-6"
      >
        <FieldGroup className="gap-4">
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

          <form.Field name="password">
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid;
              return (
                <Field data-invalid={isInvalid} className="gap-1.5">
                  <div className="flex items-center justify-between">
                    <FieldLabel
                      htmlFor={field.name}
                      className="text-[13px] font-medium text-foreground"
                    >
                      Password
                    </FieldLabel>
                    <form.Subscribe selector={(state) => state.values.email}>
                      {(emailValue) => {
                        const trimmed = emailValue.trim();
                        const href = trimmed
                          ? `/forgot-password?email=${encodeURIComponent(trimmed)}`
                          : "/forgot-password";
                        return (
                          <Link
                            href={href}
                            className="text-[12px] font-medium text-primary hover:underline"
                          >
                            Forgot password?
                          </Link>
                        );
                      }}
                    </form.Subscribe>
                  </div>
                  <div className="relative">
                    <Input
                      id={field.name}
                      name={field.name}
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="••••••••••••"
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
                      aria-invalid={isInvalid}
                      className="h-[44px] rounded-[10px] border-border bg-card pr-10 pl-3.5 text-[14px] text-foreground placeholder:text-muted-foreground/70 focus-visible:border-[1.5px] focus-visible:border-primary focus-visible:ring-0 dark:bg-card"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {showPassword ? (
                        <Eye className="size-4" />
                      ) : (
                        <EyeOff className="size-4" />
                      )}
                    </button>
                  </div>
                  {isInvalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              );
            }}
          </form.Field>
        </FieldGroup>

        <label className="mt-3.5 flex w-fit cursor-pointer items-center gap-2.5 select-none">
          <Checkbox
            checked={rememberMe}
            onCheckedChange={(checked) => setRememberMe(checked === true)}
            className="size-[18px] rounded-[5px]"
          />
          <span className="text-[13px] text-muted-foreground">
            Keep me signed in for 14 days
          </span>
        </label>

        <button
          type="submit"
          disabled={isPending}
          className="mt-[22px] flex h-[46px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-primary font-heading text-[14px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending && !pendingRole ? (
            <Spinner>Signing in...</Spinner>
          ) : (
            "Log In →"
          )}
        </button>
      </form>

      <GoogleAuthButton
        redirectUrl={redirectUrl}
        errorPath="/login"
        disabled={isPending}
      />

      {/* One-tap demo login buttons for seeded accounts */}
      <div className="mt-4 rounded-[10px] border border-border bg-muted/40 p-3">
        <p className="font-mono text-[10.5px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
          Quick Demo Login
        </p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {DEMO_ACCOUNTS.map((account) => {
            const isActiveDemo = isPending && pendingRole === account.role;
            return (
              <button
                key={account.role}
                type="button"
                disabled={isPending}
                onClick={() => handleDemoLogin(account)}
                className="flex h-9 cursor-pointer items-center justify-center rounded-[8px] border border-border bg-card px-2 text-[12.5px] font-semibold text-foreground transition-colors hover:border-primary/50 hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isActiveDemo ? <Spinner className="size-3.5" /> : account.label}
              </button>
            );
          })}
        </div>
      </div>

      <p className="mt-[22px] text-center text-[13px] text-muted-foreground">
        Don&apos;t have an account yet?{" "}
        <Link
          href="/register"
          className="font-semibold text-primary hover:underline"
        >
          Sign up
        </Link>
      </p>
    </div>
  );
}

export function LoginForm() {
  return (
    <Suspense
      fallback={
        <div className="flex h-64 items-center justify-center">
          <Spinner />
        </div>
      }
    >
      <LoginFormInner />
    </Suspense>
  );
}
