import Link from "next/link";
import { VerifyEmailForm } from "@/components/form";

export default function AccountVerifyPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1.5 text-center">
        <h1 className="text-xl font-bold tracking-tight text-foreground">
          Verify your email
        </h1>
        <p className="text-xs text-muted-foreground">
          Enter the 6-digit OTP sent to your email address.
        </p>
      </div>

      <VerifyEmailForm />

      <p className="text-center text-xs text-muted-foreground">
        Already verified?{" "}
        <Link
          href="/login"
          className="font-semibold text-primary hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
