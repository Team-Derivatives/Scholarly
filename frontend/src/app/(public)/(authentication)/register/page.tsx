import type { Metadata } from "next";
import { RegisterForm } from "@/components/form";

export const metadata: Metadata = {
  title: "Create Account | Scholarly",
  description: "Create a Scholarly account to start learning or teaching.",
};

export default function RegisterPage() {
  return <RegisterForm />;
}
