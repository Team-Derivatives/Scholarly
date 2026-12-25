import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/form";

export const metadata: Metadata = {
  title: "Reset Password | Scholarly",
  description: "Set a new password for your Scholarly account.",
};

export default function ResetPasswordPage() {
  return <ResetPasswordForm />;
}
