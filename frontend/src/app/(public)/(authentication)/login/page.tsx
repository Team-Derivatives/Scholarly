import type { Metadata } from "next";
import { LoginForm } from "@/components/form";

export const metadata: Metadata = {
  title: "Sign In | Scholarly",
  description: "Sign in to your Scholarly student, instructor, or admin account.",
};

export default function LoginPage() {
  return <LoginForm />;
}
