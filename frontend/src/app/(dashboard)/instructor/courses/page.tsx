import type { Metadata } from "next";
import { InstructorCoursesClient } from "@/components/modules/instructor/InstructorCoursesClient";

export const metadata: Metadata = {
  title: "My Courses | Instructor Studio",
  description:
    "Manage your courses, pricing, publishing status, and open the Curriculum Studio.",
};

export default function InstructorCoursesPage() {
  return <InstructorCoursesClient />;
}
