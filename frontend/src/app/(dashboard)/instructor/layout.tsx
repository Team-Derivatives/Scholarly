"use client";

import {
  BookOpen,
  CalendarCheck,
  ClipboardCheck,
  LayoutDashboard,
} from "lucide-react";
import type { ReactNode } from "react";
import { DashboardShell } from "@/components/layouts/dashboard";

export default function InstructorLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <DashboardShell
      userRole="INSTRUCTOR"
      roleTitle="Instructor Studio"
      roleBadge="Instructor"
      roleBadgeClassName="border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
      footerNote="Course Authoring & Assessment"
      footerSecurityText="Role: INSTRUCTOR • Scholarly Studio"
      navGroups={[
        {
          title: "Teaching Workspace",
          items: [
            {
              label: "Overview",
              href: "/instructor",
              icon: LayoutDashboard,
              isActive: (path) => path === "/instructor",
            },
            {
              label: "My Courses",
              href: "/instructor/courses",
              icon: BookOpen,
              isActive: (path) => path.startsWith("/instructor/courses"),
            },
            {
              label: "Grading Queue",
              href: "/instructor/grading",
              icon: ClipboardCheck,
              isActive: (path) => path.startsWith("/instructor/grading"),
            },
            {
              label: "Attendance",
              href: "/instructor/attendance",
              icon: CalendarCheck,
              isActive: (path) => path.startsWith("/instructor/attendance"),
            },
          ],
        },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
