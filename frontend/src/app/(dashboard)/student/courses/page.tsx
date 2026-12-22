import type { Metadata } from "next";
import { StudentCoursesClient } from "@/components/modules/student";

export const metadata: Metadata = {
  title: "My Courses | Scholarly Student",
  description:
    "Track your enrolled courses, lesson progress, and manage active enrollments.",
};

export default function StudentCoursesPage() {
  return <StudentCoursesClient />;
}
