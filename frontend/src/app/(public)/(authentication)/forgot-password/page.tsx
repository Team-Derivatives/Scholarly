import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/form";

export const metadata: Metadata = {
  title: "Forgot Password | Scholarly",
  description: "Request a password reset code for your Scholarly account.",
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
