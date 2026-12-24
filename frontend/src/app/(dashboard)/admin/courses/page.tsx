import { Suspense } from "react";
import { AdminTableSkeleton } from "@/components/admin/AdminStateViews";
import { AdminCoursesClient } from "@/components/admin/courses/AdminCoursesClient";

export default function AdminCoursesPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={8} columns={7} />}>
      <AdminCoursesClient />
    </Suspense>
  );
}
