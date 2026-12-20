import type { Metadata } from "next";
import { CourseStudioClient } from "@/components/modules/instructor";

export const metadata: Metadata = {
  title: "Course Studio | Scholarly Instructor",
  description:
    "Edit course basics, pricing, thumbnail, modules, and Markdown/video lessons.",
};

export default async function InstructorCourseStudioPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  return <CourseStudioClient courseId={courseId} />;
}
