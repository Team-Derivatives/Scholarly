import type { ReactNode } from "react";
import { DashboardShell } from "@/components/layouts/dashboard";

export default function StudentLayout({ children }: { children: ReactNode }) {
  return <DashboardShell userRole="STUDENT">{children}</DashboardShell>;
}
