import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { hash } from "bcryptjs";
import { PrismaClient } from "../../generated/prisma/client.js";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is missing from .env");
}

const demoAccounts = {
  admin: {
    email: process.env.SEED_ADMIN_EMAIL || "admin@scholarly.dev",
    password: process.env.SEED_ADMIN_PASSWORD || "Admin@12345",
    name: "Scholarly Admin",
    role: "ADMIN" as const,
    headline: "Platform Administrator · Scholarly",
    bio: "Oversees instructor onboarding, moderation, and platform operations.",
  },
  instructor: {
    email: process.env.SEED_INSTRUCTOR_EMAIL || "instructor@scholarly.dev",
    password: process.env.SEED_INSTRUCTOR_PASSWORD || "Instructor@12345",
    name: "Demo Instructor",
    role: "INSTRUCTOR" as const,
    headline: "Principal Systems Educator · Scholarly",
    bio: "Teaches full-stack TypeScript, distributed systems, and practical AI engineering.",
  },
  student: {
    email: process.env.SEED_STUDENT_EMAIL || "student@scholarly.dev",
    password: process.env.SEED_STUDENT_PASSWORD || "Student@12345",
    name: "Demo Student",
    role: "STUDENT" as const,
    headline: "Computer Science Undergraduate",
    bio: null,
  },
};

const extraStudents = [
  { email: "maya.student@scholarly.dev", name: "Maya Rahman" },
  { email: "rafi.student@scholarly.dev", name: "Rafi Hasan" },
  { email: "tania.student@scholarly.dev", name: "Tania Chowdhury" },
];

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function upsertCredentialAccount(userId: string, password: string) {
  const existingAccount = await prisma.account.findFirst({
    where: { userId, providerId: "credential" },
  });

  if (existingAccount) {
    await prisma.account.update({
      where: { id: existingAccount.id },
      data: { password },
    });
  } else {
    await prisma.account.create({
      data: {
        userId,
        accountId: userId,
        providerId: "credential",
        password,
      },
    });
  }
}

async function ensureCategory(name: string, description: string) {
  const existing = await prisma.category.findFirst({ where: { name } });
  if (existing) return existing;
  return prisma.category.create({ data: { name, description } });
}

interface SeedLessonSpec {
  title: string;
  duration: number;
  isPublished: boolean;
  isPreview?: boolean;
  videoUrl?: string;
  content: string;
}

interface SeedModuleSpec {
  title: string;
  description: string;
  lessons: SeedLessonSpec[];
}

async function ensureCourseWithCurriculum(input: {
  slug: string;
  title: string;
  description: string;
  price: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  learningOutcomes: string[];
  instructorId: string;
  categoryId: string;
  modules: SeedModuleSpec[];
}) {
  const course = await prisma.course.upsert({
    where: { slug: input.slug },
    update: {
      title: input.title,
      description: input.description,
      price: input.price,
      status: input.status,
      learningOutcomes: input.learningOutcomes,
      instructorId: input.instructorId,
      categoryId: input.categoryId,
    },
    create: {
      title: input.title,
      slug: input.slug,
      description: input.description,
      price: input.price,
      status: input.status,
      learningOutcomes: input.learningOutcomes,
      instructorId: input.instructorId,
      categoryId: input.categoryId,
    },
  });

  const lessonIds: string[] = [];

  for (let mIdx = 0; mIdx < input.modules.length; mIdx += 1) {
    const modSpec = input.modules[mIdx];
    let mod = await prisma.module.findFirst({
      where: { courseId: course.id, title: modSpec.title },
    });

    if (mod) {
      mod = await prisma.module.update({
        where: { id: mod.id },
        data: { description: modSpec.description, orderIndex: mIdx },
      });
    } else {
      mod = await prisma.module.create({
        data: {
          courseId: course.id,
          title: modSpec.title,
          description: modSpec.description,
          orderIndex: mIdx,
        },
      });
    }

    for (let lIdx = 0; lIdx < modSpec.lessons.length; lIdx += 1) {
      const lessonSpec = modSpec.lessons[lIdx];
      let lesson = await prisma.lesson.findFirst({
        where: { moduleId: mod.id, title: lessonSpec.title },
      });

      if (lesson) {
        lesson = await prisma.lesson.update({
          where: { id: lesson.id },
          data: {
            duration: lessonSpec.duration,
            isPublished: lessonSpec.isPublished,
            isPreview: Boolean(lessonSpec.isPreview),
            content: lessonSpec.content,
            orderIndex: lIdx,
            ...(lessonSpec.videoUrl !== undefined && {
              videoUrl: lessonSpec.videoUrl,
            }),
          },
        });
      } else {
        lesson = await prisma.lesson.create({
          data: {
            moduleId: mod.id,
            title: lessonSpec.title,
            duration: lessonSpec.duration,
            isPublished: lessonSpec.isPublished,
            isPreview: Boolean(lessonSpec.isPreview),
            content: lessonSpec.content,
            orderIndex: lIdx,
            ...(lessonSpec.videoUrl !== undefined && {
              videoUrl: lessonSpec.videoUrl,
            }),
          },
        });
      }

      lessonIds.push(lesson.id);
    }
  }

  return { course, lessonIds };
}

