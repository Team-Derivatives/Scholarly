import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminTableSkeleton } from "@/components/admin/AdminStateViews";
import { StudentAttendanceClient } from "@/components/modules/student";

export const metadata: Metadata = {
  title: "Attendance | Scholarly Student",
  description:
    "Review your course-wise attendance rate and live session history.",
};

export default function StudentAttendancePage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={5} columns={5} />}>
      <StudentAttendanceClient />
    </Suspense>
  );
}
