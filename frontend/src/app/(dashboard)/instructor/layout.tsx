import type { ReactNode } from "react";
import { DashboardShell } from "@/components/layouts/dashboard";

export default function InstructorLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <DashboardShell userRole="INSTRUCTOR">{children}</DashboardShell>;
}
