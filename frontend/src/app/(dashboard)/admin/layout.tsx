"use client";

import {
  BookOpen,
  FolderTree,
  LayoutDashboard,
  Receipt,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import { DashboardShell } from "@/components/layouts/dashboard";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardShell
      userRole="ADMIN"
      roleTitle="Admin Desk"
      roleBadge="Administrator"
      roleBadgeClassName="border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
      footerNote="Platform Governance & Moderation"
      footerSecurityText="Role: ADMIN • Scholarly Control Plane"
      navGroups={[
        {
          title: "Executive Controls",
          items: [
            {
              label: "Overview",
              href: "/admin",
              icon: LayoutDashboard,
              isActive: (path) => path === "/admin",
            },
            {
              label: "Users",
              href: "/admin/users",
              icon: Users,
              isActive: (path) => path.startsWith("/admin/users"),
            },
            {
              label: "Categories",
              href: "/admin/categories",
              icon: FolderTree,
              isActive: (path) => path.startsWith("/admin/categories"),
            },
            {
              label: "Courses",
              href: "/admin/courses",
              icon: BookOpen,
              isActive: (path) => path.startsWith("/admin/courses"),
            },
            {
              label: "Orders & Refunds",
              href: "/admin/orders",
              icon: Receipt,
              isActive: (path) => path.startsWith("/admin/orders"),
            },
          ],
        },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
