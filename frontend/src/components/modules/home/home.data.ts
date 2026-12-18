export type HeroRole = "learners" | "instructors";

export const HERO_ROLE_CONTENT: Record<
  HeroRole,
  {
    lines: [string, string, string];
    subtitle: string;
    primaryCta: { label: string; href: string };
    secondaryCta: { label: string; href: string };
  }
> = {
  learners: {
    lines: [
      "Learn smarter with AI.",
      "Teach faster with AI.",
      "Verify every milestone.",
    ],
    subtitle:
      "One unified TypeScript LMS with a 24/7 course-grounded AI tutor, automated gap detection, instructor rubric drafts, and server-signed certificates.",
    primaryCta: { label: "Start Learning Free →", href: "/register" },
    secondaryCta: { label: "Explore Courses", href: "/courses" },
  },
  instructors: {
    lines: [
      "Author courses faster.",
      "Grade with AI rubrics.",
      "Scale every cohort.",
    ],
    subtitle:
      "Build structured curriculums with drag-and-drop modules, Gemini-powered quiz drafts, human-in-the-loop grading, and live attendance sheets.",
    primaryCta: { label: "Launch Instructor Studio →", href: "/register" },
    secondaryCta: { label: "See AI Grading", href: "#features" },
  },
};

export type PrismLayerId =
  | "mastery"
  | "assessment"
  | "curriculum"
  | "foundation";

export interface PrismLayerConfig {
  id: PrismLayerId;
  label: string;
  insetClass: string;
  lightSrc: string;
  darkSrc: string;
  initialY: number;
  enterDelay: number;
}

export const PRISM_LAYERS: PrismLayerConfig[] = [
  {
    id: "foundation",
    label: "FOUNDATION",
    insetClass: "inset-[48.31%_19.48%_11.24%_15.13%]",
    lightSrc: "/images/landing/layer-1-foundation-light.svg",
    darkSrc: "/images/landing/layer-1-foundation-dark.svg",
    initialY: 26,
    enterDelay: 0.28,
  },
  {
    id: "curriculum",
    label: "CURRICULUM",
    insetClass: "inset-[35.77%_19.48%_23.78%_15.13%]",
    lightSrc: "/images/landing/layer-2-curriculum-light.svg",
    darkSrc: "/images/landing/layer-2-curriculum-dark.svg",
    initialY: 30,
    enterDelay: 0.4,
  },
  {
    id: "assessment",
    label: "AI ASSESSMENT",
    insetClass: "inset-[23.22%_19.48%_36.33%_15.13%]",
    lightSrc: "/images/landing/layer-3-ai-assessment-light.svg",
    darkSrc: "/images/landing/layer-3-ai-assessment-dark.svg",
    initialY: 34,
    enterDelay: 0.52,
  },
  {
    id: "mastery",
    label: "NOW · MASTERY",
    insetClass: "inset-[10.67%_19.48%_48.88%_15.13%]",
    lightSrc: "/images/landing/layer-4-mastery-core-light.svg",
    darkSrc: "/images/landing/layer-4-mastery-core-dark.svg",
    initialY: 38,
    enterDelay: 0.64,
  },
];

export const RULER_ORDER: PrismLayerId[] = [
  "mastery",
  "assessment",
  "curriculum",
  "foundation",
];

export const HERO_ARCHITECTURE_CELLS = [
  "Gemini 2.5 Flash",
  "Next.js · Prisma · Socket.io",
  "WCAG 2.1 AA",
] as const;

export const HERO_PAYMENT_CELL = "Stripe · SSLCommerz · bKash";

export interface PlatformMetric {
  value: string;
  label: string;
  description: string;
}

export const PLATFORM_METRICS: PlatformMetric[] = [
  {
    value: "48,000+",
    label: "Active Learners",
    description: "Completing structured TypeScript, AI, and academic cohorts.",
  },
  {
    value: "120,000+",
    label: "AI-Evaluated Answers",
    description: "Drafted against instructor rubrics with 100% human override.",
  },
  {
    value: "18,400+",
    label: "Verified Certificates",
    description: "Signed with unique serial IDs and public employer lookup.",
  },
  {
    value: "68%",
    label: "Faster Grading",
    description: "Average weekly marking and quiz authoring time saved.",
  },
];

export interface CoreModuleRow {
  title: string;
  tag: string;
  legacyGap: string;
  solution: string;
}