async function seedEnrollmentWithProgress(input: {
  studentId: string;
  courseId: string;
  status: "ACTIVE" | "COMPLETED" | "CANCELLED";
  completedLessonIds: string[];
}) {
  const completedAt = input.status === "COMPLETED" ? new Date() : null;

  await prisma.enrollment.upsert({
    where: {
      studentId_courseId: {
        studentId: input.studentId,
        courseId: input.courseId,
      },
    },
    update: { status: input.status, completedAt },
    create: {
      studentId: input.studentId,
      courseId: input.courseId,
      status: input.status,
      completedAt,
    },
  });

  const now = new Date();
  for (const lessonId of input.completedLessonIds) {
    await prisma.lessonProgress.upsert({
      where: {
        studentId_lessonId: {
          studentId: input.studentId,
          lessonId,
        },
      },
      update: {
        isCompleted: true,
        progressPercentage: 100,
        lastWatchedAt: now,
        completedAt: now,
      },
      create: {
        studentId: input.studentId,
        lessonId,
        isCompleted: true,
        progressPercentage: 100,
        lastWatchedAt: now,
        completedAt: now,
      },
    });
  }
}

async function ensureAttendanceSession(input: {
  courseId: string;
  instructorId: string;
  lessonId?: string;
  title: string;
  daysAgo: number;
  records: Array<{ studentId: string; status: "PRESENT" | "LATE" | "ABSENT" }>;
}) {
  const sessionDate = new Date(
    Date.now() - input.daysAgo * 24 * 60 * 60 * 1000,
  );
  let session = await prisma.attendanceSession.findFirst({
    where: { courseId: input.courseId, title: input.title },
  });

  if (session) {
    session = await prisma.attendanceSession.update({
      where: { id: session.id },
      data: {
        sessionDate,
        lessonId: input.lessonId ?? null,
      },
    });
  } else {
    session = await prisma.attendanceSession.create({
      data: {
        courseId: input.courseId,
        instructorId: input.instructorId,
        lessonId: input.lessonId ?? null,
        title: input.title,
        sessionDate,
      },
    });
  }

  for (const r of input.records) {
    await prisma.attendanceRecord.upsert({
      where: {
        attendanceSessionId_studentId: {
          attendanceSessionId: session.id,
          studentId: r.studentId,
        },
      },
      update: { status: r.status },
      create: {
        attendanceSessionId: session.id,
        studentId: r.studentId,
        status: r.status,
      },
    });
  }
}

