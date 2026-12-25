"use client";

import {
  Check,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Lock,
  Play,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { LessonVideoPlayer } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminApiError } from "@/hooks/admin.hooks";
import {
  useCreateCourseOrder,
  useEnrollFreeCourse,
  useMyEnrollments,
  usePublicCourse,
} from "@/hooks/courses.hooks";
import { formatCurrency } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/authProvider";
import type { PaymentGateway, PublicCourseLesson } from "@/types/courses.types";
import { formatLessonDuration, formatTotalDuration } from "./course.utils";
import { CourseCoverMedia, InstructorAvatar } from "./PublicCourseCard";

const CHECKOUT_KEY_PREFIX = "scholarly:checkout:key:";
const CHECKOUT_LAST_STORAGE_KEY = "scholarly:checkout:last";

const getOrCreateCheckoutKey = (
  courseId: string,
  gateway: PaymentGateway,
): string => {
  const storageKey = `${CHECKOUT_KEY_PREFIX}${courseId}:${gateway}`;
  try {
    const existing = window.sessionStorage.getItem(storageKey);
    if (existing) return existing;
    const next =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${courseId}-${Date.now()}`;
    window.sessionStorage.setItem(storageKey, next);
    return next;
  } catch {
    return typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${courseId}-${Date.now()}`;
  }
};

const GATEWAY_OPTIONS: Array<{
  id: PaymentGateway;
  label: string;
  description: string;
}> = [
  {
    id: "SSLCOMMERZ",
    label: "SSLCommerz",
    description: "Local cards, net banking & mobile wallets",
  },
  {
    id: "BKASH",
    label: "bKash",
    description: "Instant mobile financial service checkout",
  },
];

function CourseDetailSkeleton() {
  return (
    <section className="w-full bg-background">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-start gap-10 px-6 py-10 lg:grid-cols-[minmax(0,1fr)_424px] lg:px-20">
        <div className="flex flex-col gap-7">
          <Skeleton className="h-5 w-64" />
          <div className="flex flex-col gap-3">
            <Skeleton className="h-11 w-full max-w-[680px]" />
            <Skeleton className="h-6 w-full max-w-[600px]" />
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="mt-2 h-7 w-72" />
          </div>
          <Skeleton className="h-44 w-full rounded-[12px]" />
          <Skeleton className="h-80 w-full rounded-[12px]" />
          <Skeleton className="h-40 w-full rounded-[12px]" />
        </div>
        <Skeleton className="h-[540px] w-full rounded-[12px]" />
      </div>
    </section>
  );
}

