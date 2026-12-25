"use client";

import { Clock, Eye, EyeOff, Mail, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
  Suspense,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAuthShowcase } from "@/components/layouts/public/AuthLayout";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useForgotPassword, useResetPassword } from "@/hooks/auth.hooks";
import { getPasswordStrength } from "@/lib/authUtils";
import { cn } from "@/lib/utils";
import { ResetPasswordSchema } from "@/validation";

const OTP_LENGTH = 6;
const RESEND_SECONDS = 60;

function formatTimer(totalSeconds: number) {
  const mins = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const secs = String(totalSeconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

function ResetPasswordFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") || "";
  const initialToken =
    searchParams.get("otp") || searchParams.get("token") || "";
  const { setPreset } = useAuthShowcase();
  const { mutate: resetPassword, isPending } = useResetPassword();
  const { mutate: resendCode, isPending: isResending } = useForgotPassword();

  const [step, setStep] = useState<"verify-code" | "new-password">(
    initialToken ? "new-password" : "verify-code",
  );
  const [email, setEmail] = useState(initialEmail);
  const [emailDraft, setEmailDraft] = useState(initialEmail);
  const [editingEmail, setEditingEmail] = useState(!initialEmail);
  const [digits, setDigits] = useState<string[]>(() => {
    const clean = initialToken.replace(/\D/g, "").slice(0, OTP_LENGTH);
    return Array.from({ length: OTP_LENGTH }, (_, i) => clean[i] ?? "");
  });
  const [token, setToken] = useState(initialToken);
  const [secondsLeft, setSecondsLeft] = useState(
    initialEmail && !initialToken ? RESEND_SECONDS : 0,
  );
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [tokenRejected, setTokenRejected] = useState(false);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    setPreset("reset-password");
  }, [setPreset]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [secondsLeft]);

  const codeValue = digits.join("");
  const isCodeComplete = codeValue.length === OTP_LENGTH;
  const strength = getPasswordStrength(newPassword);

  const focusBox = (index: number) => {
    const clamped = Math.max(0, Math.min(OTP_LENGTH - 1, index));
    inputRefs.current[clamped]?.focus();
    inputRefs.current[clamped]?.select();
  };

  const handleDigitChange = (index: number, raw: string) => {
    const clean = raw.replace(/\D/g, "");
    setErrorMessage(null);

    if (!clean) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }

    if (clean.length > 1) {
      const next = [...digits];
      for (let i = 0; i < clean.length && index + i < OTP_LENGTH; i += 1) {
        next[index + i] = clean[i];
      }
      setDigits(next);
      focusBox(Math.min(index + clean.length, OTP_LENGTH - 1));
      return;
    }

    setDigits((prev) => {
      const next = [...prev];
      next[index] = clean;
      return next;
    });
    if (index < OTP_LENGTH - 1) focusBox(index + 1);
  };

  const handleKeyDown = (
    index: number,
    e: KeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      e.preventDefault();
      setDigits((prev) => {
        const next = [...prev];
        next[index - 1] = "";
        return next;
      });
      focusBox(index - 1);
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      focusBox(index - 1);
    } else if (e.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      e.preventDefault();
      focusBox(index + 1);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "");
    if (!pasted) return;
    e.preventDefault();
    setErrorMessage(null);
    const chars = pasted.slice(0, OTP_LENGTH).split("");
    setDigits(Array.from({ length: OTP_LENGTH }, (_, i) => chars[i] ?? ""));
    focusBox(Math.min(chars.length, OTP_LENGTH - 1));
  };

  const handleSaveEmail = () => {
    const trimmed = emailDraft.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }
    setEmail(trimmed);
    setEditingEmail(false);
    setErrorMessage(null);
    router.replace(`/reset-password?email=${encodeURIComponent(trimmed)}`);
  };

  const handleResend = () => {
    const targetEmail = email.trim();
    if (secondsLeft > 0 || isResending || !targetEmail) return;
    resendCode(
      { email: targetEmail },
      {
        onSuccess: () => {
          setSecondsLeft(RESEND_SECONDS);
          setDigits(Array(OTP_LENGTH).fill(""));
          setErrorMessage(null);
          setTokenRejected(false);
          focusBox(0);
        },
      },
    );
  };

  const handleVerifyCodeSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    const targetEmail = email.trim();
    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setEditingEmail(true);
      setErrorMessage("Please enter a valid email address.");
      return;
    }
    if (!isCodeComplete) {
      setErrorMessage("Enter the 6-digit reset code sent to your email.");
      return;
    }
    setToken(codeValue);
    setTokenRejected(false);
    setStep("new-password");
  };

  const handlePasswordSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setTokenRejected(false);

    const parsed = ResetPasswordSchema.safeParse({
      email: email.trim(),
      otp: token.trim(),
      newPassword,
    });

    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ||
          "Please check your reset code and new password.",
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    resetPassword(parsed.data, {
      onSuccess: () => {
        router.push(`/login?email=${encodeURIComponent(parsed.data.email)}`);
      },
      onError: (err: unknown) => {
        const apiErr = err as {
          message?: string;
          data?: { message?: string; error?: { message?: string } };
        };
        const msg =
          apiErr?.data?.error?.message ||
          apiErr?.data?.message ||
          apiErr?.message ||
          "Invalid or expired reset code.";
        setErrorMessage(msg);
        setTokenRejected(true);
      },
    });
  };

  if (step === "verify-code") {
    const forgotHref = email.trim()
      ? `/forgot-password?email=${encodeURIComponent(email.trim())}`
      : "/forgot-password";

    return (
      <div className="flex w-full flex-col">
        <Link
          href={forgotHref}
          className="w-fit text-[13px] font-medium text-primary hover:underline"
        >
          ← Back to Forgot Password
        </Link>

        <div className="mt-6 flex size-[52px] items-center justify-center rounded-full bg-accent text-accent-foreground">
          <Mail className="size-6" />
        </div>

        <h1 className="mt-5 font-heading text-[30px] leading-tight font-bold tracking-[-0.03em] text-foreground">
          Verify reset code
        </h1>
        <p className="mt-2 text-[14px] leading-[21px] text-muted-foreground">
          {email ? (
            <>
              Enter the 6-digit reset code sent to{" "}
              <span className="font-medium text-foreground">{email}</span> to
              continue.
            </>
          ) : (
            "Enter your email address and the 6-digit reset code sent to your inbox."
          )}
        </p>

        {editingEmail ? (
          <div className="mt-4 flex gap-2">
            <Input
              type="email"
              value={emailDraft}
              onChange={(e) => setEmailDraft(e.target.value)}
              placeholder="nafis.rahman@bracu.ac.bd"
              aria-label="Account email address"
              className="h-[42px] flex-1 rounded-[10px] border-border bg-card px-3.5 text-[14px] focus-visible:border-[1.5px] focus-visible:border-primary focus-visible:ring-0 dark:bg-card"
            />
            <button
              type="button"
              onClick={handleSaveEmail}
              className="h-[42px] shrink-0 cursor-pointer rounded-[10px] bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Save
            </button>
          </div>
        ) : null}

        <form onSubmit={handleVerifyCodeSubmit} className="mt-7">
          <div
            className="grid grid-cols-6 gap-2.5 sm:gap-3"
            role="group"
            aria-label="6-digit reset code"
          >
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(el) => {
                  inputRefs.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                autoComplete={index === 0 ? "one-time-code" : "off"}
                aria-label={`Reset code digit ${index + 1} of ${OTP_LENGTH}`}
                value={digit}
                onChange={(e) => handleDigitChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={handlePaste}
                onFocus={(e) => e.currentTarget.select()}
                className={cn(
                  "h-[56px] w-full rounded-[12px] border-[1.5px] bg-card text-center font-mono text-[24px] font-bold text-foreground caret-primary transition-all outline-none sm:h-[62px]",
                  errorMessage
                    ? "border-destructive focus:border-2 focus:border-destructive"
                    : "border-border focus:border-2 focus:border-primary focus:bg-muted focus:shadow-[0px_0px_0px_4px_rgba(20,184,166,0.25)]",
                )}
              />
            ))}
          </div>

          <div className="mt-[18px] flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-border bg-muted px-3 py-2.5">
            <span className="text-[12px] text-muted-foreground">
              Didn&apos;t get a code?
            </span>
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-[6px] border border-border bg-card px-[7px] py-1 font-mono text-[10.5px] font-medium",
                  secondsLeft === 0 ? "text-success" : "text-primary",
                )}
              >
                <Clock className="size-3" />
                {secondsLeft === 0
                  ? "00:00"
                  : `Resend in ${formatTimer(secondsLeft)}`}
              </span>
              <button
                type="button"
                onClick={handleResend}
                disabled={secondsLeft > 0 || isResending || !email.trim()}
                className={cn(
                  "text-[12px] font-medium transition-colors",
                  secondsLeft > 0 || isResending || !email.trim()
                    ? "cursor-not-allowed text-muted-foreground"
                    : "cursor-pointer font-semibold text-primary hover:underline",
                )}
              >
                {isResending ? "Sending..." : "Resend Code"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={!isCodeComplete || !email.trim()}
            className="mt-[22px] flex h-[46px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-primary font-heading text-[14px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Verify Reset Code →
          </button>
        </form>

        {secondsLeft === 0 || errorMessage ? (
          <div className="mt-6 space-y-2.5 border-t border-border pt-4">
            {secondsLeft === 0 && email.trim() ? (
              <button
                type="button"
                onClick={handleResend}
                disabled={isResending}
                className="flex cursor-pointer items-center gap-2 text-left"
              >
                <span className="size-[7px] shrink-0 rounded-full bg-success" />
                <span className="font-mono text-[11px] font-bold text-success">
                  00:00
                </span>
                <span className="text-[12px] font-medium text-primary hover:underline">
                  Timer expired → Resend new reset code
                </span>
              </button>
            ) : null}
            {errorMessage ? (
              <p role="alert" className="flex items-center gap-2">
                <span className="size-[7px] shrink-0 rounded-full bg-destructive" />
                <span className="text-[12px] font-medium text-destructive">
                  {errorMessage}
                </span>
              </p>
            ) : null}
          </div>
        ) : null}

        <p className="mt-6 text-center text-[13px] text-muted-foreground">
          Entered the wrong email?{" "}
          <button
            type="button"
            onClick={() => {
              setEmailDraft(email);
              setEditingEmail((prev) => !prev);
            }}
            className="cursor-pointer font-semibold text-primary hover:underline"
          >
            Change address
          </button>
        </p>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col">
      <button
        type="button"
        onClick={() => {
          setErrorMessage(null);
          setTokenRejected(false);
          setStep("verify-code");
        }}
        className="w-fit cursor-pointer text-[13px] font-medium text-primary hover:underline"
      >
        ← Back to reset code
      </button>

      <div className="mt-6 flex size-[52px] items-center justify-center rounded-full bg-accent text-accent-foreground">
        <ShieldCheck className="size-6" />
      </div>

      <h1 className="mt-5 font-heading text-[30px] leading-tight font-bold tracking-[-0.03em] text-foreground">
        Set a new password
      </h1>
      <p className="mt-2 text-[14px] leading-[21px] text-muted-foreground">
        Create a strong new password
        {email ? (
          <>
            {" "}
            for <span className="font-medium text-foreground">{email}</span>
          </>
        ) : null}
        .
      </p>

      <form onSubmit={handlePasswordSubmit} className="mt-6 space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="new-password"
            className="block text-[13px] font-medium text-foreground"
          >
            New password
          </label>
          <div className="relative">
            <Input
              id="new-password"
              name="newPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="••••••••••••"
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                setErrorMessage(null);
              }}
              className="h-[44px] rounded-[10px] border-border bg-card pr-10 pl-3.5 text-[14px] text-foreground placeholder:text-muted-foreground/70 focus-visible:border-[1.5px] focus-visible:border-primary focus-visible:ring-0 dark:bg-card"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-muted-foreground transition-colors hover:text-foreground"
            >
              {showPassword ? (
                <Eye className="size-4" />
              ) : (
                <EyeOff className="size-4" />
              )}
            </button>
          </div>
          <div className="space-y-1.5 pt-0.5">
            <div className="grid grid-cols-4 gap-1.5">
              {[1, 2, 3, 4].map((bar) => (
                <span
                  key={bar}
                  className={cn(
                    "h-1 rounded-full transition-colors",
                    bar <= strength.score ? strength.barClass : "bg-border",
                  )}
                />
              ))}
            </div>
            <p className={cn("text-[11.5px] font-medium", strength.textClass)}>
              {strength.label}
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="confirm-password"
            className="block text-[13px] font-medium text-foreground"
          >
            Confirm new password
          </label>
          <div className="relative">
            <Input
              id="confirm-password"
              name="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="••••••••••••"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                setErrorMessage(null);
              }}
              className="h-[44px] rounded-[10px] border-border bg-card pr-10 pl-3.5 text-[14px] text-foreground placeholder:text-muted-foreground/70 focus-visible:border-[1.5px] focus-visible:border-primary focus-visible:ring-0 dark:bg-card"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={
                showConfirmPassword ? "Hide password" : "Show password"
              }
              className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-muted-foreground transition-colors hover:text-foreground"
            >
              {showConfirmPassword ? (
                <Eye className="size-4" />
              ) : (
                <EyeOff className="size-4" />
              )}
            </button>
          </div>
        </div>

        {errorMessage ? (
          <div role="alert" className="flex flex-wrap items-center gap-2">
            <span className="size-[7px] shrink-0 rounded-full bg-destructive" />
            <span className="text-[12px] font-medium text-destructive">
              {errorMessage}
            </span>
            {tokenRejected ? (
              <button
                type="button"
                onClick={() => {
                  setErrorMessage(null);
                  setTokenRejected(false);
                  setStep("verify-code");
                }}
                className="cursor-pointer text-[12px] font-semibold text-primary hover:underline"
              >
                Edit reset code
              </button>
            ) : null}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={isPending}
          className="mt-2 flex h-[46px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-primary font-heading text-[14px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? (
            <Spinner>Resetting password...</Spinner>
          ) : (
            "Reset Password →"
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-[13px] text-muted-foreground">
        Remembered your password?{" "}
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

export function ResetPasswordForm() {
  return (
    <Suspense
      fallback={
        <div className="flex h-64 items-center justify-center">
          <Spinner />
        </div>
      }
    >
      <ResetPasswordFormInner />
    </Suspense>
  );
}
