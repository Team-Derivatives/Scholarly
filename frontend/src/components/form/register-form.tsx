"use client";

import { useForm } from "@tanstack/react-form";
import { Eye, EyeOff, GraduationCap, Monitor } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  AuthModeToggle,
  useAuthShowcase,
} from "@/components/layouts/public/AuthLayout";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useRegister } from "@/hooks/auth.hooks";
import { cn } from "@/lib/utils";
import { RegisterZodSchema } from "@/validation";

type SignupRole = "STUDENT" | "INSTRUCTOR";

function getPasswordStrength(password: string) {
  if (!password) {
    return {
      score: 0,
      barClass: "bg-border",
      textClass: "text-muted-foreground",
      label: "Use 8+ chars, a number & a symbol",
    };
  }

  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  if (score === 0) score = 1;

  if (score === 1) {
    return {
      score,
      barClass: "bg-destructive",
      textClass: "text-destructive",
      label: "Weak · Use at least 8 characters",
    };
  }
  if (score === 2) {
    return {
      score,
      barClass: "bg-amber-500",
      textClass: "text-amber-600 dark:text-amber-400",
      label: "Fair · Add a number or symbol",
    };
  }
  if (score === 3) {
    return {
      score,
      barClass: "bg-primary",
      textClass: "text-primary",
      label: "Good · Add a symbol for a strong password",
    };
  }
  return {
    score,
    barClass: "bg-success",
    textClass: "text-success",
    label: "Strong · 8+ chars, number & symbol",
  };
}

const ROLE_OPTIONS: Array<{
  value: SignupRole;
  title: string;
  description: string;
  icon: typeof GraduationCap;
}> = [
  {
    value: "STUDENT",
    title: "Student",
    description: "Enroll & learn with AI Tutor",
    icon: GraduationCap,
  },
  {
    value: "INSTRUCTOR",
    title: "Instructor",
    description: "Publish courses & auto-grade",
    icon: Monitor,
  },
];

function RegisterFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setPreset } = useAuthShowcase();
  const { mutate: register, isPending } = useRegister();

  const initialRole: SignupRole =
    searchParams.get("role")?.toUpperCase() === "INSTRUCTOR"
      ? "INSTRUCTOR"
      : "STUDENT";

  const [selectedRole, setSelectedRole] = useState<SignupRole>(initialRole);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    setPreset(
      selectedRole === "INSTRUCTOR" ? "signup-instructor" : "signup-student",
    );
  }, [selectedRole, setPreset]);

  const form = useForm({
    defaultValues: {
      name: "",
      email: "",
      password: "",
      role: initialRole,
    },
    validators: {
      onSubmit: RegisterZodSchema,
    },
    onSubmit: ({ value }) => {
      register(
        {
          name: value.name.trim(),
          email: value.email.trim(),
          password: value.password,
          role: value.role,
        },
        {
          onSuccess: () => {
            router.push(
              `/account-verify?email=${encodeURIComponent(value.email.trim())}`,
            );
          },
        },
      );
    },
  });

  const handleRoleSelect = (role: SignupRole) => {
    setSelectedRole(role);
    form.setFieldValue("role", role);
  };

  const handleOAuthNotice = (provider: "Google" | "GitHub") => {
    toast.info(`${provider} sign-up coming soon`, {
      description: "Please create your account with email for now.",
    });
  };

  const isInstructor = selectedRole === "INSTRUCTOR";

  return (
    <div className="flex w-full flex-col">
      <AuthModeToggle active="register" />

      <h1 className="mt-[18px] font-heading text-[28px] leading-tight font-bold tracking-[-0.03em] text-foreground">
        Create your account
      </h1>
      <p className="mt-1.5 text-[13.5px] leading-[20px] text-muted-foreground">
        Select your role to unlock AI tutoring or the instructor grading studio.
      </p>

      <div
        role="radiogroup"
        aria-label="Account role"
        className="mt-[18px] grid grid-cols-2 gap-3"
      >
        {ROLE_OPTIONS.map(({ value, title, description, icon: Icon }) => {
          const active = selectedRole === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => handleRoleSelect(value)}
              className={cn(
                "flex h-[74px] cursor-pointer flex-col items-start justify-between rounded-[10px] px-3.5 py-3 text-left transition-colors",
                active
                  ? "border-[1.5px] border-primary bg-muted"
                  : "border border-border bg-card hover:border-primary/40",
              )}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="flex items-center gap-[7px]">
                  <Icon
                    className={cn(
                      "size-4 shrink-0",
                      active ? "text-primary" : "text-muted-foreground",
                    )}
                  />
                  <span className="font-heading text-[13.5px] font-semibold text-foreground">
                    {title}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-4 shrink-0 items-center justify-center rounded-full border-[1.5px]",
                    active ? "border-primary bg-card" : "border-border",
                  )}
                >
                  {active ? (
                    <span className="size-2 rounded-full bg-primary" />
                  ) : null}
                </span>
              </div>
              <span className="w-full truncate text-[11.5px] text-muted-foreground">
                {description}
              </span>
            </button>
          );
        })}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          form.handleSubmit();
        }}
        className="mt-3.5"
      >
        <FieldGroup className="gap-3">
          <form.Field name="name">
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid;
              return (
                <Field data-invalid={isInvalid} className="gap-1.5">
                  <FieldLabel
                    htmlFor={field.name}
                    className="text-[13px] font-medium text-foreground"
                  >
                    Full name
                  </FieldLabel>
                  <Input
                    id={field.name}
                    name={field.name}
                    autoComplete="name"
                    placeholder={
                      isInstructor ? "Dr. Samira Tasnim" : "Nafis Rahman"
                    }
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={isInvalid}
                    className="h-[42px] rounded-[10px] border-border bg-card px-3.5 text-[14px] text-foreground placeholder:text-muted-foreground/70 focus-visible:border-[1.5px] focus-visible:border-primary focus-visible:ring-0 dark:bg-card"
                  />
                  {isInvalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              );
            }}
          </form.Field>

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
                    placeholder={
                      isInstructor
                        ? "samira.tasnim@bracu.ac.bd"
                        : "nafis.rahman@bracu.ac.bd"
                    }
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={isInvalid}
                    className="h-[42px] rounded-[10px] border-border bg-card px-3.5 text-[14px] text-foreground placeholder:text-muted-foreground/70 focus-visible:border-[1.5px] focus-visible:border-primary focus-visible:ring-0 dark:bg-card"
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
              const strength = getPasswordStrength(field.state.value);
              return (
                <Field data-invalid={isInvalid} className="gap-1.5">
                  <FieldLabel
                    htmlFor={field.name}
                    className="text-[13px] font-medium text-foreground"
                  >
                    Password
                  </FieldLabel>
                  <div className="relative">
                    <Input
                      id={field.name}
                      name={field.name}
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="••••••••••••"
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
                      aria-invalid={isInvalid}
                      className="h-[42px] rounded-[10px] border-border bg-card pr-10 pl-3.5 text-[14px] text-foreground placeholder:text-muted-foreground/70 focus-visible:border-[1.5px] focus-visible:border-primary focus-visible:ring-0 dark:bg-card"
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
                  <div className="mt-0.5 space-y-1.5">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((step) => (
                        <span
                          key={step}
                          className={cn(
                            "h-1 rounded-full transition-colors",
                            step <= strength.score
                              ? strength.barClass
                              : "bg-border",
                          )}
                        />
                      ))}
                    </div>
                    <p
                      className={cn(
                        "text-[11.5px] font-medium",
                        strength.textClass,
                      )}
                    >
                      {strength.label}
                    </p>
                  </div>
                  {isInvalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              );
            }}
          </form.Field>
        </FieldGroup>

        <button
          type="submit"
          disabled={isPending}
          className="mt-[18px] flex h-[46px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-primary font-heading text-[14px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? (
            <Spinner>Creating account...</Spinner>
          ) : isInstructor ? (
            "Create Instructor Account →"
          ) : (
            "Create Account & Send OTP →"
          )}
        </button>
      </form>

      <div className="mt-4 flex items-center gap-3">
        <span className="h-px flex-1 bg-border" />
        <span className="font-mono text-[11px] font-medium tracking-[0.08em] text-muted-foreground">
          OR
        </span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <div className="mt-3.5 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => handleOAuthNotice("Google")}
          className="flex h-[42px] cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-border bg-card text-[13.5px] font-medium text-foreground transition-colors hover:bg-muted/60"
        >
          <Image
            src="/images/auth/google-icon.svg"
            alt=""
            width={16}
            height={16}
            className="size-4 shrink-0"
          />
          Google
        </button>
        <button
          type="button"
          onClick={() => handleOAuthNotice("GitHub")}
          className="flex h-[42px] cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-border bg-card text-[13.5px] font-medium text-foreground transition-colors hover:bg-muted/60"
        >
          <Image
            src="/images/auth/github-icon.svg"
            alt=""
            width={16}
            height={16}
            className="size-4 shrink-0"
          />
          GitHub
        </button>
      </div>

      <p className="mt-4 text-center text-[13px] text-muted-foreground">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-primary hover:underline"
        >
          Log in
        </Link>
      </p>
    </div>
  );
}

export function RegisterForm() {
  return (
    <Suspense
      fallback={
        <div className="flex h-64 items-center justify-center">
          <Spinner />
        </div>
      }
    >
      <RegisterFormInner />
    </Suspense>
  );
}
