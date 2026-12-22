import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminTableSkeleton } from "@/components/admin/AdminStateViews";
import { InstructorAttendanceClient } from "@/components/modules/instructor";

export const metadata: Metadata = {
  title: "Attendance | Instructor Studio",
  description:
    "Create attendance sessions, mark student roll calls, and review per-student attendance rates.",
};

export default function InstructorAttendancePage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={6} columns={4} />}>
      <InstructorAttendanceClient />
    </Suspense>
  );
}
