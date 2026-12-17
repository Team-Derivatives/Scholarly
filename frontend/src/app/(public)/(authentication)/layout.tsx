import type { ReactNode } from "react";
import { AuthLayout } from "@/components/layouts/public";

export default function AuthenticationLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <AuthLayout>{children}</AuthLayout>;
}
