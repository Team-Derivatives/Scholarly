"use client";

import { BookOpen } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  PublicCourseCard,
  PublicCourseCardSkeleton,
} from "@/components/modules/courses";
import { getCategoryCourseCount } from "@/components/modules/courses/course.utils";
import { Button } from "@/components/ui/button";
import { getAdminApiError } from "@/hooks/admin.hooks";
import { usePublicCategories, usePublicCourses } from "@/hooks/courses.hooks";
import { cn } from "@/lib/utils";

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function FeaturedCoursesSection() {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");

  const categoriesQuery = usePublicCategories();
  const categories = useMemo(
    () => categoriesQuery.data?.data ?? [],
    [categoriesQuery.data],
  );

  const coursesQuery = usePublicCourses({
    categoryId: selectedCategoryId || undefined,
    page: 1,
    limit: 6,
  });
  const courses = useMemo(
    () => coursesQuery.data?.data ?? [],
    [coursesQuery.data],
  );

  const browseAllHref = selectedCategoryId
    ? `/courses?categoryId=${selectedCategoryId}`
    : "/courses";

  return (
    <section
      id="courses"
      aria-labelledby="featured-courses-heading"
      className="w-full bg-background"
    >
      <div className="mx-auto flex max-w-[1440px] flex-col gap-10 px-6 py-16 lg:px-16 lg:py-[88px]">
        {/* Header & Category Filter Pills */}
        <div className="flex flex-col gap-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="flex max-w-[540px] flex-col gap-2.5">
              <h2
                id="featured-courses-heading"
                className="font-heading text-[30px] leading-[1.17] font-bold tracking-[-0.9px] text-foreground sm:text-[36px] sm:leading-[42px]"
              >
                Courses engineered for mastery and measurable outcomes.
              </h2>
              <p className="text-[14px] leading-[22px] text-muted-foreground">
                Every course includes an enrolled AI tutor, interactive
                assessments, and a publicly verifiable certificate.
              </p>
            </div>

            <Link
              href={browseAllHref}
              className="shrink-0 text-[13.5px] font-semibold text-primary whitespace-nowrap transition-colors hover:underline"
            >
              Browse all courses →
            </Link>
          </div>

          <div
            role="tablist"
            aria-label="Filter featured courses by category"
            className="flex flex-wrap gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!selectedCategoryId}
              onClick={() => setSelectedCategoryId("")}
              className={cn(
                "cursor-pointer rounded-full px-3.5 py-[7px] text-[12px] font-medium whitespace-nowrap transition-colors",
                !selectedCategoryId
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              All
            </button>

            {categories.map((cat) => {
              const active = selectedCategoryId === cat.id;
              const count = getCategoryCourseCount(cat);
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-[7px] text-[12px] font-medium whitespace-nowrap transition-colors",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span>{cat.name}</span>
                  {count > 0 ? (
                    <span
                      className={cn(
                        "font-mono text-[10.5px] tabular-nums",
                        active
                          ? "text-primary-foreground/85"
                          : "text-muted-foreground",
                      )}
                    >
                      {count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* Courses Grid */}
        {coursesQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <PublicCourseCardSkeleton key={idx} />
            ))}
          </div>
        ) : coursesQuery.isError ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-[12px] border border-border bg-card px-6 py-14 text-center">
            <h3 className="font-heading text-[17px] font-semibold text-foreground">
              Could not load courses
            </h3>
            <p className="max-w-md text-[13px] text-muted-foreground">
              {getAdminApiError(
                coursesQuery.error,
                "Please check your connection and try again.",
              )}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => coursesQuery.refetch()}
              className="mt-1 rounded-[8px]"
            >
              Try again
            </Button>
          </div>
        ) : courses.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-[12px] border border-border bg-card px-6 py-14 text-center">
            <div className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <BookOpen className="size-5" />
            </div>
            <h3 className="font-heading text-[17px] font-semibold text-foreground">
              No published courses in this category yet
            </h3>
            <p className="max-w-md text-[13px] text-muted-foreground">
              Explore the full catalog or switch back to view all available
              cohorts.
            </p>
            <div className="mt-1 flex items-center gap-2.5">
              {selectedCategoryId ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedCategoryId("")}
                  className="rounded-[8px]"
                >
                  Show all categories
                </Button>
              ) : null}
              <Button
                render={<Link href="/courses" />}
                nativeButton={false}
                className="rounded-[8px] bg-primary text-primary-foreground"
              >
                Browse catalog →
              </Button>
            </div>
          </div>
        ) : (
          <div
            className={cn(
              "grid grid-cols-1 gap-6 transition-opacity md:grid-cols-2 lg:grid-cols-3",
              coursesQuery.isFetching && "opacity-75",
            )}
          >
            {courses.map((course, idx) => (
              <motion.div
                key={course.id}
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.58,
                  delay: (idx % 3) * 0.06,
                  ease: EASE_OUT_EXPO,
                }}
                className="h-full"
              >
                <PublicCourseCard course={course} />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
