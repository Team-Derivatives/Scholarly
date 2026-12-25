import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Award, BookOpen, CheckCircle2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About | Scholarly",
  description:
    "Learn how Scholarly combines course-grounded AI tutoring, rubric-based grading, and verifiable certificates in one learning platform.",
  openGraph: {
    title: "About | Scholarly",
    description:
      "Learn how Scholarly combines course-grounded AI tutoring, rubric-based grading, and verifiable certificates in one learning platform.",
    type: "website",
    siteName: "Scholarly",
  },
};

const PILLARS = [
  {
    icon: Sparkles,
    title: "Course-Grounded AI Tutoring",
    description:
      "Students ask questions inside every lesson and receive explanations grounded directly in the instructor's curriculum.",
  },
  {
    icon: BookOpen,
    title: "Human-in-the-Loop Grading",
    description:
      "Instructors control every rubric and final score while AI drafts consistent feedback on quizzes and assignments.",
  },
  {
    icon: CheckCircle2,
    title: "Unified Attendance & Progress",
    description:
      "Cohort attendance, lesson completion, grades, and learning gap insights live in one workspace for students and faculty.",
  },
  {
    icon: Award,
    title: "Verifiable Digital Credentials",
    description:
      "Completed courses issue server-signed certificates that anyone can verify publicly with a unique verification code.",
  },
];

export default function AboutUsPage() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-16 lg:py-20">
      <div className="max-w-2xl">
        <p className="font-mono text-xs font-semibold tracking-[0.08em] text-primary uppercase">
          About Scholarly
        </p>
        <h1 className="mt-3 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          A focused LMS built for real teaching and measurable learning.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-muted-foreground">
          Scholarly brings course delivery, assessments, AI tutoring, grading,
          payments, and certificate verification into a single role-based
          platform designed for students, instructors, and administrators.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2">
        {PILLARS.map(({ icon: Icon, title, description }) => (
          <div
            key={title}
            className="rounded-xl border border-border bg-card p-6"
          >
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Icon className="size-5" />
            </div>
            <h2 className="mt-4 font-heading text-lg font-semibold text-foreground">
              {title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {description}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-12 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-muted/40 p-6 sm:justify-between">
        <div>
          <h2 className="font-heading text-base font-semibold text-foreground">
            Explore what&apos;s live on Scholarly
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Browse published courses or verify an issued certificate code.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button render={<Link href="/courses" />} nativeButton={false}>
            Browse Courses
            <ArrowRight className="ml-1.5 size-4" />
          </Button>
          <Button
            variant="outline"
            render={<Link href="/verify" />}
            nativeButton={false}
          >
            Verify Certificate
          </Button>
        </div>
      </div>
    </section>
  );
}
