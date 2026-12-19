import type { ReactNode } from "react";
import { DashboardShell } from "@/components/layouts/dashboard";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <DashboardShell userRole="ADMIN">{children}</DashboardShell>;
}
