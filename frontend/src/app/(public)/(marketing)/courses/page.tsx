import type { Metadata } from "next";
import { Suspense } from "react";
import { CourseCatalogClient } from "@/components/modules/courses/CourseCatalogClient";
import { PublicCourseCardSkeleton } from "@/components/modules/courses/PublicCourseCard";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Course Catalog | Scholarly",
  description:
    "Explore published university-grade cohorts with Socratic AI tutoring, rubric grading, and verifiable credentials.",
  openGraph: {
    title: "Course Catalog | Scholarly",
    description:
      "Explore published university-grade cohorts with Socratic AI tutoring, rubric grading, and verifiable credentials.",
    type: "website",
    siteName: "Scholarly",
  },
};

function CatalogFallback() {
  return (
    <section className="w-full bg-background">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-6 pt-10 pb-14 lg:px-20 lg:pt-12">
        <div className="flex flex-col gap-2.5">
          <Skeleton className="h-11 w-full max-w-[460px]" />
          <Skeleton className="h-6 w-full max-w-[640px]" />
        </div>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Skeleton className="h-[46px] w-full lg:max-w-[540px]" />
          <div className="flex gap-2.5">
            <Skeleton className="h-[40px] w-[170px]" />
            <Skeleton className="h-[40px] w-[126px]" />
            <Skeleton className="h-[40px] w-[138px]" />
          </div>
        </div>
        <div className="flex gap-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-9 w-24 rounded-full" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <PublicCourseCardSkeleton key={idx} />
          ))}
        </div>
      </div>
    </section>
  );
}

export default function CoursesPage() {
  return (
    <Suspense fallback={<CatalogFallback />}>
      <CourseCatalogClient />
    </Suspense>
  );
}
