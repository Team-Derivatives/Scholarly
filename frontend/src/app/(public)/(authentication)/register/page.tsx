import Link from "next/link";
import { RegisterForm } from "@/components/form";

export default function RegisterPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1.5 text-center">
        <h1 className="text-xl font-bold tracking-tight text-foreground">
          Create your account
        </h1>
        <p className="text-xs text-muted-foreground">
          Join Scholarly as a student or instructor.
        </p>
      </div>

      <RegisterForm />

      <p className="text-center text-xs text-muted-foreground">
        Already have an account?{" "}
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