export const CORE_MODULES: CoreModuleRow[] = [
  {
    title: "A · Student Experience",
    tag: "01 / LEARNER",
    legacyGap: "Legacy Gap: One-size-fits-all paths & unverifiable PDFs",
    solution:
      "Resumable video & rich-text lessons, timed quizzes, assignments, topic charts, and signed certificates.",
  },
  {
    title: "B · Instructor Suite",
    tag: "02 / AUTHORING",
    legacyGap: "Legacy Gap: Hours writing quizzes, grading & paper registers",
    solution:
      "Drag-and-drop curriculum builder, rubric-driven auto & manual grading, live Socket.io attendance, and revenue views.",
  },
  {
    title: "C · AI Intelligence Engine",
    tag: "03 / GEMINI 2.5",
    legacyGap: "Legacy Gap: Passive dashboards & slow forum wait times",
    solution:
      "Context-aware quiz generation, rubric answer evaluation, learning gap detection, lesson summaries, and 24/7 grounded tutoring.",
  },
  {
    title: "D · Commerce & Admin",
    tag: "04 / INFRASTRUCTURE",
    legacyGap: "Legacy Gap: Fragmented payment links & role spreadsheets",
    solution:
      "Unified Stripe, SSLCommerz & bKash checkout, instant enrollment unlocking, RBAC permissions, and moderation.",
  },
];

export type AiTabKey =
  | "quiz"
  | "grading"
  | "gaps"
  | "summaries"
  | "paths"
  | "assistant";

export interface AiEngineTabConfig {
  key: AiTabKey;
  tabLabel: string;
  headline: string;
  description: string;
  bullets: [string, string, string];
  badge: string;
  meta: string;
}

export const AI_ENGINE_TABS: AiEngineTabConfig[] = [
  {
    key: "quiz",
    tabLabel: "AI Quiz Generation",
    headline: "Generate rubric-aligned assessments in seconds",
    description:
      "Upload lesson transcripts, slides, or TypeScript snippets. Scholarly synthesizes MCQ, true/false, and short-answer drafts with difficulty calibration and strict Zod output validation.",
    bullets: [
      "Maps every question directly to an enrolled lesson objective",
      "Strict Zod schema contracts prevent malformed quiz payloads",
      "Saved strictly as draft until reviewed & published by instructor",
    ],
    badge: "AI-GENERATED DRAFT · MCQ",
    meta: "Module 5 · Lesson 2 · 142ms",
  },
  {
    key: "grading",
    tabLabel: "AI-Assisted Grading",
    headline: "Draft subjective feedback with instant human override",
    description:
      "Short-answer quiz responses and written assignments are evaluated against your rubric criteria, giving instructors a suggested score and line-by-line rationale ready for approval.",
    bullets: [
      "Generates suggestedScore and structured rubric feedback",
      "One-click Approve, Reject, or Override before grade release",
      "Syncs directly to student grades and triggers live notifications",
    ],
    badge: "AI EVALUATION · PENDING REVIEW",
    meta: "Assignment 3 · 185ms",
  },
  {
    key: "gaps",
    tabLabel: "Learning Gap Detection",
    headline: "Spot weak concepts before learners fall behind",
    description:
      "Continuously analyzes quiz attempts and assignment scores across modules to compute topic-level mastery scores and surface targeted remediation tasks.",
    bullets: [
      "Computes per-topic masteryScore across active enrollments",
      "Flags recurring conceptual misses across cohort attempts",
      "Feeds personalized study recommendations to the student hub",
    ],
    badge: "MASTERY TELEMETRY · LIVE",
    meta: "Cohort 12 · 4 Topics Tracked",
  },
  {
    key: "summaries",
    tabLabel: "Lesson Summarization",
    headline: "Distill long video lectures into structured study notes",
    description:
      "Every published lesson can generate a cached, Zod-validated executive summary, key takeaways, and prerequisite checklist inside the student course player.",
    bullets: [
      "Stored in lesson_summaries with Redis cache for instant reads",
      "Highlights key definitions, formulas, and code contracts",
      "Accessible directly beside the video player for fast revision",
    ],
    badge: "LESSON SUMMARY · CACHED",
    meta: "Module 2 · Lesson 4 · 9ms Cache",
  },
  {
    key: "paths",
    tabLabel: "Personalized Paths",
    headline: "Recommend the exact next lesson for each learner",
    description:
      "Pairs detected learning gaps with curriculum progress so students get prioritized, actionable next steps instead of generic course lists.",
    bullets: [
      "Ranks recommendations by mastery impact and deadline urgency",
      "Learners mark recommendations complete as gaps close",
      "Updates student analytics trend charts automatically",
    ],
    badge: "ADAPTIVE PATH · ACTIVE",
    meta: "3 Actionable Steps Queued",
  },
  {
    key: "assistant",
    tabLabel: "24/7 AI Learning Assistant",
    headline: "Course-grounded tutoring streamed in real time",
    description:
      "Students ask questions inside the course player and receive streaming answers grounded strictly in lesson materials, backed by persistent chat sessions.",
    bullets: [
      "Scoped to the active course and lesson curriculum context",
      "Streams responses via Socket.io and SSE with low latency",
      "Preserves multi-turn session history per course",
    ],
    badge: "TUTOR SESSION · STREAMING",
    meta: "Grounded in Lesson 5.2 · 68ms TTFT",
  },
];

