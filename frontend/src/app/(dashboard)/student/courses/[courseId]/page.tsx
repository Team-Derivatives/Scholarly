import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminTableSkeleton } from "@/components/admin/AdminStateViews";
import { CoursePlayerClient } from "@/components/modules/student";

export const metadata: Metadata = {
  title: "Course Player | Scholarly Student",
  description:
    "Watch course lessons, read structured notes, review AI summaries, and track your completion progress.",
};

export default async function StudentCoursePlayerPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  return (
    <Suspense fallback={<AdminTableSkeleton rows={6} columns={3} />}>
      <CoursePlayerClient courseId={courseId} />
    </Suspense>
  );
}
