import Link from "next/link";
import { LoginForm } from "@/components/form";

export default function LoginPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1.5 text-center">
        <h1 className="text-xl font-bold tracking-tight text-foreground">
          Sign in to Scholarly
        </h1>
        <p className="text-xs text-muted-foreground">
          Enter your credentials to access your learning or teaching portal.
        </p>
      </div>

      <LoginForm />

      <p className="text-center text-xs text-muted-foreground">
        Don&apos;t have an account?{" "}
        <Link
          href="/register"
          className="font-semibold text-primary hover:underline"
        >
          Create one
        </Link>
      </p>
    </div>
  );
}
