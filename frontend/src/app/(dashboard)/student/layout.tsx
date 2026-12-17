"use client";

import {
  Award,
  BookOpen,
  CalendarCheck,
  GraduationCap,
  LayoutDashboard,
  Sparkles,
} from "lucide-react";
import type { ReactNode } from "react";
import { DashboardShell } from "@/components/layouts/dashboard";

export default function StudentLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardShell
      userRole="STUDENT"
      roleTitle="Student Portal"
      roleBadge="Student"
      roleBadgeClassName="border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-400"
      footerNote="Personalized Learning & Progress"
      footerSecurityText="Role: STUDENT • Scholarly Portal"
      navGroups={[
        {
          title: "Learning Hub",
          items: [
            {
              label: "Overview",
              href: "/student",
              icon: LayoutDashboard,
              isActive: (path) => path === "/student",
            },
            {
              label: "My Courses",
              href: "/student/courses",
              icon: BookOpen,
              isActive: (path) => path.startsWith("/student/courses"),
            },
            {
              label: "Grades",
              href: "/student/grades",
              icon: GraduationCap,
              isActive: (path) => path.startsWith("/student/grades"),
            },
            {
              label: "Attendance",
              href: "/student/attendance",
              icon: CalendarCheck,
              isActive: (path) => path.startsWith("/student/attendance"),
            },
            {
              label: "Certificates",
              href: "/student/certificates",
              icon: Award,
              isActive: (path) => path.startsWith("/student/certificates"),
            },
            {
              label: "AI Insights",
              href: "/student/insights",
              icon: Sparkles,
              isActive: (path) => path.startsWith("/student/insights"),
            },
          ],
        },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