export const AI_QUIZ_DEFAULT_QUESTION =
  "Which Redis mechanism powers Scholarly's horizontal Socket.io room synchronization across API instances?";

export const AI_QUIZ_OPTIONS = [
  { id: "A", text: "A. Redis Pub/Sub Channels", isCorrect: true },
  { id: "B", text: "B. HyperLogLog Cardinality Counters", isCorrect: false },
  { id: "C", text: "C. Geospatial Sorted Sets", isCorrect: false },
] as const;

export const COURSE_FILTER_CATEGORIES = [
  "All",
  "Full-Stack & TS",
  "AI & ML",
  "Data Analytics",
  "UI/UX Design",
  "Cloud & DevOps",
] as const;

export type CourseFilterCategory = (typeof COURSE_FILTER_CATEGORIES)[number];

export type CoursePlateKey =
  | "ts-401"
  | "ai-502"
  | "da-304"
  | "ux-210"
  | "ops-412"
  | "ts-208";

export interface FeaturedCourse {
  id: string;
  plateKey: CoursePlateKey;
  filterCategory: Exclude<CourseFilterCategory, "All">;
  categoryBadge: string;
  rating: string;
  title: string;
  meta: string;
  featureTag: string;
  price: string;
  isFree?: boolean;
}

export const FEATURED_COURSES: FeaturedCourse[] = [
  {
    id: "ts-401",
    plateKey: "ts-401",
    filterCategory: "Full-Stack & TS",
    categoryBadge: "Full-Stack & TypeScript",
    rating: "★ 4.9 (420)",
    title: "Full-Stack TypeScript with Next.js & Prisma",
    meta: "Dr. Tanvir Ahmed · 28 Lessons · 14.5 hrs",
    featureTag: "AI Tutor Included",
    price: "$49",
  },
  {
    id: "ai-502",
    plateKey: "ai-502",
    filterCategory: "AI & ML",
    categoryBadge: "AI & Machine Learning",
    rating: "★ 4.9 (315)",
    title: "Applied Multi-LLM Engineering & RAG Systems",
    meta: "Farhana Rahman · 24 Lessons · 12 hrs",
    featureTag: "AI Tutor Included",
    price: "$59",
  },
  {
    id: "da-304",
    plateKey: "da-304",
    filterCategory: "Data Analytics",
    categoryBadge: "Data Analytics",
    rating: "★ 4.8 (260)",
    title: "PostgreSQL & Data Visualization with Recharts",
    meta: "Rafiqul Islam · 18 Lessons · 9.5 hrs",
    featureTag: "AI Tutor Included",
    price: "$39",
  },
  {
    id: "ux-210",
    plateKey: "ux-210",
    filterCategory: "UI/UX Design",
    categoryBadge: "UI/UX Design",
    rating: "★ 4.9 (198)",
    title: "Accessible Design Systems with Tailwind & ShadCN",
    meta: "Nadia Chowdhury · 16 Lessons · 8 hrs",
    featureTag: "Free Starter",
    price: "Free ($0)",
    isFree: true,
  },
  {
    id: "ops-412",
    plateKey: "ops-412",
    filterCategory: "Cloud & DevOps",
    categoryBadge: "Cloud & DevOps",
    rating: "★ 4.8 (175)",
    title: "Real-Time Architecture with Redis, Socket.io & CI/CD",
    meta: "Mahmudul Hasan · 22 Lessons · 11 hrs",
    featureTag: "AI Tutor Included",
    price: "$45",
  },
  {
    id: "ts-208",
    plateKey: "ts-208",
    filterCategory: "Full-Stack & TS",
    categoryBadge: "Full-Stack & TypeScript",
    rating: "★ 4.7 (142)",
    title: "Automated Testing & Zod Validation Contracts",
    meta: "Sabrina Karim · 14 Lessons · 6.5 hrs",
    featureTag: "AI Tutor Included",
    price: "$29",
  },
];

