import Link from "next/link";
import { ResetPasswordForm } from "@/components/form";

export default function ResetPasswordPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1.5 text-center">
        <h1 className="text-xl font-bold tracking-tight text-foreground">
          Reset your password
        </h1>
        <p className="text-xs text-muted-foreground">
          Enter your reset token and choose a strong new password.
        </p>
      </div>

      <ResetPasswordForm />

      <p className="text-center text-xs text-muted-foreground">
        <Link
          href="/login"
          className="font-semibold text-primary hover:underline"
        >
          Return to sign in
        </Link>
      </p>
    </div>
  );
}
