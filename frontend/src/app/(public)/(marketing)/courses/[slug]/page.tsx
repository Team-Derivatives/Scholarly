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
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ checkout?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  return (
    <CourseDetailClient
      slug={slug}
      autoOpenCheckout={query.checkout === "1"}
    />
  );
}