async function ensureLessonSummary(lessonId: string, summary: string) {
  const existing = await prisma.lessonSummary.findFirst({
    where: { lessonId },
  });
  if (existing) {
    await prisma.lessonSummary.update({
      where: { id: existing.id },
      data: { summary, generatedBy: "seed-demo" },
    });
  } else {
    await prisma.lessonSummary.create({
      data: { lessonId, summary, generatedBy: "seed-demo" },
    });
  }
}

async function main() {
  console.log("Starting Scholarly database seeding...");

  const hashedPasswords = {
    admin: await hash(demoAccounts.admin.password, 12),
    instructor: await hash(demoAccounts.instructor.password, 12),
    student: await hash(demoAccounts.student.password, 12),
  };

  const admin = await prisma.user.upsert({
    where: { email: demoAccounts.admin.email },
    update: {
      name: demoAccounts.admin.name,
      role: demoAccounts.admin.role,
      headline: demoAccounts.admin.headline,
      bio: demoAccounts.admin.bio,
      isActive: true,
      emailVerified: true,
    },
    create: {
      name: demoAccounts.admin.name,
      email: demoAccounts.admin.email,
      role: demoAccounts.admin.role,
      headline: demoAccounts.admin.headline,
      bio: demoAccounts.admin.bio,
      isActive: true,
      emailVerified: true,
    },
  });
  await upsertCredentialAccount(admin.id, hashedPasswords.admin);

  const instructor = await prisma.user.upsert({
    where: { email: demoAccounts.instructor.email },
    update: {
      name: demoAccounts.instructor.name,
      role: demoAccounts.instructor.role,
      headline: demoAccounts.instructor.headline,
      bio: demoAccounts.instructor.bio,
      isActive: true,
      emailVerified: true,
    },
    create: {
      name: demoAccounts.instructor.name,
      email: demoAccounts.instructor.email,
      role: demoAccounts.instructor.role,
      headline: demoAccounts.instructor.headline,
      bio: demoAccounts.instructor.bio,
      isActive: true,
      emailVerified: true,
    },
  });
  await upsertCredentialAccount(instructor.id, hashedPasswords.instructor);

  const student = await prisma.user.upsert({
    where: { email: demoAccounts.student.email },
    update: {
      name: demoAccounts.student.name,
      role: demoAccounts.student.role,
      headline: demoAccounts.student.headline,
      isActive: true,
      emailVerified: true,
    },
    create: {
      name: demoAccounts.student.name,
      email: demoAccounts.student.email,
      role: demoAccounts.student.role,
      headline: demoAccounts.student.headline,
      isActive: true,
      emailVerified: true,
    },
  });
  await upsertCredentialAccount(student.id, hashedPasswords.student);

  const peerStudents = [];
  for (const s of extraStudents) {
    const user = await prisma.user.upsert({
      where: { email: s.email },
      update: {
        name: s.name,
        role: "STUDENT",
        isActive: true,
        emailVerified: true,
      },
      create: {
        name: s.name,
        email: s.email,
        role: "STUDENT",
        isActive: true,
        emailVerified: true,
      },
    });
    await upsertCredentialAccount(user.id, hashedPasswords.student);
    peerStudents.push(user);
  }
  const [maya, rafi, tania] = peerStudents;

  const webDev = await ensureCategory(
    "Web Development",
    "Learn modern web development technologies.",
  );
  const aiMl = await ensureCategory(
    "AI & Machine Learning",
    "Practical LLM, RAG, and applied machine learning workflows.",
  );
  const systems = await ensureCategory(
    "Systems Engineering",
    "Distributed backends, caching, observability, and scaling.",
  );

  const fullStack = await ensureCourseWithCurriculum({
    slug: "full-stack-web-development",
    title: "Full Stack Web Development",
    description:
      "Learn frontend and backend development with modern TypeScript, Next.js, Express, and PostgreSQL.",
    price: 0,
    status: "PUBLISHED",
    learningOutcomes: [
      "Architect REST APIs with Express, Zod, and Prisma",
      "Build responsive dashboards using Next.js App Router",
      "Manage client cache state with TanStack Query",
      "Model relational schemas safely in PostgreSQL",
    ],
    instructorId: instructor.id,
    categoryId: webDev.id,
    modules: [
      {
        title: "Core Foundations",
        description: "Set up TypeScript workflows and clean API boundaries.",
        lessons: [
          {
            title: "Welcome & Architecture Overview",
            duration: 420,
            isPublished: true,
            isPreview: true,
            videoUrl: "https://youtu.be/8KaJRw-rfn8",
            content:
              "## Overview\n\nUnderstand how the Next.js frontend and Express + Prisma backend fit together.\n\n- **Frontend:** Next.js App Router with TanStack Query for live server state\n- **Backend:** Express API with Zod validation and Prisma ORM\n- **Database:** PostgreSQL hosted on Neon with versioned Redis caching",
          },
          {
            title: "TypeScript & Express API Patterns",
            duration: 840,
            isPublished: true,
            content:
              "## API Patterns\n\nStructure controllers, services, and Zod validation schemas consistently.",
          },
        ],
      },
      {
        title: "Frontend & Data Layer",
        description: "Connect live API endpoints to React UI and PostgreSQL.",
        lessons: [
          {
            title: "Next.js App Router & TanStack Query",
            duration: 960,
            isPublished: true,
            content:
              "## Data Fetching\n\nKeep server state predictable with query keys and invalidation.",
          },
          {
            title: "PostgreSQL & Prisma Modeling",
            duration: 780,
            isPublished: true,
            content:
              "## Relational Modeling\n\nUse composite unique indexes, enums, and migrations cleanly.",
          },
        ],
      },
    ],
  });

  const distributed = await ensureCourseWithCurriculum({
    slug: "distributed-systems-in-typescript",
    title: "Distributed Systems in TypeScript",
    description:
      "Build resilient services with idempotent APIs, Redis caching, retries, and production tracing.",
    price: 49.99,
    status: "PUBLISHED",
    learningOutcomes: [
      "Design idempotent mutation and webhook endpoints",
      "Implement versioned Redis caching with safe fallbacks",
      "Apply retry/backoff patterns without thundering herds",
      "Ship services with graceful shutdown and health probes",
    ],
    instructorId: instructor.id,
    categoryId: systems.id,
    modules: [
      {
        title: "Concurrency & Queues",
        description: "Patterns for safe retries and low-latency reads.",
        lessons: [
          {
            title: "Idempotency & Retries",
            duration: 600,
            isPublished: true,
            isPreview: true,
            content:
              "## Idempotency\n\nUse unique idempotency keys to protect orders and payment webhooks.",
          },
          {
            title: "Redis Caching Strategies",
            duration: 720,
            isPublished: true,
            content:
              "## Caching\n\nUse versioned keys so invalidation stays O(1) without KEYS scans.",
          },
        ],
      },
      {
        title: "Observability & Scaling",
        description: "Operate services cleanly under real traffic.",
        lessons: [
          {
            title: "Graceful Shutdown & Tracing",
            duration: 540,
            isPublished: true,
            content:
              "## Operations\n\nDrain active requests and close DB/Redis connections on SIGTERM.",
          },
        ],
      },
    ],
  });

  const ragDraft = await ensureCourseWithCurriculum({
    slug: "applied-rag-architectures",
    title: "Applied RAG Architectures",
    description:
      "Draft course covering embeddings, chunking strategies, evaluation harnesses, and grounded tutor chat.",
    price: 29,
    status: "DRAFT",
    learningOutcomes: [
      "Evaluate document chunking strategies on real queries",
      "Build hybrid keyword and vector retrieval pipelines",
      "Measure grounding and hallucination rates systematically",
    ],
    instructorId: instructor.id,
    categoryId: aiMl.id,
    modules: [
      {
        title: "Embeddings & Retrieval",
        description: "Turn lesson content into searchable chunks.",
        lessons: [
          {
            title: "Chunking & Vector Search",
            duration: 660,
            isPublished: false,
            content:
              "## Draft Notes\n\nCompare fixed-size vs semantic chunking trade-offs.",
          },
        ],
      },
    ],
  });

  await seedEnrollmentWithProgress({
    studentId: student.id,
    courseId: fullStack.course.id,
    status: "ACTIVE",
    completedLessonIds: fullStack.lessonIds.slice(0, 2),
  });
  await seedEnrollmentWithProgress({
    studentId: student.id,
    courseId: distributed.course.id,
    status: "COMPLETED",
    completedLessonIds: distributed.lessonIds,
  });
  await seedEnrollmentWithProgress({
    studentId: maya.id,
    courseId: fullStack.course.id,
    status: "ACTIVE",
    completedLessonIds: fullStack.lessonIds.slice(0, 1),
  });
  await seedEnrollmentWithProgress({
    studentId: rafi.id,
    courseId: fullStack.course.id,
    status: "COMPLETED",
    completedLessonIds: fullStack.lessonIds,
  });
  await seedEnrollmentWithProgress({
    studentId: tania.id,
    courseId: fullStack.course.id,
    status: "CANCELLED",
    completedLessonIds: [],
  });
  await seedEnrollmentWithProgress({
    studentId: maya.id,
    courseId: distributed.course.id,
    status: "ACTIVE",
    completedLessonIds: distributed.lessonIds.slice(0, 1),
  });

  await ensureLessonSummary(
    fullStack.lessonIds[0],
    "This lesson introduces Scholarly's full-stack architecture across Next.js App Router, Express, Prisma, and PostgreSQL.\n\nKey takeaways:\n- Keep validation at the API boundary with Zod schemas.\n- Model server state in TanStack Query and invalidate caches on mutation.\n- Use HttpOnly session cookies alongside short-lived Bearer tokens for secure dashboard routing.",
  );

  await ensureAttendanceSession({
    courseId: fullStack.course.id,
    instructorId: instructor.id,
    lessonId: fullStack.lessonIds[0],
    title: "Week 1 — Architecture Kickoff",
    daysAgo: 7,
    records: [
      { studentId: student.id, status: "PRESENT" },
      { studentId: maya.id, status: "PRESENT" },
      { studentId: rafi.id, status: "PRESENT" },
    ],
  });
  await ensureAttendanceSession({
    courseId: fullStack.course.id,
    instructorId: instructor.id,
    lessonId: fullStack.lessonIds[1],
    title: "Week 2 — Express & Zod Lab",
    daysAgo: 4,
    records: [
      { studentId: student.id, status: "LATE" },
      { studentId: maya.id, status: "PRESENT" },
      { studentId: rafi.id, status: "ABSENT" },
    ],
  });
  await ensureAttendanceSession({
    courseId: fullStack.course.id,
    instructorId: instructor.id,
    lessonId: fullStack.lessonIds[2],
    title: "Week 3 — TanStack Query Workshop",
    daysAgo: 1,
    records: [
      { studentId: student.id, status: "ABSENT" },
      { studentId: maya.id, status: "LATE" },
      { studentId: rafi.id, status: "PRESENT" },
    ],
  });

  console.log("\nScholarly database seeding completed!");
  console.log("Demo Accounts:");
  console.log(`  Admin:      ${admin.email}`);
  console.log(`  Instructor: ${instructor.email}`);
  console.log(`  Student:    ${student.email}`);
  console.log(`  Peer Students: ${extraStudents.map((s) => s.email).join(", ")}`);
  console.log(
    `Courses: ${fullStack.course.slug}, ${distributed.course.slug}, ${ragDraft.course.slug}`,
  );
}

main()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
