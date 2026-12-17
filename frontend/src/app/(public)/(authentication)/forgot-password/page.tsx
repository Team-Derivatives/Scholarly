import Link from "next/link";
import { ForgotPasswordForm } from "@/components/form";

export default function ForgotPasswordPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1.5 text-center">
        <h1 className="text-xl font-bold tracking-tight text-foreground">
          Forgot password?
        </h1>
        <p className="text-xs text-muted-foreground">
          Enter your email address and we&apos;ll send reset instructions.
        </p>
      </div>

      <ForgotPasswordForm />

      <p className="text-center text-xs text-muted-foreground">
        Remembered your password?{" "}
        <Link
          href="/login"
          className="font-semibold text-primary hover:underline"
        >
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
