"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { CoursePlateArt } from "./CoursePlateArt";
import {
  COURSE_FILTER_CATEGORIES,
  type CourseFilterCategory,
  FEATURED_COURSES,
} from "./home.data";

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function FeaturedCoursesSection() {
  const [selectedCategory, setSelectedCategory] =
    useState<CourseFilterCategory>("All");

  const filteredCourses =
    selectedCategory === "All"
      ? FEATURED_COURSES
      : FEATURED_COURSES.filter(
          (course) => course.filterCategory === selectedCategory,
        );

  return (
    <section
      id="courses"
      aria-labelledby="featured-courses-heading"
      className="w-full bg-background"
    >
      <div className="mx-auto flex max-w-[1440px] flex-col gap-10 px-6 py-16 lg:px-16 lg:py-[88px]">
        {/* Header & Category Filter Pills */}
        <div className="flex flex-col gap-5">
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

          <div
            role="tablist"
            aria-label="Filter featured courses by category"
            className="flex flex-wrap gap-2"
          >
            {COURSE_FILTER_CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(category)}
                  className={cn(
                    "cursor-pointer rounded-full px-3.5 py-[7px] text-[12px] font-medium whitespace-nowrap transition-colors",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {/* Courses Grid */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredCourses.map((course, idx) => (
            <motion.article
              key={course.id}
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{
                duration: 0.58,
                delay: (idx % 3) * 0.06,
                ease: EASE_OUT_EXPO,
              }}
              className="flex flex-col gap-3.5 rounded-[12px] border border-border bg-card p-5 transition-colors hover:border-primary/40"
            >
              <CoursePlateArt plateKey={course.plateKey} />

              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-accent px-[9px] py-1 text-[11px] font-semibold text-accent-foreground">
                  {course.categoryBadge}
                </span>
                <span className="font-mono text-[11px] font-medium text-muted-foreground">
                  {course.rating}
                </span>
              </div>

              <h3 className="min-h-[46px] font-heading text-[17px] leading-[23px] font-bold text-foreground">
                {course.title}
              </h3>

              <p className="text-[12px] text-muted-foreground">{course.meta}</p>

              <div>
                <span className="inline-block rounded-[4px] border border-border bg-muted px-2 py-[3px] font-mono text-[10px] font-medium text-muted-foreground">
                  {course.featureTag}
                </span>
              </div>

              <div className="mt-auto flex items-center justify-between border-t border-border pt-3">
                <span
                  className={cn(
                    "font-mono text-[18px] font-bold",
                    course.isFree ? "text-success" : "text-foreground",
                  )}
                >
                  {course.price}
                </span>
                <Link
                  href={`/courses?course=${course.id}`}
                  className="text-[13px] font-semibold text-primary transition-colors hover:underline"
                >
                  Preview Course →
                </Link>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