export type WorkflowRoleKey = "students" | "instructors" | "institutes";

export interface WorkflowStep {
  number: string;
  title: string;
  description: string;
}

export const ROLE_WORKFLOW_TABS: Array<{
  key: WorkflowRoleKey;
  label: string;
}> = [
  { key: "students", label: "For Students" },
  { key: "instructors", label: "For Instructors" },
  { key: "institutes", label: "For Training Institutes" },
];

export const ROLE_WORKFLOWS: Record<WorkflowRoleKey, WorkflowStep[]> = {
  students: [
    {
      number: "01",
      title: "Discover & Enroll",
      description:
        "Join cohorts via Stripe, SSLCommerz, or bKash and unlock structured lessons immediately.",
    },
    {
      number: "02",
      title: "Learn with Grounded AI",
      description:
        "Watch lessons, read 5-bullet summaries, and ask the 24/7 course-grounded tutor anytime.",
    },
    {
      number: "03",
      title: "Close Knowledge Gaps",
      description:
        "Automated gap detection pinpoints weak concepts and recommends focused micro-drills.",
    },
    {
      number: "04",
      title: "Earn Verifiable Proof",
      description:
        "Graduate with a server-signed certificate serial ID employers verify in seconds.",
    },
  ],
  instructors: [
    {
      number: "01",
      title: "Structure Curriculum",
      description:
        "Organize courses into reorderable modules, Cloudinary video lessons, and markdown briefs.",
    },
    {
      number: "02",
      title: "Generate AI Drafts",
      description:
        "Synthesize lesson summaries and Zod-validated MCQ or short-answer quiz drafts in one click.",
    },
    {
      number: "03",
      title: "Grade & Track Live",
      description:
        "Review AI-drafted rubric scores with 100% override control and mark live session attendance.",
    },
    {
      number: "04",
      title: "Payouts & Insights",
      description:
        "Monitor enrollment velocity, pending grading queues, and net earnings from one studio.",
    },
  ],
  institutes: [
    {
      number: "01",
      title: "Provision Faculty & RBAC",
      description:
        "Onboard instructors and cohorts with strict role isolation across Admin, Instructor, and Student portals.",
    },
    {
      number: "02",
      title: "Unify Cohort Billing",
      description:
        "Accept international cards via Stripe alongside local SSLCommerz and bKash checkout webhooks.",
    },
    {
      number: "03",
      title: "Moderate & Audit",
      description:
        "Approve courses before publication, process refunds cleanly, and inspect platform-wide GMV.",
    },
    {
      number: "04",
      title: "Issue Branded Proof",
      description:
        "Deliver tamper-evident completion certificates backed by Scholarly's public serial lookup.",
    },
  ],
};

export interface SampleCertificateRecord {
  serial: string;
  recipient: string;
  course: string;
  instructor: string;
  issued: string;
  verified: boolean;
}

export const SAMPLE_CERTIFICATES: Record<string, SampleCertificateRecord> = {
  "SCH-2026-TS-88412": {
    serial: "SCH-2026-TS-88412",
    recipient: "Nafis Rahman",
    course: "Full-Stack TypeScript with Next.js & Prisma",
    instructor: "Dr. Tanvir Ahmed",
    issued: "Dec 2026",
    verified: true,
  },
  "SCH-2026-AI-49201": {
    serial: "SCH-2026-AI-49201",
    recipient: "Amina Rahman",
    course: "Applied Multi-LLM Engineering & RAG Systems",
    instructor: "Farhana Rahman",
    issued: "Nov 2026",
    verified: true,
  },
};

export const SAMPLE_CERTIFICATE_CHIPS = [
  "SCH-2026-TS-88412",
  "SCH-2026-AI-49201",
  "SCH-2026-XX-00000",
] as const;

export interface PricingTier {
  id: string;
  name: string;
  badge?: string;
  featured?: boolean;
  monthlyUsd: number;
  monthlyBdt: number;
  description: string;
  features: string[];
  ctaLabel: string;
  ctaHref: string;
}

