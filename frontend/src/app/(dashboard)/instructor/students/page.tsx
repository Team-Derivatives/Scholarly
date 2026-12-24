import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminTableSkeleton } from "@/components/admin/AdminStateViews";
import { InstructorStudentsClient } from "@/components/modules/instructor";

export const metadata: Metadata = {
  title: "Enrolled Students | Instructor Studio",
  description:
    "View course enrollments, track student progress, and manage enrollment statuses.",
};

export default function InstructorStudentsPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={6} columns={4} />}>
      <InstructorStudentsClient />
    </Suspense>
  );
}
