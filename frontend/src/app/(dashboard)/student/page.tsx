import type { Metadata } from "next";
import { StudentOverviewClient } from "@/components/modules/student/StudentOverviewClient";

export const metadata: Metadata = {
  title: "Student Dashboard | Scholarly",
  description: "Track your active courses, progress, grades, and AI insights.",
};

export default function StudentDashboardPage() {
  return <StudentOverviewClient />;
}
