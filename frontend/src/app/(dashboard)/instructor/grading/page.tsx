import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminTableSkeleton } from "@/components/admin/AdminStateViews";
import { InstructorGradingClient } from "@/components/modules/instructor";

export const metadata: Metadata = {
  title: "Grading Queue | Instructor Studio",
  description:
    "Review pending assignment submissions and written quiz answers, assign marks, and publish grades.",
};

export default function InstructorGradingPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={6} columns={5} />}>
      <InstructorGradingClient />
    </Suspense>
  );
}
