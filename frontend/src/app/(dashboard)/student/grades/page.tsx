import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminTableSkeleton } from "@/components/admin/AdminStateViews";
import { StudentGradesClient } from "@/components/modules/student";

export const metadata: Metadata = {
  title: "My Grades | Scholarly Student",
  description:
    "View your published quiz and assignment scores along with instructor feedback.",
};

export default function StudentGradesPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={6} columns={6} />}>
      <StudentGradesClient />
    </Suspense>
  );
}
