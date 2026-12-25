import type { Metadata } from "next";
import { InstructorOverviewClient } from "@/components/modules/instructor";

export const metadata: Metadata = {
  title: "Instructor Overview | Scholarly",
  description:
    "Course revenue, active enrollments, grading queue, and attendance metrics.",
};

export default function InstructorDashboardPage() {
  return <InstructorOverviewClient />;
}
