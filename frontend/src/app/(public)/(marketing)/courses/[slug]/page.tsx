import type { Metadata } from "next";
import { CourseDetailClient } from "@/components/modules/courses";

export const metadata: Metadata = {
  title: "Course Details | Scholarly",
  description:
    "Inspect full course syllabus, instructor profile, and enrollment options on Scholarly.",
  openGraph: {
    title: "Course Details | Scholarly",
    description:
      "Inspect full course syllabus, instructor profile, and enrollment options on Scholarly.",
    type: "website",
    siteName: "Scholarly",
  },
};

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <CourseDetailClient slug={slug} />;
}
