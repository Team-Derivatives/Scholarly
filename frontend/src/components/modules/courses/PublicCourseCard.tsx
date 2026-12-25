"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { CoursePlateArt } from "@/components/modules/home/CoursePlateArt";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, getInitials } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type { PublicCourse } from "@/types/courses.types";
import { formatTotalDuration, getCoursePlateKey } from "./course.utils";

export function CourseCoverMedia({
  thumbnail,
  title,
  seed,
  className,
}: {
  thumbnail?: string | null;
  title: string;
  seed: string;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(thumbnail && failedSrc !== thumbnail);

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden bg-[#09090b]",
        className,
      )}
    >
      {showImage ? (
        <Image
          src={thumbnail as string}
          alt={title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          unoptimized
          onError={() => setFailedSrc(thumbnail ?? null)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center [&>div]:h-full [&>div]:w-full [&>div]:rounded-none">
          <CoursePlateArt plateKey={getCoursePlateKey(seed)} />
        </div>
      )}
    </div>
  );
}

export function InstructorAvatar({
  name,
  image,
  size = "sm",
}: {
  name?: string | null;
  image?: string | null;
  size?: "sm" | "md" | "lg";
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(image && failedSrc !== image);

  const sizeClasses =
    size === "lg"
      ? "size-[60px] text-[20px]"
      : size === "md"
        ? "size-7 text-[10px]"
        : "size-6 text-[9px]";

  if (showImage) {
    return (
      <Image
        src={image as string}
        alt={name || "Instructor"}
        width={size === "md" ? 28 : 24}
        height={size === "md" ? 28 : 24}
        unoptimized
        onError={() => setFailedSrc(image ?? null)}
        className={cn("shrink-0 rounded-full object-cover", sizeClasses)}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-accent font-heading font-bold text-accent-foreground",
        sizeClasses,
      )}
    >
      {getInitials(name)}
    </span>
  );
}

export function PublicCourseCard({ course }: { course: PublicCourse }) {
  const priceNumber = Number(course.price ?? 0);
  const isFree = Number.isFinite(priceNumber) && priceNumber === 0;
  const modulesCount = course._count?.modules;
  const durationLabel =
    typeof course.totalDuration === "number"
      ? formatTotalDuration(course.totalDuration)
      : null;

  const metaParts: string[] = [];
  if (typeof modulesCount === "number" && modulesCount > 0) {
    metaParts.push(`${modulesCount} mod`);
  }
  if (durationLabel) {
    metaParts.push(durationLabel);
  }
  const metaLine =
    metaParts.length > 0
      ? metaParts.join(" · ")
      : `${course.category?.name ?? "Published Cohort"} · Self-paced`;

  return (
    <Link
      href={`/courses/${course.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-[12px] border border-border bg-card transition-colors hover:border-primary/50"
    >
      <div className="relative h-[198px] w-full shrink-0 overflow-hidden bg-[#09090b]">
        <CourseCoverMedia
          thumbnail={course.thumbnail}
          title={course.title}
          seed={course.slug || course.id}
          className="h-full w-full"
        />

        {course.category?.name ? (
          <span className="absolute top-3.5 left-3.5 rounded-[6px] border border-white/20 bg-[#09090b]/70 px-2 py-1 font-mono text-[10.5px] font-bold text-[#99f6e4] backdrop-blur-xs">
            {course.category.name}
          </span>
        ) : null}

        {isFree ? (
          <span className="absolute top-3.5 right-3.5 rounded-[6px] bg-success/90 px-2 py-1 font-mono text-[10px] font-bold text-white">
            FREE
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-5">
        <h3 className="line-clamp-2 font-heading text-[18px] leading-[24px] font-semibold tracking-[-0.01em] text-foreground transition-colors group-hover:text-primary">
          {course.title}
        </h3>

        <p className="line-clamp-2 text-[13.5px] leading-[20px] text-muted-foreground">
          {course.description ||
            "Structured cohort with Socratic AI tutoring, quizzes, and a verifiable Scholarly credential."}
        </p>

        <div className="mt-auto flex flex-col gap-2.5 pt-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <InstructorAvatar
                name={course.instructor?.name}
                image={course.instructor?.image}
                size="sm"
              />
              <span className="truncate text-[12.5px] font-medium text-foreground">
                {course.instructor?.name || "Scholarly Instructor"}
              </span>
            </div>

            <span className="shrink-0 rounded-full bg-primary/10 px-2 py-[3px] text-[10.5px] font-semibold text-primary">
              AI Tutor
            </span>
          </div>

          <p className="font-mono text-[11.5px] text-muted-foreground">
            {metaLine}
          </p>
        </div>
      </div>

      <div className="flex h-[55px] shrink-0 items-center justify-between border-t border-border px-5">
        <span
          className={cn(
            "font-mono text-[16px] font-bold tabular-nums",
            isFree ? "text-success" : "text-foreground",
          )}
        >
          {isFree ? "Free" : formatCurrency(course.price)}
        </span>

        <span className="text-[13px] font-semibold text-primary transition-transform group-hover:translate-x-0.5">
          View syllabus →
        </span>
      </div>
    </Link>
  );
}

export function PublicCourseCardSkeleton() {
  return (
    <div className="flex h-[446px] flex-col overflow-hidden rounded-[12px] border border-border bg-card">
      <Skeleton className="h-[198px] w-full rounded-none" />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <Skeleton className="h-5 w-4/5" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <div className="mt-auto flex items-center justify-between pt-2">
          <div className="flex items-center gap-2">
            <Skeleton className="size-6 rounded-full" />
            <Skeleton className="h-3.5 w-24" />
          </div>
          <Skeleton className="h-5 w-14 rounded-full" />
        </div>
        <Skeleton className="h-3.5 w-28" />
      </div>
      <div className="flex h-[55px] items-center justify-between border-t border-border px-5">
        <Skeleton className="h-5 w-12" />
        <Skeleton className="h-4 w-24" />
      </div>
    </div>
  );
}
