import type { Metadata } from "next";
import { VerifyEmailForm } from "@/components/form";

export const metadata: Metadata = {
  title: "Verify Email | Scholarly",
  description: "Verify your email address to activate your Scholarly account.",
};

export default function AccountVerifyPage() {
  return <VerifyEmailForm />;
}
