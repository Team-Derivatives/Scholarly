import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminTableSkeleton } from "@/components/admin/AdminStateViews";
import { AdminCoursesClient } from "@/components/admin/courses/AdminCoursesClient";

export const metadata: Metadata = {
  title: "Courses | Admin | Scholarly",
  description: "Review, publish, archive, and manage all platform courses.",
};

export default function AdminCoursesPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={8} columns={7} />}>
      <AdminCoursesClient />
    </Suspense>
  );
}