export const PRICING_TIERS: PricingTier[] = [
  {
    id: "free-learner",
    name: "Free Learner",
    monthlyUsd: 0,
    monthlyBdt: 0,
    description:
      "Everything needed to learn from free courses and build verified proof.",
    features: [
      "Access free catalog courses",
      "20 AI tutor messages per day",
      "Automated lesson summaries",
      "Public certificate verification",
    ],
    ctaLabel: "Start Learning Free",
    ctaHref: "/register",
  },
  {
    id: "pro-instructor",
    name: "Pro Instructor",
    badge: "Most Popular",
    featured: true,
    monthlyUsd: 29,
    monthlyBdt: 2900,
    description:
      "AI authoring, rubric drafts, live attendance, and integrated payouts.",
    features: [
      "Unlimited courses & modules",
      "AI quiz generator & rubric drafts",
      "Live Socket.io attendance & charts",
      "Stripe, SSLCommerz & bKash payouts",
    ],
    ctaLabel: "Launch Instructor Studio",
    ctaHref: "/register",
  },
  {
    id: "training-institute",
    name: "Training Institute",
    monthlyUsd: 99,
    monthlyBdt: 9900,
    description:
      "Multi-instructor workspace, moderation console, and branded credentials.",
    features: [
      "Up to 15 instructor seats",
      "Admin moderation & audit console",
      "Custom certificate branding",
      "Priority Redis-cached AI quotas",
    ],
    ctaLabel: "Book Institute Demo",
    ctaHref: "#cta",
  },
];

export interface TestimonialItem {
  name: string;
  role: string;
  quote: string;
  tag: string;
}

export const TESTIMONIALS: TestimonialItem[] = [
  {
    name: "Nafis Rahman",
    role: "Junior Software Engineer, Dhaka",
    quote:
      "Whenever I got stuck on Prisma migrations at midnight, Scholarly's AI tutor answered using the exact lesson I was watching—and the gap detector flagged weak SQL topics early.",
    tag: "Full-Stack TypeScript · ID #88412",
  },
  {
    name: "Dr. Samira Tasnim",
    role: "Senior Instructor, Systems Engineering",
    quote:
      "With Scholarly drafting rubric-aligned quiz questions and subjective feedback for my review across 180 students, I cut weekly marking time by more than half.",
    tag: "Saved ~9 hrs/week across 180 students",
  },
  {
    name: "Kamrul Hasan",
    role: "Director, Apex Tech Academy",
    quote:
      "Before Scholarly, cohort attendance lived in spreadsheets and payments required manual bKash verification. Now admissions, grading, and certificates run on one system.",
    tag: "Replaced 4 separate admin tools",
  },
];

export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question:
      "Does Scholarly let AI assign final grades automatically without human review?",
    answer:
      'No. Scholarly enforces a strict "AI assists, humans decide" rule. Objective MCQs auto-grade reliably, while AI-assisted subjective rubric evaluations remain editable drafts until an instructor approves and releases them.',
  },
  {
    question: "How does the 24/7 AI Tutor stay grounded in course material?",
    answer:
      "Tutor sessions are scoped to the active course and lesson curriculum context. Prompts retrieve stored lesson content and summaries so responses stay aligned to what the instructor actually taught.",
  },
  {
    question:
      "Which payment gateways are supported for global and Bangladesh cohorts?",
    answer:
      "Scholarly integrates Stripe for global cards alongside SSLCommerz and bKash for Bangladesh cohorts, backed by idempotency keys and signed webhook verification that activate enrollments automatically.",
  },
  {
    question: "How do employers verify a Scholarly completion certificate?",
    answer:
      "Each completed course issues a server-signed certificate with a unique SCH-YYYY-CODE-NNNNN serial ID. Employers enter that serial in the verifier or open /verify/[code] to check authenticity against the ledger.",
  },
  {
    question: "What happens if Gemini 2.5 Flash hits a rate limit or timeout?",
    answer:
      "Scholarly automatically falls back to OpenRouter models while serving previously generated lesson summaries and repetitive outputs from Redis cache so learning workflows stay uninterrupted.",
  },
  {
    question:
      "Does Scholarly support live classes, session attendance, and instant updates?",
    answer:
      "Yes. Instructors can create attendance sessions and bulk-mark PRESENT, ABSENT, or LATE records while Socket.io delivers real-time notifications for grades, submissions, attendance updates, and streaming tutor replies.",
  },
  {
    question: "Is the platform WCAG 2.1 AA accessible in both Light and Dark Mode?",
    answer:
      "Yes. Both Light and Dark themes are built on high-contrast semantic surface, border, and text tokens with keyboard-accessible navigation, focus rings, and reduced-motion support.",
  },
];

export const DISPATCH_ROLES = [
  "Student / Self-Learner",
  "Course Instructor",
  "Training Institute Admin",
] as const;