export function CourseDetailClient({
  slug,
  autoOpenCheckout = false,
}: {
  slug: string;
  autoOpenCheckout?: boolean;
}) {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, role } = useAuth();
  const autoCheckoutHandledRef = useRef(false);

  const courseQuery = usePublicCourse(slug);
  const enrollmentsQuery = useMyEnrollments(
    isAuthenticated && role === "STUDENT",
  );
  const enrollFreeMutation = useEnrollFreeCourse();
  const createOrderMutation = useCreateCourseOrder();

  const [expandedModules, setExpandedModules] = useState<
    Record<string, boolean>
  >({});
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [selectedGateway, setSelectedGateway] =
    useState<PaymentGateway>("SSLCOMMERZ");
  const [previewLesson, setPreviewLesson] =
    useState<PublicCourseLesson | null>(null);

  const course = courseQuery.data?.data;

  const modules = useMemo(() => {
    const list = course?.modules ?? [];
    return [...list].sort((a, b) => a.orderIndex - b.orderIndex);
  }, [course?.modules]);

  const totalLessons = useMemo(() => {
    if (modules.length > 0) {
      return modules.reduce((sum, mod) => sum + (mod.lessons?.length ?? 0), 0);
    }
    return course?.lessonsCount ?? 0;
  }, [course?.lessonsCount, modules]);

  const totalDurationSeconds = useMemo(() => {
    if (modules.length > 0) {
      const fromLessons = modules.reduce(
        (modSum, mod) =>
          modSum +
          (mod.lessons ?? []).reduce(
            (lessonSum, lesson) => lessonSum + (lesson.duration ?? 0),
            0,
          ),
        0,
      );
      if (fromLessons > 0) return fromLessons;
    }
    return course?.totalDuration ?? 0;
  }, [course?.totalDuration, modules]);

  const totalDurationLabel = formatTotalDuration(totalDurationSeconds);

  const learningOutcomes = useMemo(() => {
    if (course?.learningOutcomes && course.learningOutcomes.length > 0) {
      return course.learningOutcomes.slice(0, 6);
    }
    return modules.slice(0, 6).map((mod) => mod.title);
  }, [course, modules]);

  const isEnrolled = useMemo(() => {
    if (!course) return false;
    const enrollments = enrollmentsQuery.data?.data;
    if (!Array.isArray(enrollments)) return false;
    return enrollments.some(
      (enrollment) =>
        enrollment.courseId === course.id &&
        (enrollment.status === "ACTIVE" || enrollment.status === "COMPLETED"),
    );
  }, [course, enrollmentsQuery.data]);

  useEffect(() => {
    if (
      !autoOpenCheckout ||
      autoCheckoutHandledRef.current ||
      authLoading ||
      !course ||
      !isAuthenticated
    ) {
      return;
    }
    if (role === "STUDENT" && enrollmentsQuery.isLoading) {
      return;
    }

    autoCheckoutHandledRef.current = true;
    router.replace(`/courses/${course.slug}`, { scroll: false });

    if (role !== "STUDENT") {
      toast.info("Student Account Required", {
        description:
          "Switch to a student account to enroll in or purchase courses.",
      });
      return;
    }
    if (isEnrolled) {
      toast.info("Already Enrolled", {
        description: "You already have access to this course.",
      });
      return;
    }
    if (Number(course.price ?? 0) > 0) {
      setCheckoutOpen(true);
    }
  }, [
    autoOpenCheckout,
    authLoading,
    course,
    enrollmentsQuery.isLoading,
    isAuthenticated,
    isEnrolled,
    role,
    router,
  ]);

  const toggleModule = (moduleId: string, isFirst: boolean) => {
    setExpandedModules((prev) => {
      const current = prev[moduleId] ?? isFirst;
      return { ...prev, [moduleId]: !current };
    });
  };

  const instructorStatsLine = (() => {
    const parts: string[] = [];
    if (typeof course?.instructor?.coursesCount === "number") {
      const n = course.instructor.coursesCount;
      parts.push(`${n.toLocaleString()} course${n === 1 ? "" : "s"}`);
    }
    if (typeof course?.instructor?.studentsCount === "number") {
      const n = course.instructor.studentsCount;
      parts.push(`${n.toLocaleString()} student${n === 1 ? "" : "s"}`);
    }
    if (parts.length > 0) return parts.join(" · ");
    return course?.instructor?.stats ?? null;
  })();

  const scrollToCurriculum = () => {
    const el = document.getElementById("curriculum");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  if (courseQuery.isLoading) {
    return <CourseDetailSkeleton />;
  }

  const errorStatus =
    (courseQuery.error as { status?: number; response?: { status?: number } })
      ?.status ??
    (courseQuery.error as { response?: { status?: number } })?.response?.status;

  if (courseQuery.isError && errorStatus === 404) {
    return (
      <section className="w-full bg-background">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-center gap-4 px-6 py-24 text-center lg:px-20">
          <h1 className="font-heading text-[28px] font-bold text-foreground">
            Course not found
          </h1>
          <p className="max-w-md text-[14px] text-muted-foreground">
            This course may have been archived, unpublished, or the link may be
            incorrect.
          </p>
          <Button
            render={<Link href="/courses" />}
            nativeButton={false}
            className="rounded-[10px] bg-primary text-primary-foreground"
          >
            ← Back to Catalog
          </Button>
        </div>
      </section>
    );
  }

  if (courseQuery.isError || !course) {
    return (
      <section className="w-full bg-background">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-center gap-4 px-6 py-24 text-center lg:px-20">
          <h1 className="font-heading text-[24px] font-bold text-foreground">
            Could not load course details
          </h1>
          <p className="max-w-md text-[14px] text-muted-foreground">
            {getAdminApiError(
              courseQuery.error,
              "Please check your connection and try again.",
            )}
          </p>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => courseQuery.refetch()}
              className="rounded-[10px]"
            >
              Try again
            </Button>
            <Button
              render={<Link href="/courses" />}
              nativeButton={false}
              className="rounded-[10px] bg-primary text-primary-foreground"
            >
              Back to Catalog
            </Button>
          </div>
        </div>
      </section>
    );
  }

  const priceNumber = Number(course.price ?? 0);
  const isFree = Number.isFinite(priceNumber) && priceNumber === 0;
  const enrolledCount =
    course.enrolledCount ?? course._count?.enrollments ?? undefined;
  const modulesCount = modules.length || course._count?.modules || 0;

  const heroMetaParts: string[] = [];
  if (modulesCount > 0) heroMetaParts.push(`${modulesCount} mod`);
  if (totalLessons > 0) {
    heroMetaParts.push(
      `${totalLessons} lesson${totalLessons === 1 ? "" : "s"}`,
    );
  }
  if (totalDurationLabel) heroMetaParts.push(totalDurationLabel);
  if (typeof enrolledCount === "number" && enrolledCount > 0) {
    heroMetaParts.push(`${enrolledCount.toLocaleString()} enrolled`);
  }

  const handlePrimaryAction = () => {
    if (!isAuthenticated) {
      const targetPath = isFree
        ? `/courses/${course.slug}`
        : `/courses/${course.slug}?checkout=1`;
      router.push(`/login?redirect=${encodeURIComponent(targetPath)}`);
      return;
    }
    if (role !== "STUDENT") {
      toast.info("Student Account Required", {
        description:
          "Switch to a student account to enroll in or purchase courses.",
      });
      return;
    }
    if (isFree) {
      enrollFreeMutation.mutate(course.id);
      return;
    }
    setCheckoutOpen(true);
  };

  const handleConfirmCheckout = () => {
    const idempotencyKey = getOrCreateCheckoutKey(course.id, selectedGateway);

    createOrderMutation.mutate(
      {
        courseIds: [course.id],
        idempotencyKey,
        gateway: selectedGateway,
      },
      {
        onSuccess: (res) => {
          setCheckoutOpen(false);
          const redirectUrl = res.data?.checkoutUrl;
          if (redirectUrl) {
            try {
              window.sessionStorage.setItem(
                CHECKOUT_LAST_STORAGE_KEY,
                JSON.stringify({
                  courseId: course.id,
                  courseSlug: course.slug,
                  courseTitle: course.title,
                }),
              );
              window.sessionStorage.removeItem(
                `${CHECKOUT_KEY_PREFIX}${course.id}:${selectedGateway}`,
              );
            } catch {
              // Storage may be unavailable in private browsing contexts.
            }
            window.location.assign(redirectUrl);
            return;
          }
          toast.success("Order Created", {
            description:
              res.message || "Your order has been created and is pending payment.",
          });
        },
      },
    );
  };

  const courseIncludes = [
    "Socratic AI Tutor grounded in every lesson",
    totalLessons > 0
      ? `${totalLessons} lesson${totalLessons === 1 ? "" : "s"}${totalDurationLabel ? ` (${totalDurationLabel})` : ""} with structured notes`
      : `${modulesCount > 0 ? `${modulesCount} structured modules` : "Structured curriculum"} with downloadable notes`,
    "Auto-graded quizzes & rubric lab reviews",
    "Verifiable Scholarly Certificate (QR ID)",
  ];

  return (
    <section className="w-full bg-background">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-start gap-10 px-6 py-10 lg:grid-cols-[minmax(0,1fr)_424px] lg:px-20">
        {/* Left Column */}
        <div className="flex min-w-0 flex-col gap-7">
          {/* Breadcrumb */}
          <nav
            aria-label="Course breadcrumb"
            className="flex flex-wrap items-center gap-2.5 text-[13px]"
          >
            <Link
              href="/courses"
              className="font-semibold text-primary transition-colors hover:underline"
            >
              ← Back to Catalog
            </Link>
            {course.category ? (
              <>
                <span className="text-muted-foreground" aria-hidden="true">
                  ·
                </span>
                <Link
                  href={`/courses?categoryId=${course.category.id}`}
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  {course.category.name}
                </Link>
              </>
            ) : null}
            <span className="text-muted-foreground" aria-hidden="true">
              ·
            </span>
            <span className="font-mono text-[12px] font-bold text-foreground">
              {course.slug}
            </span>
          </nav>

          {/* Hero Block */}
          <div className="flex flex-col gap-3.5">
            <h1 className="font-heading text-[32px] leading-[1.16] font-bold tracking-[-0.03em] text-foreground sm:text-[38px] sm:leading-[44px]">
              {course.title}
            </h1>

            {course.description ? (
              <p className="max-w-[780px] text-[16px] leading-[25px] text-muted-foreground">
                {course.description}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="flex items-center gap-2.5">
                <InstructorAvatar
                  name={course.instructor?.name}
                  image={course.instructor?.image}
                  size="md"
                />
                <span className="text-[13.5px] font-semibold text-foreground">
                  {course.instructor?.name || "Scholarly Instructor"}
                </span>
              </div>

              {heroMetaParts.length > 0 ? (
                <>
                  <span className="text-muted-foreground" aria-hidden="true">
                    ·
                  </span>
                  <p className="font-mono text-[12px] text-muted-foreground">
                    {heroMetaParts.join(" · ")}
                  </p>
                </>
              ) : null}
            </div>
          </div>

          {/* What You'll Master */}
          {learningOutcomes.length > 0 ? (
            <div className="flex flex-col gap-4 border-y border-border py-6">
              <h2 className="font-heading text-[20px] font-semibold tracking-[-0.01em] text-foreground">
                What you&apos;ll master
              </h2>
              <ul className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                {learningOutcomes.map((item, idx) => (
                  <li key={`${item}-${idx}`} className="flex items-start gap-2.5">
                    <Check
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-primary"
                    />
                    <span className="text-[14px] leading-[20px] text-foreground">
                      {item}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {/* Course Curriculum Accordion */}
          <div id="curriculum" className="scroll-mt-24 flex flex-col gap-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-[20px] font-semibold tracking-[-0.01em] text-foreground">
                Course Curriculum
              </h2>
              <p className="font-mono text-[12px] font-medium text-muted-foreground">
                {modulesCount} module{modulesCount === 1 ? "" : "s"} ·{" "}
                {totalLessons} lesson{totalLessons === 1 ? "" : "s"}
                {totalDurationLabel ? ` · ${totalDurationLabel}` : ""}
              </p>
            </div>

            {modules.length === 0 ? (
              <div className="rounded-[12px] border border-border bg-card px-5 py-8 text-center text-[13.5px] text-muted-foreground">
                Detailed curriculum modules will be published shortly.
              </div>
            ) : (
              <div className="divide-y divide-border overflow-hidden rounded-[12px] border border-border bg-card">
                {modules.map((mod, modIdx) => {
                  const isFirst = modIdx === 0;
                  const isOpen = expandedModules[mod.id] ?? isFirst;
                  const modLessons = [...(mod.lessons ?? [])].sort(
                    (a, b) => a.orderIndex - b.orderIndex,
                  );
                  const modDurationSeconds = modLessons.reduce(
                    (sum, lesson) => sum + (lesson.duration ?? 0),
                    0,
                  );
                  const modDurationLabel =
                    formatTotalDuration(modDurationSeconds);
                  const moduleNumber = String(modIdx + 1).padStart(2, "0");

                  return (
                    <div key={mod.id}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => toggleModule(mod.id, isFirst)}
                        className={cn(
                          "flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left transition-colors",
                          isOpen ? "bg-muted" : "bg-card hover:bg-muted/50",
                        )}
                      >
                        <span className="font-heading text-[15px] font-semibold text-foreground">
                          {moduleNumber} · {mod.title}
                        </span>
                        <span className="flex shrink-0 items-center gap-2.5 font-mono text-[11.5px] font-medium text-muted-foreground">
                          <span>
                            {modLessons.length} lesson
                            {modLessons.length === 1 ? "" : "s"}
                            {modDurationLabel ? ` · ${modDurationLabel}` : ""}
                          </span>
                          {isOpen ? (
                            <ChevronUp className="size-4" aria-hidden="true" />
                          ) : (
                            <ChevronDown
                              className="size-4"
                              aria-hidden="true"
                            />
                          )}
                        </span>
                      </button>

                      {isOpen ? (
                        <ul className="divide-y divide-border border-t border-border bg-card">
                          {modLessons.length === 0 ? (
                            <li className="px-5 py-3.5 text-[13px] text-muted-foreground">
                              Lessons are being finalized for this module.
                            </li>
                          ) : (
                            modLessons.map((lesson, lessonIdx) => {
                              const unlocked =
                                isEnrolled || Boolean(lesson.isPreview);
                              const durationStr = formatLessonDuration(
                                lesson.duration,
                              );

                              const canPlayPreview = Boolean(
                                lesson.isPreview && lesson.videoUrl,
                              );

                              return (
                                <li
                                  key={lesson.id}
                                  className="flex items-center justify-between gap-4 px-5 py-3.5"
                                >
                                  <div className="flex min-w-0 items-center gap-3">
                                    {unlocked ? (
                                      <Play
                                        aria-hidden="true"
                                        className="size-3.5 shrink-0 text-primary"
                                      />
                                    ) : (
                                      <Lock
                                        aria-hidden="true"
                                        className="size-3.5 shrink-0 text-muted-foreground"
                                      />
                                    )}
                                    {canPlayPreview ? (
                                      <button
                                        type="button"
                                        onClick={() => setPreviewLesson(lesson)}
                                        className="cursor-pointer truncate text-left text-[13.5px] font-medium text-foreground transition-colors hover:text-primary hover:underline"
                                      >
                                        {modIdx + 1}.{lessonIdx + 1}{" "}
                                        {lesson.title}
                                      </button>
                                    ) : (
                                      <span
                                        className={cn(
                                          "truncate text-[13.5px]",
                                          unlocked
                                            ? "font-medium text-foreground"
                                            : "text-muted-foreground",
                                        )}
                                      >
                                        {modIdx + 1}.{lessonIdx + 1}{" "}
                                        {lesson.title}
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex shrink-0 items-center gap-3">
                                    {lesson.isPreview ? (
                                      canPlayPreview ? (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setPreviewLesson(lesson)
                                          }
                                          className="cursor-pointer rounded-full bg-primary/12 px-2 py-[3px] text-[10.5px] font-semibold text-primary transition-colors hover:bg-primary/20"
                                        >
                                          Preview
                                        </button>
                                      ) : (
                                        <span className="rounded-full bg-primary/12 px-2 py-[3px] text-[10.5px] font-semibold text-primary">
                                          Preview
                                        </span>
                                      )
                                    ) : null}
                                    {durationStr ? (
                                      <span className="font-mono text-[11.5px] text-muted-foreground tabular-nums">
                                        {durationStr}
                                      </span>
                                    ) : null}
                                  </div>
                                </li>
                              );
                            })
                          )}
                        </ul>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Instructor Card */}
          <div className="flex flex-col gap-4 rounded-[12px] border border-border bg-card p-6">
            <h2 className="font-heading text-[18px] font-semibold text-foreground">
              Instructor
            </h2>
            <div className="flex items-center gap-4">
              <InstructorAvatar
                name={course.instructor?.name}
                image={course.instructor?.image}
                size="lg"
              />
              <div className="flex min-w-0 flex-col gap-1">
                <p className="font-heading text-[17px] font-bold text-foreground">
                  {course.instructor?.name || "Scholarly Instructor"}
                </p>
                <p className="text-[13.5px] text-muted-foreground">
                  {course.instructor?.headline ||
                    "Course Instructor · Scholarly"}
                </p>
                {instructorStatsLine ? (
                  <p className="font-mono text-[11.5px] font-medium text-primary">
                    {instructorStatsLine}
                  </p>
                ) : null}
              </div>
            </div>
            <p className="text-[14px] leading-[22px] text-muted-foreground">
              {course.instructor?.bio ||
                "Teaches structured cohorts on Scholarly with rubric-driven assessments and grounded AI tutor support."}
            </p>
          </div>
        </div>

        {/* Right Column — Sticky Enrollment Card */}
        <aside className="lg:sticky lg:top-[96px]">
          <div className="overflow-hidden rounded-[12px] border border-border bg-card shadow-[0_12px_32px_0_rgba(0,0,0,0.06)]">
            <div className="relative h-[214px] w-full overflow-hidden bg-[#09090b]">
              <CourseCoverMedia
                thumbnail={course.thumbnail}
                title={course.title}
                seed={course.slug || course.id}
                className="h-full w-full"
              />
              <button
                type="button"
                onClick={scrollToCurriculum}
                className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/15 transition-colors hover:bg-black/25"
              >
                <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#09090b]/75 px-3.5 py-2 text-[12px] font-semibold text-white backdrop-blur-xs">
                  <Play className="size-3 fill-current" aria-hidden="true" />
                  Preview syllabus
                </span>
              </button>
            </div>

            <div className="flex flex-col gap-4 p-6">
              <div className="flex flex-col gap-1">
                <p
                  className={cn(
                    "font-mono text-[32px] leading-none font-bold tabular-nums",
                    isFree ? "text-success" : "text-foreground",
                  )}
                >
                  {isFree ? "Free" : formatCurrency(course.price)}
                </p>
                <p className="text-[13px] text-muted-foreground">
                  {isFree
                    ? "Open access · No credit card required"
                    : "One-time payment · Lifetime access"}
                </p>
              </div>

              {isEnrolled ? (
                <Button
                  render={<Link href={`/student/courses/${course.id}`} />}
                  nativeButton={false}
                  className="h-[48px] w-full rounded-[10px] bg-primary font-heading text-[14.5px] font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  Continue Learning →
                </Button>
              ) : (
                <Button
                  type="button"
                  disabled={
                    enrollFreeMutation.isPending ||
                    createOrderMutation.isPending
                  }
                  onClick={handlePrimaryAction}
                  className="h-[48px] w-full rounded-[10px] bg-primary font-heading text-[14.5px] font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  {isFree
                    ? enrollFreeMutation.isPending
                      ? "Enrolling..."
                      : "Enroll Free →"
                    : createOrderMutation.isPending
                      ? "Preparing Checkout..."
                      : `Buy Now · ${formatCurrency(course.price)} →`}
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                onClick={scrollToCurriculum}
                className="h-[42px] w-full rounded-[10px] border-border bg-card text-[13.5px] font-medium text-foreground hover:bg-muted"
              >
                Explore curriculum
              </Button>

              {!isFree && !isEnrolled ? (
                <p className="text-center text-[12px] font-medium text-muted-foreground">
                  SSLCommerz &nbsp;·&nbsp; bKash
                </p>
              ) : null}

              <div className="h-px w-full bg-border" />

              <div className="flex flex-col gap-2.5">
                <p className="font-heading text-[14px] font-semibold text-foreground">
                  This course includes
                </p>
                <ul className="flex flex-col gap-2.5">
                  {courseIncludes.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check
                        aria-hidden="true"
                        className="mt-0.5 size-3.5 shrink-0 text-primary"
                      />
                      <span className="text-[13px] leading-[18px] text-muted-foreground">
                        {item}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Free Preview Lesson Video Dialog */}
      <Dialog
        open={Boolean(previewLesson)}
        onOpenChange={(open) => {
          if (!open) setPreviewLesson(null);
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-[18px]">
              {previewLesson?.title}
            </DialogTitle>
            <DialogDescription>Free preview lesson</DialogDescription>
          </DialogHeader>
          {previewLesson?.videoUrl ? (
            <div className="overflow-hidden rounded-[10px] border border-border bg-[#09090b]">
              <LessonVideoPlayer
                src={previewLesson.videoUrl}
                title={previewLesson.title}
                autoPlay
              />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Paid Checkout Gateway Dialog */}
      <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-[18px]">
              Choose payment gateway
            </DialogTitle>
            <DialogDescription>
              Review your order and choose a payment gateway.
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-[10px] border border-border bg-muted/40 p-3.5 text-[13px]">
            <p className="font-heading font-semibold text-foreground">
              {course.title}
            </p>
            {course.instructor?.name ? (
              <p className="text-[12px] text-muted-foreground">
                Instructor: {course.instructor.name}
              </p>
            ) : null}
            <div className="mt-2.5 flex items-center justify-between border-t border-border/70 pt-2">
              <span className="text-[12px] text-muted-foreground">
                Billed amount
              </span>
              <span className="font-mono text-[14px] font-bold text-foreground tabular-nums">
                BDT {priceNumber.toFixed(2)}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 py-2">
            {GATEWAY_OPTIONS.map((gw) => {
              const active = selectedGateway === gw.id;
              return (
                <button
                  key={gw.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedGateway(gw.id)}
                  className={cn(
                    "flex cursor-pointer items-center justify-between gap-3 rounded-[10px] border p-3.5 text-left transition-colors",
                    active
                      ? "border-primary bg-primary/8"
                      : "border-border bg-card hover:bg-muted/50",
                  )}
                >
                  <div className="flex items-center gap-3">
                    <CreditCard
                      aria-hidden="true"
                      className={cn(
                        "size-4 shrink-0",
                        active ? "text-primary" : "text-muted-foreground",
                      )}
                    />
                    <div>
                      <p className="text-[13.5px] font-semibold text-foreground">
                        {gw.label}
                      </p>
                      <p className="text-[12px] text-muted-foreground">
                        {gw.description}
                      </p>
                    </div>
                  </div>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-4 rounded-full border",
                      active
                        ? "border-4 border-primary bg-background"
                        : "border-border",
                    )}
                  />
                </button>
              );
            })}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setCheckoutOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={createOrderMutation.isPending}
              onClick={handleConfirmCheckout}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {createOrderMutation.isPending
                ? "Processing..."
                : `Continue to ${GATEWAY_OPTIONS.find((g) => g.id === selectedGateway)?.label} →`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
