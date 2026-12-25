import { createHash } from "node:crypto";

export const MODEL_NAME = "openai/gpt-4o-mini";
export const SAMPLE_PDF_URL =
	"https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf";

export const seedUuid = (key: string): string => {
	const hex = createHash("sha256")
		.update(`scholarly-seed:${key}`)
		.digest("hex");
	return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
};

export const daysAgo = (days: number): Date =>
	new Date(Date.now() - days * 86_400_000);

export const daysFromNow = (days: number): Date =>
	new Date(Date.now() + days * 86_400_000);

export const monthsAgo = (months: number, dayOfMonth = 12): Date => {
	const now = new Date();
	const targetYear = now.getUTCFullYear();
	const targetMonth = now.getUTCMonth() - months;
	const maxDay = new Date(
		Date.UTC(targetYear, targetMonth + 1, 0),
	).getUTCDate();
	const safeDay =
		months === 0
			? Math.max(1, Math.min(dayOfMonth, now.getUTCDate()))
			: Math.max(1, Math.min(dayOfMonth, maxDay));
	return new Date(Date.UTC(targetYear, targetMonth, safeDay, 10, 0, 0));
};

export const demoPasswords = {
	admin: process.env.SEED_ADMIN_PASSWORD || "Admin@12345",
	instructor: process.env.SEED_INSTRUCTOR_PASSWORD || "Instructor@12345",
	student: process.env.SEED_STUDENT_PASSWORD || "Student@12345",
};

export interface SeedUserSpec {
	key: string;
	email: string;
	name: string;
	role: "ADMIN" | "INSTRUCTOR" | "STUDENT";
	headline?: string;
	bio?: string | null;
	image?: string | null;
	isActive: boolean;
	emailVerified: boolean;
	createdAt: Date;
}

export const seedUsers: SeedUserSpec[] = [
	// Primary showcase demo accounts
	{
		key: "admin",
		email: process.env.SEED_ADMIN_EMAIL || "admin@scholarly.dev",
		name: "Scholarly Admin",
		role: "ADMIN",
		headline: "Platform Administrator · Scholarly",
		bio: "Oversees instructor onboarding, moderation, and platform operations.",
		image:
			"https://images.unsplash.com/photo-1560250097-0b93528c311a?w=256&h=256&fit=crop&crop=faces",
		isActive: true,
		emailVerified: true,
		createdAt: monthsAgo(5, 3),
	},
	{
		key: "instructor",
		email: process.env.SEED_INSTRUCTOR_EMAIL || "instructor@scholarly.dev",
		name: "Demo Instructor",
		role: "INSTRUCTOR",
		headline: "Principal Systems Educator · Scholarly",
		bio: "Teaches full-stack TypeScript, distributed systems, and practical AI engineering.",
		image:
			"https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=256&h=256&fit=crop&crop=faces",
		isActive: true,
		emailVerified: true,
		createdAt: monthsAgo(5, 6),
	},
	{
		key: "student",
		email: process.env.SEED_STUDENT_EMAIL || "student@scholarly.dev",
		name: "Demo Student",
		role: "STUDENT",
		headline: "Computer Science Undergraduate",
		bio: "Building full-stack web apps and exploring applied AI tooling.",
		image:
			"https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=256&h=256&fit=crop&crop=faces",
		isActive: true,
		emailVerified: true,
		createdAt: monthsAgo(4, 5),
	},
	// Extra admin
	{
		key: "opsAdmin",
		email: "ops.admin@scholarly.dev",
		name: "Nadia Karim",
		role: "ADMIN",
		headline: "Operations & Trust Lead · Scholarly",
		bio: "Handles refund escalations, QA checks, and catalog curation.",
		image:
			"https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=256&h=256&fit=crop&crop=faces",
		isActive: true,
		emailVerified: true,
		createdAt: monthsAgo(4, 14),
	},
	// Extra instructors
	{
		key: "instFarhan",
		email: "farhan.instructor@scholarly.dev",
		name: "Farhan Ahmed",
		role: "INSTRUCTOR",
		headline: "Staff Cloud Architect · Kubernetes & AWS",
		bio: "10+ years designing multi-region container platforms and CI/CD pipelines.",
		image:
			"https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=256&h=256&fit=crop&crop=faces",
		isActive: true,
		emailVerified: true,
		createdAt: monthsAgo(5, 18),
	},
	{
		key: "instSadia",
		email: "sadia.instructor@scholarly.dev",
		name: "Dr. Sadia Islam",
		role: "INSTRUCTOR",
		headline: "Applied ML Researcher & Data Engineer",
		bio: "Focuses on production retrieval systems, evaluation, and modern data stacks.",
		image:
			"https://images.unsplash.com/photo-1580489944761-15a19d654956?w=256&h=256&fit=crop&crop=faces",
		isActive: true,
		emailVerified: true,
		createdAt: monthsAgo(4, 20),
	},
	{
		key: "instImran",
		email: "imran.instructor@scholarly.dev",
		name: "Imran Hossain",
		role: "INSTRUCTOR",
		headline: "Principal Product Designer · Design Systems",
		bio: "Bridges accessible UI craft, Figma tokens, and frontend implementation.",
		image:
			"https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=256&h=256&fit=crop&crop=faces",
		isActive: true,
		emailVerified: true,
		createdAt: monthsAgo(3, 10),
	},
	// Extra students (including 1 inactive & 1 unverified)
	{
		key: "maya",
		email: "maya.student@scholarly.dev",
		name: "Maya Rahman",
		role: "STUDENT",
		headline: "Frontend Developer",
		image:
			"https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=256&h=256&fit=crop&crop=faces",
		isActive: true,
		emailVerified: true,
		createdAt: monthsAgo(5, 22),
	},
	{
		key: "rafi",
		email: "rafi.student@scholarly.dev",
		name: "Rafi Hasan",
		role: "STUDENT",
		headline: "Backend Engineer",
		image:
			"https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=256&h=256&fit=crop&crop=faces",
		isActive: true,
		emailVerified: true,
		createdAt: monthsAgo(4, 26),
	},
	{
		key: "tania",
		email: "tania.student@scholarly.dev",
		name: "Tania Chowdhury",
		role: "STUDENT",
		headline: "Data Analyst",
		image:
			"https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=256&h=256&fit=crop&crop=faces",
		isActive: true,
		emailVerified: true,
		createdAt: monthsAgo(3, 19),
	},
	{
		key: "arif",
		email: "arif.student@scholarly.dev",
		name: "Arif Mahmud",
		role: "STUDENT",
		headline: "DevOps Trainee",
		isActive: true,
		emailVerified: true,
		createdAt: monthsAgo(2, 8),
	},
	{
		key: "nusrat",
		email: "nusrat.student@scholarly.dev",
		name: "Nusrat Jahan",
		role: "STUDENT",
		headline: "Software Engineering Intern",
		image:
			"https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=256&h=256&fit=crop&crop=faces",
		isActive: true,
		emailVerified: true,
		createdAt: monthsAgo(2, 21),
	},
	{
		key: "tanvir",
		email: "tanvir.student@scholarly.dev",
		name: "Tanvir Alam",
		role: "STUDENT",
		headline: "Product Design Student",
		isActive: true,
		emailVerified: true,
		createdAt: monthsAgo(1, 11),
	},
	{
		key: "samira",
		email: "samira.student@scholarly.dev",
		name: "Samira Akter",
		role: "STUDENT",
		headline: "ML Enthusiast",
		isActive: true,
		emailVerified: true,
		createdAt: monthsAgo(0, 2),
	},
	{
		key: "kabir",
		email: "kabir.inactive@scholarly.dev",
		name: "Kabir Uddin",
		role: "STUDENT",
		headline: "Paused Account",
		isActive: false,
		emailVerified: true,
		createdAt: monthsAgo(0, 4),
	},
	{
		key: "laila",
		email: "laila.unverified@scholarly.dev",
		name: "Laila Begum",
		role: "STUDENT",
		headline: "Pending Email Verification",
		isActive: true,
		emailVerified: false,
		createdAt: monthsAgo(0, 5),
	},
];

export const seedCategories = [
	{
		key: "web",
		name: "Web Development",
		description: "Learn modern web development technologies.",
	},
	{
		key: "ai",
		name: "AI & Machine Learning",
		description: "Practical LLM, RAG, and applied machine learning workflows.",
	},
	{
		key: "systems",
		name: "Systems Engineering",
		description: "Distributed backends, caching, observability, and scaling.",
	},
	{
		key: "cloud",
		name: "Cloud & DevOps",
		description: "Containers, Kubernetes, CI/CD automation, and cloud security.",
	},
	{
		key: "data",
		name: "Data Engineering",
		description: "SQL mastery, pipelines, warehouses, and analytics engineering.",
	},
	{
		key: "design",
		name: "UI/UX & Product Design",
		description: "Accessible interfaces, design systems, and UX research.",
	},
] as const;

export interface SeedLessonSpec {
	title: string;
	duration: number;
	isPublished: boolean;
	isPreview?: boolean;
	videoUrl?: string;
	content: string;
}

export interface SeedModuleSpec {
	title: string;
	description: string;
	lessons: SeedLessonSpec[];
}

export interface SeedCourseSpec {
	key: string;
	slug: string;
	title: string;
	description: string;
	thumbnail: string;
	price: number;
	status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
	instructorKey: string;
	categoryKey: string;
	learningOutcomes: string[];
	updatedAt: Date;
	modules: SeedModuleSpec[];
}

const YT_VIDEOS = [
	"https://youtu.be/8KaJRw-rfn8",
	"https://youtu.be/Oe421EPjeBE",
	"https://youtu.be/rfscVS0vtbw",
	"https://youtu.be/Tn6-PIqc4UM",
	"https://youtu.be/qw--VYLpxG4",
	"https://youtu.be/fqMOX6JJhGo",
];

// BDT prices (~125 BDT/USD) spanning: free (0), 0-3000, 0-6000, 0-12000, 12000+
export const seedCourses: SeedCourseSpec[] = [
	{
		key: "fullStack",
		slug: "full-stack-web-development",
		title: "Full Stack Web Development",
		description:
			"Learn frontend and backend development with modern TypeScript, Next.js, Express, and PostgreSQL.",
		thumbnail:
			"https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&h=450&fit=crop",
		price: 0,
		status: "PUBLISHED",
		instructorKey: "instructor",
		categoryKey: "web",
		updatedAt: daysAgo(2),
		learningOutcomes: [
			"Architect REST APIs with Express, Zod, and Prisma",
			"Build responsive dashboards using Next.js App Router",
			"Manage client cache state with TanStack Query",
			"Model relational schemas safely in PostgreSQL",
		],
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
						videoUrl: YT_VIDEOS[0],
						content:
							"## Overview\n\nUnderstand how the Next.js frontend and Express + Prisma backend fit together.\n\n- **Frontend:** Next.js App Router with TanStack Query for live server state\n- **Backend:** Express API with Zod validation and Prisma ORM\n- **Database:** PostgreSQL hosted on Neon with versioned Redis caching",
					},
					{
						title: "TypeScript & Express API Patterns",
						duration: 840,
						isPublished: true,
						videoUrl: YT_VIDEOS[1],
						content:
							"## API Patterns\n\nStructure controllers, services, and Zod validation schemas consistently across modules.",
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
						videoUrl: YT_VIDEOS[3],
						content:
							"## Data Fetching\n\nKeep server state predictable with stable query keys and targeted invalidation.",
					},
					{
						title: "PostgreSQL & Prisma Modeling",
						duration: 780,
						isPublished: true,
						videoUrl: YT_VIDEOS[4],
						content:
							"## Relational Modeling\n\nUse composite unique indexes, enums, and migrations cleanly.",
					},
				],
			},
		],
	},
	{
		key: "distributed",
		slug: "distributed-systems-in-typescript",
		title: "Distributed Systems in TypeScript",
		description:
			"Build resilient services with idempotent APIs, Redis caching, retries, and production tracing.",
		thumbnail:
			"https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=800&h=450&fit=crop",
		price: 6249,
		status: "PUBLISHED",
		instructorKey: "instructor",
		categoryKey: "systems",
		updatedAt: daysAgo(5),
		learningOutcomes: [
			"Design idempotent mutation and webhook endpoints",
			"Implement versioned Redis caching with safe fallbacks",
			"Apply retry/backoff patterns without thundering herds",
			"Ship services with graceful shutdown and health probes",
		],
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
						videoUrl: YT_VIDEOS[1],
						content:
							"## Idempotency\n\nUse unique idempotency keys to protect orders and payment webhooks from duplicate execution.",
					},
					{
						title: "Redis Caching Strategies",
						duration: 720,
						isPublished: true,
						content:
							"## Caching\n\nUse versioned keys so invalidation stays O(1) without expensive KEYS scans.",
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
							"## Operations\n\nDrain active requests and close DB/Redis connections cleanly on SIGTERM.",
					},
					{
						title: "Circuit Breakers & Rate Limits",
						duration: 660,
						isPublished: true,
						content:
							"## Resilience\n\nProtect downstream dependencies with token buckets and fail-fast breakers.",
					},
				],
			},
		],
	},
	{
		key: "ragDraft",
		slug: "applied-rag-architectures",
		title: "Applied RAG Architectures",
		description:
			"Draft course covering embeddings, chunking strategies, evaluation harnesses, and grounded tutor chat.",
		thumbnail:
			"https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&h=450&fit=crop",
		price: 3625,
		status: "DRAFT",
		instructorKey: "instructor",
		categoryKey: "ai",
		updatedAt: daysAgo(12),
		learningOutcomes: [
			"Evaluate document chunking strategies on real queries",
			"Build hybrid keyword and vector retrieval pipelines",
			"Measure grounding and hallucination rates systematically",
		],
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
							"## Draft Notes\n\nCompare fixed-size vs semantic chunking trade-offs in pgvector.",
					},
					{
						title: "Hybrid BM25 & Cosine Ranking",
						duration: 720,
						isPublished: false,
						content:
							"## Ranking\n\nFuse lexical recall with semantic similarity using reciprocal rank fusion.",
					},
				],
			},
		],
	},
	{
		key: "nextjsPerf",
		slug: "nextjs-performance-mastery",
		title: "Next.js Performance Mastery",
		description:
			"Eliminate waterfalls, tune Core Web Vitals, stream RSC payloads, and optimize image delivery.",
		thumbnail:
			"https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&h=450&fit=crop",
		price: 9875,
		status: "PUBLISHED",
		instructorKey: "instructor",
		categoryKey: "web",
		updatedAt: daysAgo(1),
		learningOutcomes: [
			"Diagnose LCP, CLS, and INP regressions with traces",
			"Split server and client bundles for smaller JS payloads",
			"Use Suspense streaming and route caching effectively",
		],
		modules: [
			{
				title: "Rendering & Caching",
				description: "Control server/client boundaries and cache lifetimes.",
				lessons: [
					{
						title: "Streaming with React Suspense",
						duration: 780,
						isPublished: true,
						isPreview: true,
						videoUrl: YT_VIDEOS[3],
						content:
							"## Streaming\n\nKeep shells fast by deferring slow data sections behind Suspense boundaries.",
					},
					{
						title: "Bundle Analysis & Tree Shaking",
						duration: 690,
						isPublished: true,
						content:
							"## Bundle Hygiene\n\nLazy-load heavy client charts and editors only when opened.",
					},
				],
			},
			{
				title: "Web Vitals Lab",
				description: "Measure real user metrics and fix regressions.",
				lessons: [
					{
						title: "Optimizing Images & Fonts",
						duration: 540,
						isPublished: true,
						content:
							"## Assets\n\nPreload hero fonts, size responsive images, and prevent layout shift.",
					},
					{
						title: "Profiling Re-renders in DevTools",
						duration: 620,
						isPublished: true,
						content:
							"## Profiling\n\nMemoize expensive derivations and isolate rapidly updating state.",
					},
				],
			},
		],
	},
	{
		key: "postgresDeepDive",
		slug: "postgresql-internals-and-indexing",
		title: "PostgreSQL Internals & Indexing",
		description:
			"Master EXPLAIN ANALYZE, B-tree/GIN/HNSW indexes, MVCC locking, and zero-downtime migrations.",
		thumbnail:
			"https://images.unsplash.com/photo-1544383835-bda2bc66a55d?w=800&h=450&fit=crop",
		price: 15000,
		status: "PUBLISHED",
		instructorKey: "instructor",
		categoryKey: "systems",
		updatedAt: daysAgo(4),
		learningOutcomes: [
			"Read EXPLAIN (ANALYZE, BUFFERS) output fluently",
			"Choose between B-tree, GIN, GiST, and HNSW indexes",
			"Write lock-safe schema migrations on live tables",
		],
		modules: [
			{
				title: "Query Planning",
				description: "Understand how Postgres picks execution plans.",
				lessons: [
					{
						title: "Reading EXPLAIN ANALYZE",
						duration: 840,
						isPublished: true,
						isPreview: true,
						videoUrl: YT_VIDEOS[4],
						content:
							"## Query Plans\n\nSpot sequential scans, nested loop blowups, and disk spills.",
					},
					{
						title: "Composite & Partial Indexes",
						duration: 900,
						isPublished: true,
						content:
							"## Indexing\n\nOrder columns by selectivity and narrow hot indexes with WHERE clauses.",
					},
				],
			},
			{
				title: "Transactions & Safety",
				description: "Prevent deadlocks and table rewrites.",
				lessons: [
					{
						title: "MVCC & Vacuum Basics",
						duration: 720,
						isPublished: true,
						content:
							"## MVCC\n\nLearn how tuple visibility and autovacuum keep bloat under control.",
					},
					{
						title: "Zero-Downtime Migrations",
						duration: 600,
						isPublished: true,
						content:
							"## Expand & Contract\n\nRoll out column renames and backfills without blocking writes.",
					},
				],
			},
		],
	},
	{
		key: "legacyNode",
		slug: "legacy-express-4-workshop",
		title: "Legacy Express 4 Workshop",
		description:
			"Archived workshop preserved for reference covering Express 4 middleware and callback patterns.",
		thumbnail:
			"https://images.unsplash.com/photo-1516116216624-53e697fedbea?w=800&h=450&fit=crop",
		price: 2375,
		status: "ARCHIVED",
		instructorKey: "instructor",
		categoryKey: "web",
		updatedAt: monthsAgo(3, 15),
		learningOutcomes: [
			"Compare legacy Express 4 patterns with Express 5",
			"Migrate async error handlers cleanly",
		],
		modules: [
			{
				title: "Archive Overview",
				description: "Historical notes and migration checklist.",
				lessons: [
					{
						title: "Express 4 to 5 Migration Notes",
						duration: 480,
						isPublished: true,
						content:
							"## Archived\n\nSuperseded by Full Stack Web Development.",
					},
				],
			},
		],
	},
	{
		key: "dockerK8s",
		slug: "docker-and-kubernetes-in-practice",
		title: "Docker & Kubernetes in Practice",
		description:
			"Containerize multi-service apps, configure Helm charts, probes, HPA autoscaling, and ingress TLS.",
		thumbnail:
			"https://images.unsplash.com/photo-1605745341112-85968b19335b?w=800&h=450&fit=crop",
		price: 11875,
		status: "PUBLISHED",
		instructorKey: "instFarhan",
		categoryKey: "cloud",
		updatedAt: daysAgo(3),
		learningOutcomes: [
			"Build minimal multi-stage Docker images",
			"Deploy stateless and stateful workloads on Kubernetes",
			"Configure readiness probes, secrets, and autoscaling",
		],
		modules: [
			{
				title: "Containers",
				description: "Reproducible builds and networking.",
				lessons: [
					{
						title: "Multi-stage Dockerfiles",
						duration: 600,
						isPublished: true,
						isPreview: true,
						videoUrl: YT_VIDEOS[5],
						content:
							"## Slim Images\n\nKeep production containers small, non-root, and fast to pull.",
					},
					{
						title: "Docker Compose for Local Dev",
						duration: 540,
						isPublished: true,
						content:
							"## Local Stacks\n\nWire Postgres, Redis, and worker services with healthchecks.",
					},
				],
			},
			{
				title: "Kubernetes Core",
				description: "Ship safely to clusters.",
				lessons: [
					{
						title: "Deployments, Services & Ingress",
						duration: 840,
						isPublished: true,
						content:
							"## Traffic Routing\n\nExpose pods safely with rolling updates and TLS termination.",
					},
					{
						title: "Observability & Resource Limits",
						duration: 660,
						isPublished: true,
						content:
							"## Right-sizing\n\nPrevent noisy-neighbor outages with accurate CPU/memory requests.",
					},
				],
			},
		],
	},
	{
		key: "cicdGithub",
		slug: "github-actions-cicd-essentials",
		title: "GitHub Actions CI/CD Essentials",
		description:
			"Free starter course covering automated linting, matrix tests, caching, and preview deployments.",
		thumbnail:
			"https://images.unsplash.com/photo-1618401471353-b98afee0b2eb?w=800&h=450&fit=crop",
		price: 0,
		status: "PUBLISHED",
		instructorKey: "instFarhan",
		categoryKey: "cloud",
		updatedAt: daysAgo(6),
		learningOutcomes: [
			"Write fast cached CI pipelines with GitHub Actions",
			"Protect main branches with required status checks",
			"Automate semantic releases and preview deploys",
		],
		modules: [
			{
				title: "Workflow Basics",
				description: "Triggers, jobs, and secrets.",
				lessons: [
					{
						title: "Your First CI Workflow",
						duration: 420,
						isPublished: true,
						isPreview: true,
						videoUrl: YT_VIDEOS[5],
						content:
							"## Automation\n\nRun typechecks and unit tests on every pull request.",
					},
					{
						title: "Caching & Matrix Strategies",
						duration: 510,
						isPublished: true,
						content:
							"## Speed\n\nCut pipeline duration in half with dependency caching and parallel jobs.",
					},
				],
			},
		],
	},
	{
		key: "terraformAws",
		slug: "terraform-aws-infrastructure",
		title: "Terraform & AWS Infrastructure",
		description:
			"Provision VPCs, RDS Postgres, ECS clusters, and IAM policies reproducibly as code.",
		thumbnail:
			"https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&h=450&fit=crop",
		price: 18625,
		status: "PUBLISHED",
		instructorKey: "instFarhan",
		categoryKey: "cloud",
		updatedAt: daysAgo(8),
		learningOutcomes: [
			"Organize reusable Terraform modules and remote state",
			"Harden AWS VPC subnets and least-privilege IAM roles",
			"Run drift detection and plan reviews in CI",
		],
		modules: [
			{
				title: "Infrastructure as Code",
				description: "State management and modules.",
				lessons: [
					{
						title: "Remote State & Locking",
						duration: 600,
						isPublished: true,
						isPreview: true,
						videoUrl: YT_VIDEOS[5],
						content:
							"## Safe Collaboration\n\nStore tfstate in S3 with encryption and DynamoDB locks.",
					},
					{
						title: "VPC & RDS Module Patterns",
						duration: 900,
						isPublished: true,
						content:
							"## Networking\n\nIsolate databases in private subnets with managed rotation.",
					},
				],
			},
		],
	},
	{
		key: "llmAgents",
		slug: "building-production-llm-agents",
		title: "Building Production LLM Agents",
		description:
			"Tool calling, structured outputs, guardrails, streaming UX, and cost tracking for real apps.",
		thumbnail:
			"https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=800&h=450&fit=crop",
		price: 24875,
		status: "PUBLISHED",
		instructorKey: "instSadia",
		categoryKey: "ai",
		updatedAt: daysAgo(2),
		learningOutcomes: [
			"Design reliable tool-calling loops with Zod schemas",
			"Evaluate agent accuracy and latency on golden datasets",
			"Enforce rate limits, budgets, and fallback models",
		],
		modules: [
			{
				title: "Agent Foundations",
				description: "Prompts, tools, and structured outputs.",
				lessons: [
					{
						title: "Structured Output & Tool Schemas",
						duration: 780,
						isPublished: true,
						isPreview: true,
						videoUrl: YT_VIDEOS[2],
						content:
							"## Reliability\n\nValidate every model output against strict JSON/Zod schemas.",
					},
					{
						title: "Streaming Responses & Fallbacks",
						duration: 690,
						isPublished: true,
						content:
							"## UX\n\nStream tokens safely and fall back seamlessly on provider errors.",
					},
				],
			},
			{
				title: "Evals & Safety",
				description: "Measure quality before shipping.",
				lessons: [
					{
						title: "Building Golden Eval Suites",
						duration: 840,
						isPublished: true,
						content:
							"## Evaluation\n\nAutomate regression checks for prompt and model upgrades.",
					},
				],
			},
		],
	},
	{
		key: "pythonData",
		slug: "python-for-data-engineering",
		title: "Python for Data Engineering",
		description:
			"Build tested ETL scripts, validate data contracts, and orchestrate batch ingestion pipelines.",
		thumbnail:
			"https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&h=450&fit=crop",
		price: 4875,
		status: "PUBLISHED",
		instructorKey: "instSadia",
		categoryKey: "data",
		updatedAt: daysAgo(7),
		learningOutcomes: [
			"Write idempotent ingestion scripts in Python",
			"Validate tabular schemas before loading warehouses",
			"Monitor freshness and retry failed pipeline runs",
		],
		modules: [
			{
				title: "Ingestion & Contracts",
				description: "Extract cleanly and fail loudly on bad data.",
				lessons: [
					{
						title: "Batch ETL Fundamentals",
						duration: 600,
						isPublished: true,
						isPreview: true,
						videoUrl: YT_VIDEOS[2],
						content:
							"## Pipelines\n\nPartition loads by date so reruns remain deterministic.",
					},
					{
						title: "Schema Validation with Pydantic",
						duration: 540,
						isPublished: true,
						content:
							"## Contracts\n\nQuarantine malformed rows before they pollute analytics tables.",
					},
				],
			},
		],
	},
	{
		key: "sqlAnalytics",
		slug: "sql-analytics-bootcamp",
		title: "SQL Analytics Bootcamp",
		description:
			"Learn CTEs, window functions, cohort retention queries, and KPI reporting from scratch.",
		thumbnail:
			"https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&h=450&fit=crop",
		price: 3000,
		status: "PUBLISHED",
		instructorKey: "instSadia",
		categoryKey: "data",
		updatedAt: daysAgo(9),
		learningOutcomes: [
			"Write readable analytical queries with CTEs",
			"Compute rolling metrics and retention with window functions",
			"Spot double-counting fan-out joins early",
		],
		modules: [
			{
				title: "Analytical SQL",
				description: "Go beyond GROUP BY.",
				lessons: [
					{
						title: "CTEs & Window Functions",
						duration: 660,
						isPublished: true,
						isPreview: true,
						videoUrl: YT_VIDEOS[4],
						content:
							"## Windows\n\nUse ROW_NUMBER, LAG, and rolling SUM frames without self-joins.",
					},
					{
						title: "Cohort Retention Queries",
						duration: 720,
						isPublished: true,
						content:
							"## Cohorts\n\nTrack monthly active retention and churn accurately.",
					},
				],
			},
		],
	},
	{
		key: "designSystems",
		slug: "design-systems-with-figma-and-tailwind",
		title: "Design Systems with Figma & Tailwind",
		description:
			"Build accessible token palettes, component APIs, dark mode polarity, and living documentation.",
		thumbnail:
			"https://images.unsplash.com/photo-1581291518857-4e27b48ff24e?w=800&h=450&fit=crop",
		price: 8625,
		status: "PUBLISHED",
		instructorKey: "instImran",
		categoryKey: "design",
		updatedAt: daysAgo(3),
		learningOutcomes: [
			"Define semantic color, spacing, and typography tokens",
			"Ship WCAG AA accessible interactive components",
			"Sync Figma variables directly with Tailwind CSS v4",
		],
		modules: [
			{
				title: "Tokens & Components",
				description: "Scale UI consistency across teams.",
				lessons: [
					{
						title: "Semantic Tokens & Theming",
						duration: 540,
						isPublished: true,
						isPreview: true,
						videoUrl: YT_VIDEOS[0],
						content:
							"## Tokens\n\nSeparate primitive palettes from surface, text, and border roles.",
					},
					{
						title: "Accessible Focus & Keyboard States",
						duration: 480,
						isPublished: true,
						content:
							"## A11y\n\nEnsure dialogs, menus, and forms work smoothly without a mouse.",
					},
				],
			},
		],
	},
	{
		key: "uxFoundations",
		slug: "ux-research-and-wireframing",
		title: "UX Research & Wireframing",
		description:
			"Free introduction to user interviews, journey mapping, information architecture, and usability tests.",
		thumbnail:
			"https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=800&h=450&fit=crop",
		price: 0,
		status: "PUBLISHED",
		instructorKey: "instImran",
		categoryKey: "design",
		updatedAt: daysAgo(11),
		learningOutcomes: [
			"Run unbiased discovery interviews",
			"Turn findings into clear user flows and wireframes",
			"Conduct quick five-user usability tests",
		],
		modules: [
			{
				title: "Discovery to Prototype",
				description: "Validate ideas before coding.",
				lessons: [
					{
						title: "User Flows & Task Analysis",
						duration: 420,
						isPublished: true,
						isPreview: true,
						videoUrl: YT_VIDEOS[0],
						content:
							"## Flows\n\nMap the happy path and error states before opening Figma.",
					},
					{
						title: "Moderated Usability Sessions",
						duration: 510,
						isPublished: true,
						content:
							"## Testing\n\nObserve real behavior instead of asking leading questions.",
					},
				],
			},
		],
	},
	{
		key: "graphqlMicro",
		slug: "graphql-federation-essentials",
		title: "GraphQL Federation Essentials",
		description:
			"Draft course on federated subgraphs, persisted queries, and N+1 dataloader caching.",
		thumbnail:
			"https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&h=450&fit=crop",
		price: 5625,
		status: "DRAFT",
		instructorKey: "instFarhan",
		categoryKey: "systems",
		updatedAt: daysAgo(16),
		learningOutcomes: [
			"Design clean entity boundaries across subgraphs",
			"Eliminate N+1 queries with DataLoader batching",
		],
		modules: [
			{
				title: "Subgraph Design",
				description: "Schema composition fundamentals.",
				lessons: [
					{
						title: "Apollo Router & Keys",
						duration: 600,
						isPublished: false,
						content:
							"## Draft\n\nOutline key directives and ownership rules.",
					},
				],
			},
		],
	},
	{
		key: "reactTesting",
		slug: "testing-react-apps-with-vitest",
		title: "Testing React Apps with Vitest",
		description:
			"Write fast, user-focused component and integration tests without brittle snapshot noise.",
		thumbnail:
			"https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&h=450&fit=crop",
		price: 2750,
		status: "PUBLISHED",
		instructorKey: "instImran",
		categoryKey: "web",
		updatedAt: daysAgo(6),
		learningOutcomes: [
			"Query elements by accessible role instead of CSS classes",
			"Mock API responses reliably with MSW patterns",
			"Keep CI test suites deterministic and fast",
		],
		modules: [
			{
				title: "Confidence-Driven Testing",
				description: "Test behavior, not implementation.",
				lessons: [
					{
						title: "Accessible Queries & User Events",
						duration: 540,
						isPublished: true,
						isPreview: true,
						videoUrl: YT_VIDEOS[3],
						content:
							"## Queries\n\nPrefer getByRole and realistic typing/clicking interactions.",
					},
					{
						title: "Async States & Error Boundaries",
						duration: 600,
						isPublished: true,
						content:
							"## Edge Cases\n\nAssert loading skeletons, retries, and empty states cleanly.",
					},
				],
			},
		],
	},
];

export interface SeedEnrollmentSpec {
	studentKey: string;
	courseKey: string;
	status: "PENDING" | "ACTIVE" | "COMPLETED" | "CANCELLED";
	enrolledAt: Date;
	completedCount: number | "ALL";
	inProgressIndex?: number;
	inProgressPct?: number;
}

export const seedEnrollments: SeedEnrollmentSpec[] = [
	// Showcase demo student (6 enrollments: 3 ACTIVE, 2 COMPLETED [1 w/ cert, 1 ready to claim], 1 CANCELLED)
	{
		studentKey: "student",
		courseKey: "fullStack",
		status: "ACTIVE",
		enrolledAt: monthsAgo(4, 8),
		completedCount: 2,
		inProgressIndex: 2,
		inProgressPct: 60,
	},
	{
		studentKey: "student",
		courseKey: "distributed",
		status: "COMPLETED",
		enrolledAt: monthsAgo(3, 12),
		completedCount: "ALL",
	},
	{
		studentKey: "student",
		courseKey: "nextjsPerf",
		status: "ACTIVE",
		enrolledAt: monthsAgo(1, 14),
		completedCount: 1,
		inProgressIndex: 1,
		inProgressPct: 45,
	},
	{
		studentKey: "student",
		courseKey: "postgresDeepDive",
		status: "ACTIVE",
		enrolledAt: monthsAgo(0, 6),
		completedCount: 1,
		inProgressIndex: 1,
		inProgressPct: 35,
	},
	{
		studentKey: "student",
		courseKey: "cicdGithub",
		status: "COMPLETED",
		enrolledAt: monthsAgo(2, 10),
		completedCount: "ALL", // Intentionally NO certificate -> tests "Ready to Claim"
	},
	{
		studentKey: "student",
		courseKey: "designSystems",
		status: "CANCELLED",
		enrolledAt: monthsAgo(2, 4),
		completedCount: 0,
	},
	// Peer students
	{
		studentKey: "maya",
		courseKey: "fullStack",
		status: "ACTIVE",
		enrolledAt: monthsAgo(5, 24),
		completedCount: 2,
		inProgressIndex: 2,
		inProgressPct: 75,
	},
	{
		studentKey: "maya",
		courseKey: "distributed",
		status: "ACTIVE",
		enrolledAt: monthsAgo(3, 18),
		completedCount: 2,
	},
	{
		studentKey: "maya",
		courseKey: "designSystems",
		status: "COMPLETED",
		enrolledAt: monthsAgo(2, 6),
		completedCount: "ALL",
	},
	{
		studentKey: "rafi",
		courseKey: "fullStack",
		status: "COMPLETED",
		enrolledAt: monthsAgo(4, 27),
		completedCount: "ALL",
	},
	{
		studentKey: "rafi",
		courseKey: "dockerK8s",
		status: "ACTIVE",
		enrolledAt: monthsAgo(2, 15),
		completedCount: 2,
		inProgressIndex: 2,
		inProgressPct: 50,
	},
	{
		studentKey: "rafi",
		courseKey: "postgresDeepDive",
		status: "ACTIVE",
		enrolledAt: monthsAgo(1, 5),
		completedCount: 1,
	},
	{
		studentKey: "tania",
		courseKey: "fullStack",
		status: "CANCELLED",
		enrolledAt: monthsAgo(3, 21),
		completedCount: 0,
	},
	{
		studentKey: "tania",
		courseKey: "pythonData",
		status: "COMPLETED",
		enrolledAt: monthsAgo(2, 12),
		completedCount: "ALL",
	},
	{
		studentKey: "tania",
		courseKey: "sqlAnalytics",
		status: "ACTIVE",
		enrolledAt: monthsAgo(1, 9),
		completedCount: 1,
	},
	{
		studentKey: "arif",
		courseKey: "dockerK8s",
		status: "ACTIVE",
		enrolledAt: monthsAgo(1, 20),
		completedCount: 1,
	},
	{
		studentKey: "arif",
		courseKey: "terraformAws",
		status: "PENDING",
		enrolledAt: daysAgo(2),
		completedCount: 0,
	},
	{
		studentKey: "nusrat",
		courseKey: "llmAgents",
		status: "ACTIVE",
		enrolledAt: monthsAgo(1, 18),
		completedCount: 1,
	},
	{
		studentKey: "nusrat",
		courseKey: "reactTesting",
		status: "COMPLETED",
		enrolledAt: monthsAgo(2, 1),
		completedCount: "ALL",
	},
	{
		studentKey: "tanvir",
		courseKey: "uxFoundations",
		status: "COMPLETED",
		enrolledAt: monthsAgo(1, 12),
		completedCount: "ALL",
	},
	{
		studentKey: "tanvir",
		courseKey: "designSystems",
		status: "ACTIVE",
		enrolledAt: monthsAgo(0, 8),
		completedCount: 1,
	},
	{
		studentKey: "samira",
		courseKey: "llmAgents",
		status: "ACTIVE",
		enrolledAt: monthsAgo(0, 10),
		completedCount: 1,
	},
	{
		studentKey: "samira",
		courseKey: "pythonData",
		status: "ACTIVE",
		enrolledAt: monthsAgo(0, 3),
		completedCount: 1,
	},
	{
		studentKey: "nusrat",
		courseKey: "nextjsPerf",
		status: "PENDING",
		enrolledAt: daysAgo(1),
		completedCount: 0,
	},
];

export interface SeedOrderSpec {
	key: string;
	studentKey: string;
	courseKeys: string[];
	status: "PENDING" | "PAID" | "FAILED" | "CANCELLED" | "REFUNDED";
	paymentStatus: "PENDING" | "SUCCESS" | "FAILED" | "REFUNDED";
	gateway: "SSLCOMMERZ" | "BKASH" | "STRIPE" | "NAGAD";
	transactionId: string;
	createdAt: Date;
}

// Paid totals (BDT, ~125 BDT/USD) grow month over month so Admin MoM deltas are positive (prev month ~21,750, current month ~59,750)
export const seedOrders: SeedOrderSpec[] = [
	{
		key: "01",
		studentKey: "student",
		courseKeys: ["distributed"],
		status: "PAID",
		paymentStatus: "SUCCESS",
		gateway: "SSLCOMMERZ",
		transactionId: "SEEDTXN0001",
		createdAt: monthsAgo(5, 14),
	},
	{
		key: "02",
		studentKey: "maya",
		courseKeys: ["distributed"],
		status: "PAID",
		paymentStatus: "SUCCESS",
		gateway: "BKASH",
		transactionId: "SEEDTXN0002",
		createdAt: monthsAgo(4, 18),
	},
	{
		key: "03",
		studentKey: "tania",
		courseKeys: ["pythonData", "sqlAnalytics"],
		status: "PAID",
		paymentStatus: "SUCCESS",
		gateway: "NAGAD",
		transactionId: "SEEDTXN0003",
		createdAt: monthsAgo(3, 10),
	},
	{
		key: "04",
		studentKey: "rafi",
		courseKeys: ["dockerK8s"],
		status: "PAID",
		paymentStatus: "SUCCESS",
		gateway: "STRIPE",
		transactionId: "SEEDTXN0004",
		createdAt: monthsAgo(3, 22),
	},
	{
		key: "05",
		studentKey: "student",
		courseKeys: ["designSystems"],
		status: "REFUNDED",
		paymentStatus: "REFUNDED",
		gateway: "SSLCOMMERZ",
		transactionId: "SEEDTXN0005",
		createdAt: monthsAgo(2, 4),
	},
	{
		key: "06",
		studentKey: "maya",
		courseKeys: ["designSystems"],
		status: "PAID",
		paymentStatus: "SUCCESS",
		gateway: "BKASH",
		transactionId: "SEEDTXN0006",
		createdAt: monthsAgo(2, 16),
	},
	{
		key: "07",
		studentKey: "nusrat",
		courseKeys: ["reactTesting"],
		status: "PAID",
		paymentStatus: "SUCCESS",
		gateway: "STRIPE",
		transactionId: "SEEDTXN0007",
		createdAt: monthsAgo(2, 24),
	},
	{
		key: "08",
		studentKey: "student",
		courseKeys: ["nextjsPerf"],
		status: "PAID",
		paymentStatus: "SUCCESS",
		gateway: "SSLCOMMERZ",
		transactionId: "SEEDTXN0008",
		createdAt: monthsAgo(1, 14),
	},
	{
		key: "09",
		studentKey: "arif",
		courseKeys: ["dockerK8s"],
		status: "PAID",
		paymentStatus: "SUCCESS",
		gateway: "BKASH",
		transactionId: "SEEDTXN0009",
		createdAt: monthsAgo(1, 20),
	},
	{
		key: "10",
		studentKey: "rafi",
		courseKeys: ["postgresDeepDive"],
		status: "PAID",
		paymentStatus: "SUCCESS",
		gateway: "NAGAD",
		transactionId: "SEEDTXN0010",
		createdAt: monthsAgo(0, 3),
	},
	{
		key: "11",
		studentKey: "student",
		courseKeys: ["postgresDeepDive"],
		status: "PAID",
		paymentStatus: "SUCCESS",
		gateway: "STRIPE",
		transactionId: "SEEDTXN0011",
		createdAt: monthsAgo(0, 6),
	},
	{
		key: "12",
		studentKey: "samira",
		courseKeys: ["llmAgents", "pythonData"],
		status: "PAID",
		paymentStatus: "SUCCESS",
		gateway: "SSLCOMMERZ",
		transactionId: "SEEDTXN0012",
		createdAt: monthsAgo(0, 10),
	},
	{
		key: "13",
		studentKey: "arif",
		courseKeys: ["terraformAws"],
		status: "PENDING",
		paymentStatus: "PENDING",
		gateway: "BKASH",
		transactionId: "SEEDTXN0013",
		createdAt: daysAgo(2),
	},
	{
		key: "14",
		studentKey: "nusrat",
		courseKeys: ["nextjsPerf"],
		status: "PENDING",
		paymentStatus: "PENDING",
		gateway: "NAGAD",
		transactionId: "SEEDTXN0014",
		createdAt: daysAgo(1),
	},
	{
		key: "15",
		studentKey: "tanvir",
		courseKeys: ["llmAgents"],
		status: "FAILED",
		paymentStatus: "FAILED",
		gateway: "STRIPE",
		transactionId: "SEEDTXN0015",
		createdAt: daysAgo(4),
	},
	{
		key: "16",
		studentKey: "kabir",
		courseKeys: ["dockerK8s"],
		status: "CANCELLED",
		paymentStatus: "FAILED",
		gateway: "SSLCOMMERZ",
		transactionId: "SEEDTXN0016",
		createdAt: daysAgo(9),
	},
];

export const seedRefunds = [
	{
		key: "refund-01",
		orderKey: "05",
		amount: 8625,
		reason: "Student switched to a different track within 7 days.",
		status: "SUCCESS" as const,
		refundedAt: monthsAgo(2, 7),
	},
	{
		key: "refund-02",
		orderKey: "03",
		amount: 1875,
		reason: "Goodwill partial refund for promotional bundle adjustment.",
		status: "SUCCESS" as const,
		refundedAt: monthsAgo(1, 19),
	},
	{
		key: "refund-03",
		orderKey: "09",
		amount: 5625,
		reason: "Requested partial credit after duplicate coupon issue.",
		status: "PENDING" as const,
		refundedAt: null,
	},
	{
		key: "refund-04",
		orderKey: "04",
		amount: 2500,
		reason: "Card issuer declined reversal attempt; awaiting retry.",
		status: "FAILED" as const,
		refundedAt: null,
	},
];

export const seedAttendanceSessions = [
	// Keep original 3 sessions on fullStack
	{
		courseKey: "fullStack",
		lessonIndex: 0,
		title: "Week 1 — Architecture Kickoff",
		daysAgo: 52,
		records: [
			{ studentKey: "student", status: "PRESENT" as const },
			{ studentKey: "maya", status: "PRESENT" as const },
			{ studentKey: "rafi", status: "PRESENT" as const },
		],
	},
	{
		courseKey: "fullStack",
		lessonIndex: 1,
		title: "Week 2 — Express & Zod Lab",
		daysAgo: 45,
		records: [
			{ studentKey: "student", status: "LATE" as const },
			{ studentKey: "maya", status: "PRESENT" as const },
			{ studentKey: "rafi", status: "ABSENT" as const },
		],
	},
	{
		courseKey: "fullStack",
		lessonIndex: 2,
		title: "Week 3 — TanStack Query Workshop",
		daysAgo: 38,
		records: [
			{ studentKey: "student", status: "ABSENT" as const },
			{ studentKey: "maya", status: "LATE" as const },
			{ studentKey: "rafi", status: "PRESENT" as const },
		],
	},
	{
		courseKey: "fullStack",
		lessonIndex: 3,
		title: "Week 4 — Prisma Schema Clinic",
		daysAgo: 30,
		records: [
			{ studentKey: "student", status: "PRESENT" as const },
			{ studentKey: "maya", status: "PRESENT" as const },
			{ studentKey: "rafi", status: "PRESENT" as const },
		],
	},
	{
		courseKey: "distributed",
		lessonIndex: 0,
		title: "Idempotency Live Walkthrough",
		daysAgo: 35,
		records: [
			{ studentKey: "student", status: "PRESENT" as const },
			{ studentKey: "maya", status: "PRESENT" as const },
		],
	},
	{
		courseKey: "distributed",
		lessonIndex: 1,
		title: "Redis Invalidation Q&A",
		daysAgo: 28,
		records: [
			{ studentKey: "student", status: "PRESENT" as const },
			{ studentKey: "maya", status: "LATE" as const },
		],
	},
	{
		courseKey: "distributed",
		lessonIndex: 2,
		title: "SIGTERM & Tracing Office Hours",
		daysAgo: 21,
		records: [
			{ studentKey: "student", status: "LATE" as const },
			{ studentKey: "maya", status: "PRESENT" as const },
		],
	},
	{
		courseKey: "nextjsPerf",
		lessonIndex: 0,
		title: "Suspense Streaming Lab",
		daysAgo: 18,
		records: [
			{ studentKey: "student", status: "PRESENT" as const },
			{ studentKey: "nusrat", status: "PRESENT" as const },
		],
	},
	{
		courseKey: "nextjsPerf",
		lessonIndex: 1,
		title: "Bundle Audit Session",
		daysAgo: 10,
		records: [
			{ studentKey: "student", status: "PRESENT" as const },
			{ studentKey: "nusrat", status: "ABSENT" as const },
		],
	},
	{
		courseKey: "postgresDeepDive",
		lessonIndex: 0,
		title: "EXPLAIN ANALYZE Workshop",
		daysAgo: 6,
		records: [
			{ studentKey: "student", status: "PRESENT" as const },
			{ studentKey: "rafi", status: "PRESENT" as const },
		],
	},
	{
		courseKey: "dockerK8s",
		lessonIndex: 0,
		title: "Dockerfile Review Session",
		daysAgo: 14,
		records: [
			{ studentKey: "rafi", status: "PRESENT" as const },
			{ studentKey: "arif", status: "LATE" as const },
		],
	},
	{
		courseKey: "dockerK8s",
		lessonIndex: 2,
		title: "Kubernetes Ingress Lab",
		daysAgo: 5,
		records: [
			{ studentKey: "rafi", status: "PRESENT" as const },
			{ studentKey: "arif", status: "PRESENT" as const },
		],
	},
];

export interface SeedQuestionSpec {
	key: string;
	questionText: string;
	questionType: "MCQ" | "TRUE_FALSE" | "SHORT_ANSWER" | "LONG_ANSWER";
	marks: number;
	options?: Array<{ text: string; isCorrect: boolean }>;
}

export interface SeedQuizSpec {
	key: string;
	courseKey: string;
	lessonIndex: number;
	title: string;
	description: string;
	passingMarks: number;
	timeLimit: number;
	questions: SeedQuestionSpec[];
}

export const seedQuizzes: SeedQuizSpec[] = [
	{
		key: "qz-fs-1",
		courseKey: "fullStack",
		lessonIndex: 0,
		title: "Architecture & Stack Check",
		description: "Quick check on request flow, validation, and caching.",
		passingMarks: 6,
		timeLimit: 10,
		questions: [
			{
				key: "q1",
				questionText: "Which library handles request validation in our Express API?",
				questionType: "MCQ",
				marks: 5,
				options: [
					{ text: "Zod", isCorrect: true },
					{ text: "Lodash", isCorrect: false },
					{ text: "Helmet", isCorrect: false },
					{ text: "Morgan", isCorrect: false },
				],
			},
			{
				key: "q2",
				questionText: "TanStack Query manages client-side server state caching.",
				questionType: "TRUE_FALSE",
				marks: 5,
				options: [
					{ text: "True", isCorrect: true },
					{ text: "False", isCorrect: false },
				],
			},
		],
	},
	{
		key: "qz-fs-2",
		courseKey: "fullStack",
		lessonIndex: 1,
		title: "Express & Zod Quiz",
		description: "Covers middleware ordering and written API design.",
		passingMarks: 10,
		timeLimit: 15,
		questions: [
			{
				key: "q1",
				questionText: "Which HTTP status code best fits a validation failure?",
				questionType: "MCQ",
				marks: 5,
				options: [
					{ text: "400 Bad Request", isCorrect: true },
					{ text: "200 OK", isCorrect: false },
					{ text: "302 Found", isCorrect: false },
					{ text: "503 Service Unavailable", isCorrect: false },
				],
			},
			{
				key: "q2",
				questionText: "Explain why validation should run before controller business logic.",
				questionType: "SHORT_ANSWER",
				marks: 10,
			},
		],
	},
	{
		key: "qz-fs-3",
		courseKey: "fullStack",
		lessonIndex: 2,
		title: "TanStack Query Deep Check",
		description: "Query keys, staleTime, and invalidation.",
		passingMarks: 10,
		timeLimit: 15,
		questions: [
			{
				key: "q1",
				questionText: "Query keys should include every filter parameter used in the fetch.",
				questionType: "TRUE_FALSE",
				marks: 5,
				options: [
					{ text: "True", isCorrect: true },
					{ text: "False", isCorrect: false },
				],
			},
			{
				key: "q2",
				questionText: "Describe how you invalidate list caches after creating a new course.",
				questionType: "SHORT_ANSWER",
				marks: 10,
			},
		],
	},
	{
		key: "qz-dist-1",
		courseKey: "distributed",
		lessonIndex: 0,
		title: "Idempotency & Retries",
		description: "Test duplicate request protection and backoff.",
		passingMarks: 10,
		timeLimit: 20,
		questions: [
			{
				key: "q1",
				questionText: "What database constraint guarantees an idempotency key is processed once?",
				questionType: "MCQ",
				marks: 5,
				options: [
					{ text: "UNIQUE constraint", isCorrect: true },
					{ text: "NOT NULL constraint", isCorrect: false },
					{ text: "CHECK constraint", isCorrect: false },
					{ text: "DEFAULT value", isCorrect: false },
				],
			},
			{
				key: "q2",
				questionText: "Exponential backoff should usually be paired with random jitter.",
				questionType: "TRUE_FALSE",
				marks: 5,
				options: [
					{ text: "True", isCorrect: true },
					{ text: "False", isCorrect: false },
				],
			},
			{
				key: "q3",
				questionText: "Walk through how a payment webhook handler prevents double enrollment.",
				questionType: "LONG_ANSWER",
				marks: 10,
			},
		],
	},
	{
		key: "qz-dist-2",
		courseKey: "distributed",
		lessonIndex: 1,
		title: "Redis Caching Quiz",
		description: "Versioned keys, TTLs, and stampede control.",
		passingMarks: 6,
		timeLimit: 12,
		questions: [
			{
				key: "q1",
				questionText: "Why should production code avoid running Redis KEYS * ?",
				questionType: "MCQ",
				marks: 5,
				options: [
					{ text: "It blocks the single-threaded Redis event loop", isCorrect: true },
					{ text: "It deletes expired keys immediately", isCorrect: false },
					{ text: "It only works in Cluster mode", isCorrect: false },
					{ text: "It converts values to integers", isCorrect: false },
				],
			},
			{
				key: "q2",
				questionText: "Versioned cache keys allow O(1) namespace invalidation.",
				questionType: "TRUE_FALSE",
				marks: 5,
				options: [
					{ text: "True", isCorrect: true },
					{ text: "False", isCorrect: false },
				],
			},
		],
	},
	{
		key: "qz-next-1",
		courseKey: "nextjsPerf",
		lessonIndex: 0,
		title: "Streaming & Suspense Check",
		description: "Evaluating RSC boundaries and loading UX.",
		passingMarks: 6,
		timeLimit: 10,
		questions: [
			{
				key: "q1",
				questionText: "Which directive marks a module as a Client Component?",
				questionType: "MCQ",
				marks: 5,
				options: [
					{ text: "\"use client\"", isCorrect: true },
					{ text: "\"use browser\"", isCorrect: false },
					{ text: "\"use interactive\"", isCorrect: false },
					{ text: "\"use dom\"", isCorrect: false },
				],
			},
			{
				key: "q2",
				questionText: "Suspense lets slow server segments stream after the initial shell.",
				questionType: "TRUE_FALSE",
				marks: 5,
				options: [
					{ text: "True", isCorrect: true },
					{ text: "False", isCorrect: false },
				],
			},
		],
	},
	{
		key: "qz-pg-1",
		courseKey: "postgresDeepDive",
		lessonIndex: 0,
		title: "EXPLAIN ANALYZE Assessment",
		description: "Interpret query plans and index choices.",
		passingMarks: 10,
		timeLimit: 20,
		questions: [
			{
				key: "q1",
				questionText: "Which option adds page hit/read counts to EXPLAIN ANALYZE?",
				questionType: "MCQ",
				marks: 5,
				options: [
					{ text: "BUFFERS", isCorrect: true },
					{ text: "PAGES", isCorrect: false },
					{ text: "DISK", isCorrect: false },
					{ text: "TRACE", isCorrect: false },
				],
			},
			{
				key: "q2",
				questionText: "Explain when a partial index outperforms a full B-tree index.",
				questionType: "SHORT_ANSWER",
				marks: 10,
			},
		],
	},
	{
		key: "qz-k8s-1",
		courseKey: "dockerK8s",
		lessonIndex: 0,
		title: "Docker Multi-Stage Check",
		description: "Image sizing and security hygiene.",
		passingMarks: 6,
		timeLimit: 10,
		questions: [
			{
				key: "q1",
				questionText: "What is the main benefit of multi-stage Docker builds?",
				questionType: "MCQ",
				marks: 5,
				options: [
					{ text: "Smaller final images without build tools", isCorrect: true },
					{ text: "Faster CPU clock speed", isCorrect: false },
					{ text: "Automatic Kubernetes scaling", isCorrect: false },
					{ text: "Free TLS certificates", isCorrect: false },
				],
			},
			{
				key: "q2",
				questionText: "Containers should run as root in production by default.",
				questionType: "TRUE_FALSE",
				marks: 5,
				options: [
					{ text: "False", isCorrect: true },
					{ text: "True", isCorrect: false },
				],
			},
		],
	},
	{
		key: "qz-ci-1",
		courseKey: "cicdGithub",
		lessonIndex: 0,
		title: "GitHub Actions Fundamentals",
		description: "Triggers, caches, and branch protection.",
		passingMarks: 6,
		timeLimit: 10,
		questions: [
			{
				key: "q1",
				questionText: "Which folder stores GitHub Actions workflow YAML files?",
				questionType: "MCQ",
				marks: 5,
				options: [
					{ text: ".github/workflows", isCorrect: true },
					{ text: ".actions/ci", isCorrect: false },
					{ text: "ci/github", isCorrect: false },
					{ text: "scripts/workflows", isCorrect: false },
				],
			},
			{
				key: "q2",
				questionText: "Matrix strategies run the same job across multiple runtime versions.",
				questionType: "TRUE_FALSE",
				marks: 5,
				options: [
					{ text: "True", isCorrect: true },
					{ text: "False", isCorrect: false },
				],
			},
		],
	},
	{
		key: "qz-llm-1",
		courseKey: "llmAgents",
		lessonIndex: 0,
		title: "Tool Calling & Structured Output",
		description: "Schema safety and fallback routing.",
		passingMarks: 6,
		timeLimit: 12,
		questions: [
			{
				key: "q1",
				questionText: "Why validate structured LLM output before persisting it?",
				questionType: "MCQ",
				marks: 5,
				options: [
					{ text: "Models can omit or mistype fields unpredictably", isCorrect: true },
					{ text: "JSON cannot be parsed in Node.js", isCorrect: false },
					{ text: "It reduces token pricing to zero", isCorrect: false },
					{ text: "Postgres rejects all strings", isCorrect: false },
				],
			},
			{
				key: "q2",
				questionText: "Golden eval sets help catch regressions when upgrading models.",
				questionType: "TRUE_FALSE",
				marks: 5,
				options: [
					{ text: "True", isCorrect: true },
					{ text: "False", isCorrect: false },
				],
			},
		],
	},
	{
		key: "qz-sql-1",
		courseKey: "sqlAnalytics",
		lessonIndex: 0,
		title: "Window Functions Quiz",
		description: "ROW_NUMBER, LAG, and cohort metrics.",
		passingMarks: 6,
		timeLimit: 12,
		questions: [
			{
				key: "q1",
				questionText: "Which window function reads a value from the previous row?",
				questionType: "MCQ",
				marks: 5,
				options: [
					{ text: "LAG()", isCorrect: true },
					{ text: "COUNT()", isCorrect: false },
					{ text: "COALESCE()", isCorrect: false },
					{ text: "UNION()", isCorrect: false },
				],
			},
			{
				key: "q2",
				questionText: "Window functions collapse rows like GROUP BY.",
				questionType: "TRUE_FALSE",
				marks: 5,
				options: [
					{ text: "False", isCorrect: true },
					{ text: "True", isCorrect: false },
				],
			},
		],
	},
	{
		key: "qz-ds-1",
		courseKey: "designSystems",
		lessonIndex: 0,
		title: "Semantic Tokens Quiz",
		description: "Token hierarchy and contrast roles.",
		passingMarks: 6,
		timeLimit: 10,
		questions: [
			{
				key: "q1",
				questionText: "Which token layer should components reference directly?",
				questionType: "MCQ",
				marks: 5,
				options: [
					{ text: "Semantic role tokens (e.g., --color-surface)", isCorrect: true },
					{ text: "Hardcoded hex codes", isCorrect: false },
					{ text: "Primitive hue numbers only", isCorrect: false },
					{ text: "Inline styles per component", isCorrect: false },
				],
			},
			{
				key: "q2",
				questionText: "Semantic tokens simplify supporting both light and dark modes.",
				questionType: "TRUE_FALSE",
				marks: 5,
				options: [
					{ text: "True", isCorrect: true },
					{ text: "False", isCorrect: false },
				],
			},
		],
	},
];

export interface SeedAttemptSpec {
	key: string;
	quizKey: string;
	studentKey: string;
	daysAgo: number;
	isGraded: boolean;
	publishGrade?: boolean;
	feedback?: string;
	/** Per-question outcome matching quiz.questions order */
	answers: Array<
		| { correct: boolean }
		| { text: string; marksAwarded: number | null }
	>;
}

// 16 attempts: 11 graded (incl. 5 for showcase student -> quizScoreTrend), 5 pending manual grading on instructor's courses
export const seedQuizAttempts: SeedAttemptSpec[] = [
	// Showcase student's 5 graded & published attempts showing upward curve
	{
		key: "att-01",
		quizKey: "qz-fs-1",
		studentKey: "student",
		daysAgo: 42,
		isGraded: true,
		publishGrade: true,
		feedback: "Good start — review Zod boundary placement.",
		answers: [{ correct: true }, { correct: false }],
	},
	{
		key: "att-02",
		quizKey: "qz-dist-2",
		studentKey: "student",
		daysAgo: 32,
		isGraded: true,
		publishGrade: true,
		feedback: "Solid grasp of Redis key versioning.",
		answers: [{ correct: true }, { correct: false }],
	},
	{
		key: "att-03",
		quizKey: "qz-ci-1",
		studentKey: "student",
		daysAgo: 22,
		isGraded: true,
		publishGrade: true,
		feedback: "Strong understanding of workflow structure.",
		answers: [{ correct: true }, { correct: true }],
	},
	{
		key: "att-04",
		quizKey: "qz-dist-1",
		studentKey: "student",
		daysAgo: 14,
		isGraded: true,
		publishGrade: true,
		feedback: "Clear explanation of idempotency transactions.",
		answers: [
			{ correct: true },
			{ correct: true },
			{
				text: "We store the payment transactionId with a UNIQUE constraint and run enrollment creation inside a single Prisma transaction so duplicate webhooks return 200 without duplicating access.",
				marksAwarded: 8,
			},
		],
	},
	{
		key: "att-05",
		quizKey: "qz-next-1",
		studentKey: "student",
		daysAgo: 6,
		isGraded: true,
		publishGrade: true,
		feedback: "Perfect score on Suspense streaming.",
		answers: [{ correct: true }, { correct: true }],
	},
	// Pending manual-grading attempts on Demo Instructor's courses (isGraded: false)
	{
		key: "att-06",
		quizKey: "qz-fs-2",
		studentKey: "student",
		daysAgo: 3,
		isGraded: false,
		answers: [
			{ correct: true },
			{
				text: "Validating before controller logic rejects bad inputs early with 400 errors and lets services assume clean typed payloads.",
				marksAwarded: null,
			},
		],
	},
	{
		key: "att-07",
		quizKey: "qz-fs-3",
		studentKey: "maya",
		daysAgo: 2,
		isGraded: false,
		answers: [
			{ correct: true },
			{
				text: "Call queryClient.invalidateQueries with the courses list key prefix inside the mutation onSuccess callback.",
				marksAwarded: null,
			},
		],
	},
	{
		key: "att-08",
		quizKey: "qz-dist-1",
		studentKey: "maya",
		daysAgo: 2,
		isGraded: false,
		answers: [
			{ correct: true },
			{ correct: true },
			{
				text: "Verify the webhook signature, check if the payment is already marked SUCCESS, and upsert the enrollment idempotently.",
				marksAwarded: null,
			},
		],
	},
	{
		key: "att-09",
		quizKey: "qz-pg-1",
		studentKey: "student",
		daysAgo: 1,
		isGraded: false,
		answers: [
			{ correct: true },
			{
				text: "A partial index only indexes matching rows (e.g. WHERE status = 'PENDING'), making it much smaller and faster to update.",
				marksAwarded: null,
			},
		],
	},
	{
		key: "att-10",
		quizKey: "qz-pg-1",
		studentKey: "rafi",
		daysAgo: 1,
		isGraded: false,
		answers: [
			{ correct: true },
			{
				text: "When queries consistently filter on a small subset of rows like active sessions or pending orders, partial indexes avoid bloat.",
				marksAwarded: null,
			},
		],
	},
	// Additional graded peer attempts
	{
		key: "att-11",
		quizKey: "qz-fs-1",
		studentKey: "maya",
		daysAgo: 35,
		isGraded: true,
		publishGrade: true,
		feedback: "Great work on architecture fundamentals.",
		answers: [{ correct: true }, { correct: true }],
	},
	{
		key: "att-12",
		quizKey: "qz-fs-2",
		studentKey: "rafi",
		daysAgo: 25,
		isGraded: true,
		publishGrade: true,
		feedback: "Concise and accurate middleware reasoning.",
		answers: [
			{ correct: true },
			{
				text: "Early Zod validation protects DB queries from malformed data and ensures consistent error payloads.",
				marksAwarded: 9,
			},
		],
	},
	{
		key: "att-13",
		quizKey: "qz-k8s-1",
		studentKey: "rafi",
		daysAgo: 16,
		isGraded: true,
		publishGrade: true,
		feedback: "Correct security posture on non-root users.",
		answers: [{ correct: true }, { correct: true }],
	},
	{
		key: "att-14",
		quizKey: "qz-llm-1",
		studentKey: "nusrat",
		daysAgo: 11,
		isGraded: true,
		publishGrade: false, // Unpublished draft grade for instructor publish test
		feedback: "Solid answer — pending final review release.",
		answers: [{ correct: true }, { correct: true }],
	},
	{
		key: "att-15",
		quizKey: "qz-sql-1",
		studentKey: "tania",
		daysAgo: 19,
		isGraded: true,
		publishGrade: true,
		feedback: "Accurate distinction between LAG and GROUP BY.",
		answers: [{ correct: true }, { correct: true }],
	},
	{
		key: "att-16",
		quizKey: "qz-ds-1",
		studentKey: "maya",
		daysAgo: 12,
		isGraded: true,
		publishGrade: true,
		feedback: "Well done on semantic design tokens.",
		answers: [{ correct: true }, { correct: true }],
	},
];

export interface SeedAssignmentSpec {
	key: string;
	courseKey: string;
	lessonIndex: number;
	title: string;
	description: string;
	totalMarks: number;
	deadline: Date;
}

// 12 assignments: 5 future deadlines on showcase student's ACTIVE courses, 7 past
export const seedAssignments: SeedAssignmentSpec[] = [
	{
		key: "asg-01",
		courseKey: "fullStack",
		lessonIndex: 1,
		title: "Build a Zod-Validated REST Endpoint",
		description: "Create a CRUD route with schema validation and consistent error responses.",
		totalMarks: 20,
		deadline: daysAgo(15),
	},
	{
		key: "asg-02",
		courseKey: "fullStack",
		lessonIndex: 2,
		title: "Implement Optimistic Cache Updates",
		description: "Wire a TanStack Query mutation with rollback handling on error.",
		totalMarks: 25,
		deadline: daysFromNow(4),
	},
	{
		key: "asg-03",
		courseKey: "fullStack",
		lessonIndex: 3,
		title: "Design a Normalized Course Schema",
		description: "Submit an ER diagram and Prisma migration notes.",
		totalMarks: 20,
		deadline: daysFromNow(10),
	},
	{
		key: "asg-04",
		courseKey: "distributed",
		lessonIndex: 0,
		title: "Idempotent Order Endpoint Lab",
		description: "Prove duplicate POST requests return the same order ID safely.",
		totalMarks: 30,
		deadline: daysAgo(20),
	},
	{
		key: "asg-05",
		courseKey: "distributed",
		lessonIndex: 2,
		title: "Graceful SIGTERM Drain Exercise",
		description: "Document request draining and connection pool teardown.",
		totalMarks: 25,
		deadline: daysAgo(12),
	},
	{
		key: "asg-06",
		courseKey: "nextjsPerf",
		lessonIndex: 0,
		title: "Suspense Boundary Refactor",
		description: "Eliminate a sequential server fetch waterfall and attach screenshots.",
		totalMarks: 25,
		deadline: daysFromNow(7),
	},
	{
		key: "asg-07",
		courseKey: "nextjsPerf",
		lessonIndex: 2,
		title: "Core Web Vitals Audit Report",
		description: "Measure before/after LCP and CLS on a catalog route.",
		totalMarks: 20,
		deadline: daysFromNow(16),
	},
	{
		key: "asg-08",
		courseKey: "postgresDeepDive",
		lessonIndex: 1,
		title: "Partial Index Benchmark",
		description: "Compare sequential scan vs partial B-tree latency using EXPLAIN BUFFERS.",
		totalMarks: 30,
		deadline: daysFromNow(21),
	},
	{
		key: "asg-09",
		courseKey: "dockerK8s",
		lessonIndex: 0,
		title: "Slim Down a Node.js Dockerfile",
		description: "Reduce image size below 200MB with a multi-stage build.",
		totalMarks: 20,
		deadline: daysAgo(10),
	},
	{
		key: "asg-10",
		courseKey: "llmAgents",
		lessonIndex: 1,
		title: "Streaming Chat Fallback Harness",
		description: "Simulate a primary model timeout and verify fallback streaming.",
		totalMarks: 30,
		deadline: daysAgo(6),
	},
	{
		key: "asg-11",
		courseKey: "pythonData",
		lessonIndex: 1,
		title: "Pydantic Contract Validator",
		description: "Filter malformed CSV rows into a dead-letter file with tests.",
		totalMarks: 20,
		deadline: daysAgo(18),
	},
	{
		key: "asg-12",
		courseKey: "designSystems",
		lessonIndex: 1,
		title: "Keyboard Accessibility Audit",
		description: "Verify focus traps, escape handling, and contrast ratios on modals.",
		totalMarks: 20,
		deadline: daysAgo(8),
	},
];

export interface SeedSubmissionSpec {
	key: string;
	assignmentKey: string;
	studentKey: string;
	submissionText: string;
	status: "SUBMITTED" | "LATE" | "GRADED";
	daysAgo: number;
	grade?: { marks: number; feedback: string; isPublished: boolean };
}

// 15 submissions: 6 pending (no Grade row, mostly on instructor's courses), 9 graded
export const seedSubmissions: SeedSubmissionSpec[] = [
	{
		key: "sub-01",
		assignmentKey: "asg-01",
		studentKey: "student",
		submissionText: "Implemented Zod validation middleware and unified AppError handler across /api/v1/notes.",
		status: "GRADED",
		daysAgo: 16,
		grade: {
			marks: 18,
			feedback: "Clean controller boundaries and helpful Zod error formatting.",
			isPublished: true,
		},
	},
	{
		key: "sub-02",
		assignmentKey: "asg-04",
		studentKey: "student",
		submissionText: "Added idempotencyKey unique index and verified concurrent POSTs return identical order UUIDs.",
		status: "GRADED",
		daysAgo: 21,
		grade: {
			marks: 27,
			feedback: "Thorough concurrency test included. Well done.",
			isPublished: true,
		},
	},
	{
		key: "sub-03",
		assignmentKey: "asg-05",
		studentKey: "student",
		submissionText: "Hooked SIGTERM to server.close(), awaited Prisma disconnect, and added a 10s failsafe exit.",
		status: "GRADED",
		daysAgo: 13,
		grade: {
			marks: 23,
			feedback: "Handles in-flight requests cleanly.",
			isPublished: true,
		},
	},
	{
		key: "sub-04",
		assignmentKey: "asg-02",
		studentKey: "student",
		submissionText: "Implemented optimistic toggle with onMutate snapshot and rollback in onError.",
		status: "SUBMITTED",
		daysAgo: 1,
	},
	{
		key: "sub-05",
		assignmentKey: "asg-02",
		studentKey: "maya",
		submissionText: "Added TanStack Query optimistic status update and verified cache consistency after reload.",
		status: "SUBMITTED",
		daysAgo: 2,
	},
	{
		key: "sub-06",
		assignmentKey: "asg-01",
		studentKey: "maya",
		submissionText: "Submitted REST endpoints a few hours past deadline with full validation coverage.",
		status: "LATE",
		daysAgo: 14,
	},
	{
		key: "sub-07",
		assignmentKey: "asg-04",
		studentKey: "maya",
		submissionText: "Wrapped order creation and payment record insertion inside a transaction.",
		status: "SUBMITTED",
		daysAgo: 4,
	},
	{
		key: "sub-08",
		assignmentKey: "asg-06",
		studentKey: "student",
		submissionText: "Split slow analytics queries into parallel Suspense boundaries; LCP dropped from 3.1s to 1.6s.",
		status: "SUBMITTED",
		daysAgo: 1,
	},
	{
		key: "sub-09",
		assignmentKey: "asg-08",
		studentKey: "rafi",
		submissionText: "Created partial index on PENDING orders; query dropped from 48ms seq scan to 1.2ms index scan.",
		status: "LATE",
		daysAgo: 2,
	},
	{
		key: "sub-10",
		assignmentKey: "asg-01",
		studentKey: "rafi",
		submissionText: "Built CRUD API with Prisma and strict Zod params validation.",
		status: "GRADED",
		daysAgo: 17,
		grade: {
			marks: 19,
			feedback: "Excellent edge-case handling on invalid UUIDs.",
			isPublished: true,
		},
	},
	{
		key: "sub-11",
		assignmentKey: "asg-09",
		studentKey: "rafi",
		submissionText: "Multi-stage Alpine image reduced final footprint from 980MB to 145MB.",
		status: "GRADED",
		daysAgo: 11,
		grade: {
			marks: 19,
			feedback: "Huge reduction and properly configured non-root user.",
			isPublished: true,
		},
	},
	{
		key: "sub-12",
		assignmentKey: "asg-10",
		studentKey: "nusrat",
		submissionText: "Tested primary timeout fallback to secondary model with streaming token assertions.",
		status: "GRADED",
		daysAgo: 5,
		grade: {
			marks: 26,
			feedback: "Good fallback guard before first token is emitted.",
			isPublished: false, // Unpublished draft grade
		},
	},
	{
		key: "sub-13",
		assignmentKey: "asg-11",
		studentKey: "tania",
		submissionText: "Added Pydantic validator with dead-letter CSV export and 12 pytest cases.",
		status: "GRADED",
		daysAgo: 19,
		grade: {
			marks: 18,
			feedback: "Clear error logging per rejected row.",
			isPublished: true,
		},
	},
	{
		key: "sub-14",
		assignmentKey: "asg-12",
		studentKey: "maya",
		submissionText: "Audited dialog focus return, Escape handling, and WCAG AA contrast tokens.",
		status: "GRADED",
		daysAgo: 9,
		grade: {
			marks: 17,
			feedback: "Good catch on mobile sheet focus outline.",
			isPublished: true,
		},
	},
	{
		key: "sub-15",
		assignmentKey: "asg-05",
		studentKey: "maya",
		submissionText: "Documented graceful shutdown flow with pool teardown verification logs.",
		status: "GRADED",
		daysAgo: 10,
		grade: {
			marks: 21,
			feedback: "Solid writeup; consider adding readiness probe failure before draining.",
			isPublished: true,
		},
	},
];

// 6 certificates — NOTE: showcase student has 1 issued (distributed) and 1 COMPLETED WITHOUT cert (cicdGithub -> Ready to Claim)
export const seedCertificates = [
	{
		key: "cert-01",
		studentKey: "student",
		courseKey: "distributed",
		issuedDaysAgo: 12,
	},
	{
		key: "cert-02",
		studentKey: "rafi",
		courseKey: "fullStack",
		issuedDaysAgo: 28,
	},
	{
		key: "cert-03",
		studentKey: "maya",
		courseKey: "designSystems",
		issuedDaysAgo: 18,
	},
	{
		key: "cert-04",
		studentKey: "tania",
		courseKey: "pythonData",
		issuedDaysAgo: 15,
	},
	{
		key: "cert-05",
		studentKey: "nusrat",
		courseKey: "reactTesting",
		issuedDaysAgo: 22,
	},
	{
		key: "cert-06",
		studentKey: "tanvir",
		courseKey: "uxFoundations",
		issuedDaysAgo: 9,
	},
];

export const seedNotifications = [
	// Admin (4)
	{ key: "n-01", userKey: "admin", type: "PAYMENT" as const, title: "Pending Refund Request", message: "Arif Mahmud requested a partial refund of ৳5,625 on order #09.", isRead: false, daysAgo: 1 },
	{ key: "n-02", userKey: "admin", type: "AI" as const, title: "AI Evaluations Awaiting Review", message: "4 new AI-suggested evaluations are queued for instructor approval.", isRead: false, daysAgo: 2 },
	{ key: "n-03", userKey: "admin", type: "SYSTEM" as const, title: "New User Sign-ups", message: "3 new accounts registered this week; 1 is awaiting email verification.", isRead: true, daysAgo: 4 },
	{ key: "n-04", userKey: "admin", type: "COURSE" as const, title: "Course Updated", message: "Next.js Performance Mastery was updated with a new Suspense lab.", isRead: true, daysAgo: 6 },
	// Instructor (6)
	{ key: "n-05", userKey: "instructor", type: "ASSIGNMENT" as const, title: "New Assignment Submission", message: "Demo Student submitted Suspense Boundary Refactor.", isRead: false, daysAgo: 1 },
	{ key: "n-06", userKey: "instructor", type: "ASSIGNMENT" as const, title: "Late Submission Received", message: "Rafi Hasan submitted Partial Index Benchmark.", isRead: false, daysAgo: 2 },
	{ key: "n-07", userKey: "instructor", type: "AI" as const, title: "AI Grading Suggestions Ready", message: "4 draft evaluations are ready to approve or override in Grading Studio.", isRead: false, daysAgo: 2 },
	{ key: "n-08", userKey: "instructor", type: "COURSE" as const, title: "New Enrollment", message: "Demo Student enrolled in PostgreSQL Internals & Indexing.", isRead: true, daysAgo: 5 },
	{ key: "n-09", userKey: "instructor", type: "PAYMENT" as const, title: "Course Sale Confirmed", message: "Order #11 paid via Stripe for PostgreSQL Internals & Indexing.", isRead: true, daysAgo: 6 },
	{ key: "n-10", userKey: "instructor", type: "SYSTEM" as const, title: "Attendance Reminder", message: "Week 4 Prisma Schema Clinic attendance records saved.", isRead: true, daysAgo: 14 },
	// Student (8)
	{ key: "n-11", userKey: "student", type: "GRADE" as const, title: "Quiz Grade Published", message: "You scored 10/10 on Streaming & Suspense Check.", isRead: false, daysAgo: 1 },
	{ key: "n-12", userKey: "student", type: "ASSIGNMENT" as const, title: "Upcoming Deadline", message: "Implement Optimistic Cache Updates is due in 4 days.", isRead: false, daysAgo: 1 },
	{ key: "n-13", userKey: "student", type: "AI" as const, title: "New Study Recommendations", message: "3 personalized lesson recommendations were generated from recent quizzes.", isRead: false, daysAgo: 2 },
	{ key: "n-14", userKey: "student", type: "COURSE" as const, title: "Certificate Ready to Claim", message: "You completed GitHub Actions CI/CD Essentials — claim your certificate!", isRead: false, daysAgo: 3 },
	{ key: "n-15", userKey: "student", type: "GRADE" as const, title: "Assignment Graded", message: "Idempotent Order Endpoint Lab received 27/30.", isRead: true, daysAgo: 11 },
	{ key: "n-16", userKey: "student", type: "PAYMENT" as const, title: "Payment Confirmed", message: "Your enrollment in PostgreSQL Internals & Indexing is now active.", isRead: true, daysAgo: 6 },
	{ key: "n-17", userKey: "student", type: "COURSE" as const, title: "Certificate Issued", message: "Your Distributed Systems in TypeScript certificate is ready to verify.", isRead: true, daysAgo: 12 },
	{ key: "n-18", userKey: "student", type: "SYSTEM" as const, title: "Welcome to Scholarly", message: "Explore courses, track progress, and ask the AI Tutor anytime.", isRead: true, daysAgo: 45 },
];

export const seedLessonSummaries = [
	{
		courseKey: "fullStack",
		lessonIndex: 0,
		summary:
			"This lesson introduces Scholarly's full-stack architecture across Next.js App Router, Express, Prisma, and PostgreSQL.\n\nKey takeaways:\n- Keep validation at the API boundary with Zod schemas.\n- Model server state in TanStack Query and invalidate caches on mutation.\n- Use HttpOnly session cookies alongside short-lived Bearer tokens for secure dashboard routing.",
	},
	{
		courseKey: "fullStack",
		lessonIndex: 1,
		summary:
			"Covers separating Express routes, controllers, services, and Zod validation schemas so business logic stays testable and errors normalize cleanly via AppError.",
	},
	{
		courseKey: "fullStack",
		lessonIndex: 2,
		summary:
			"Explains designing deterministic TanStack Query keys, tuning staleTime, and invalidating related slices after mutations.",
	},
	{
		courseKey: "fullStack",
		lessonIndex: 3,
		summary:
			"Walks through Prisma modeling best practices: UUID primary keys, composite unique constraints, enums, and safe migrations.",
	},
	{
		courseKey: "distributed",
		lessonIndex: 0,
		summary:
			"Shows how unique idempotency keys and database transactions eliminate duplicate orders and double-charging during retries or webhook replays.",
	},
	{
		courseKey: "distributed",
		lessonIndex: 1,
		summary:
			"Demonstrates versioned Redis cache namespaces for O(1) invalidation without blocking Redis with KEYS scans.",
	},
	{
		courseKey: "nextjsPerf",
		lessonIndex: 0,
		summary:
			"Covers streaming slow server segments behind React Suspense boundaries to cut Time to First Byte and eliminate fetch waterfalls.",
	},
	{
		courseKey: "postgresDeepDive",
		lessonIndex: 0,
		summary:
			"Teaches how to read EXPLAIN (ANALYZE, BUFFERS) plans to diagnose sequential scans, row estimate drift, and disk sorts.",
	},
	{
		courseKey: "dockerK8s",
		lessonIndex: 0,
		summary:
			"Builds minimal, non-root Node.js production containers using multi-stage Dockerfiles to shrink attack surface and speed pulls.",
	},
	{
		courseKey: "llmAgents",
		lessonIndex: 0,
		summary:
			"Explains enforcing strict Zod schemas on LLM tool calls and structured outputs so downstream persistence never receives malformed payloads.",
	},
];

export const seedAIGenerations = [
	// 4 SUMMARY
	{
		key: "gen-01",
		userKey: "instructor",
		courseKey: "fullStack",
		lessonIndex: 0,
		type: "SUMMARY" as const,
		prompt: "Summarize the architecture lesson in 4 bullet points.",
		generatedContent:
			"## Architecture Summary\n- Next.js App Router handles UI & streaming\n- Express + Zod enforce API contracts\n- Prisma models PostgreSQL relations safely\n- Redis caches hot read paths with versioned keys",
		daysAgo: 20,
	},
	{
		key: "gen-02",
		userKey: "instructor",
		courseKey: "distributed",
		lessonIndex: 0,
		type: "SUMMARY" as const,
		prompt: "Create a concise revision note on idempotency.",
		generatedContent:
			"## Idempotency Notes\n- Require unique client-generated keys on mutations\n- Wrap side effects in a single DB transaction\n- Pair exponential backoff with jitter to avoid thundering herds",
		daysAgo: 15,
	},
	{
		key: "gen-03",
		userKey: "instructor",
		courseKey: "nextjsPerf",
		lessonIndex: 0,
		type: "SUMMARY" as const,
		prompt: "Summarize Suspense streaming trade-offs.",
		generatedContent:
			"## Streaming Summary\n- Wrap slow async sections in Suspense\n- Keep header/navigation outside slow boundaries\n- Verify skeletons match final dimensions to avoid CLS",
		daysAgo: 8,
	},
	{
		key: "gen-04",
		userKey: "instSadia",
		courseKey: "llmAgents",
		lessonIndex: 0,
		type: "SUMMARY" as const,
		prompt: "Summarize structured output safety guidelines.",
		generatedContent:
			"## Structured Output\n- Define explicit Zod schemas\n- Validate before DB writes\n- Log schema rejections for prompt iteration",
		daysAgo: 5,
	},
	// 4 QUIZ (JSON string matching aiGeneration.service.ts)
	{
		key: "gen-05",
		userKey: "instructor",
		courseKey: "fullStack",
		lessonIndex: 1,
		type: "QUIZ" as const,
		prompt: "Generate 2 questions on Express middleware validation.",
		generatedContent: JSON.stringify({
			questions: [
				{
					questionText: "Where should Zod schema validation run in Express?",
					questionType: "MCQ",
					marks: 5,
					options: [
						{ optionText: "Before the controller runs business logic", isCorrect: true },
						{ optionText: "Inside the global error handler", isCorrect: false },
						{ optionText: "After sending res.json()", isCorrect: false },
					],
				},
				{
					questionText: "Consistent error payloads simplify frontend handling.",
					questionType: "TRUE_FALSE",
					marks: 5,
					options: [
						{ optionText: "True", isCorrect: true },
						{ optionText: "False", isCorrect: false },
					],
				},
			],
		}),
		daysAgo: 18,
	},
	{
		key: "gen-06",
		userKey: "instructor",
		courseKey: "distributed",
		lessonIndex: 1,
		type: "QUIZ" as const,
		prompt: "Generate a quick Redis caching check.",
		generatedContent: JSON.stringify({
			questions: [
				{
					questionText: "Which strategy enables O(1) cache group invalidation?",
					questionType: "MCQ",
					marks: 5,
					options: [
						{ optionText: "Versioned namespace keys", isCorrect: true },
						{ optionText: "Running KEYS * before writes", isCorrect: false },
						{ optionText: "Flushing the entire cluster", isCorrect: false },
					],
				},
			],
		}),
		daysAgo: 12,
	},
	{
		key: "gen-07",
		userKey: "instructor",
		courseKey: "postgresDeepDive",
		lessonIndex: 0,
		type: "QUIZ" as const,
		prompt: "Generate 2 EXPLAIN ANALYZE questions.",
		generatedContent: JSON.stringify({
			questions: [
				{
					questionText: "What does BUFFERS show in EXPLAIN ANALYZE?",
					questionType: "MCQ",
					marks: 5,
					options: [
						{ optionText: "Shared cache hits and physical disk reads", isCorrect: true },
						{ optionText: "Active TCP connections", isCorrect: false },
						{ optionText: "Row lock owners", isCorrect: false },
					],
				},
			],
		}),
		daysAgo: 6,
	},
	{
		key: "gen-08",
		userKey: "instFarhan",
		courseKey: "dockerK8s",
		lessonIndex: 0,
		type: "QUIZ" as const,
		prompt: "Generate a Docker security question.",
		generatedContent: JSON.stringify({
			questions: [
				{
					questionText: "Multi-stage builds reduce final image attack surface.",
					questionType: "TRUE_FALSE",
					marks: 5,
					options: [
						{ optionText: "True", isCorrect: true },
						{ optionText: "False", isCorrect: false },
					],
				},
			],
		}),
		daysAgo: 4,
	},
	// 4 QUESTION (JSON string matching aiGeneration.service.ts)
	{
		key: "gen-09",
		userKey: "instructor",
		courseKey: "fullStack",
		lessonIndex: 2,
		type: "QUESTION" as const,
		prompt: "Draft open-ended TanStack Query interview questions.",
		generatedContent: JSON.stringify({
			questions: [
				{
					questionText: "How do staleTime and gcTime differ in TanStack Query?",
					sampleAnswer:
						"staleTime controls how long fetched data is considered fresh before background refetching, while gcTime controls how long inactive cached data stays in memory.",
				},
			],
		}),
		daysAgo: 14,
	},
	{
		key: "gen-10",
		userKey: "instructor",
		courseKey: "distributed",
		lessonIndex: 2,
		type: "QUESTION" as const,
		prompt: "Draft a written question on graceful shutdown.",
		generatedContent: JSON.stringify({
			questions: [
				{
					questionText: "Why must HTTP servers drain requests before closing DB pools?",
					sampleAnswer:
						"Closing pools immediately causes in-flight requests to fail with connection errors; draining finishes active work cleanly before teardown.",
				},
			],
		}),
		daysAgo: 10,
	},
	{
		key: "gen-11",
		userKey: "instructor",
		courseKey: "postgresDeepDive",
		lessonIndex: 1,
		type: "QUESTION" as const,
		prompt: "Draft a short-answer question on partial indexes.",
		generatedContent: JSON.stringify({
			questions: [
				{
					questionText: "Give one practical use case for a partial index in an LMS.",
					sampleAnswer:
						"Indexing pending refunds or unread notifications WHERE is_read = false keeps the index compact and fast.",
				},
			],
		}),
		daysAgo: 5,
	},
	{
		key: "gen-12",
		userKey: "instSadia",
		courseKey: "llmAgents",
		lessonIndex: 2,
		type: "QUESTION" as const,
		prompt: "Draft an evaluation question for RAG systems.",
		generatedContent: JSON.stringify({
			questions: [
				{
					questionText: "How do you separate retrieval failures from generation failures?",
					sampleAnswer:
						"Measure whether the expected source chunk appears in top-k retrieved context first, then evaluate faithfulness of the answer to that context.",
				},
			],
		}),
		daysAgo: 3,
	},
];

// 12 AI evaluations on instructor's courses: 4 PENDING, 4 APPROVED, 2 OVERRIDDEN, 2 REJECTED
export const seedAIEvaluations = [
	// PENDING (unreviewed — counted by admin pendingAiEvaluations KPI)
	{
		key: "eval-01",
		targetType: "submission" as const,
		targetKey: "sub-04",
		studentKey: "student",
		suggestedScore: 22,
		feedback: "Optimistic update and rollback snapshot are structured properly; minor typing polish possible.",
		status: "PENDING" as const,
		reviewerKey: null,
		daysAgo: 1,
	},
	{
		key: "eval-02",
		targetType: "submission" as const,
		targetKey: "sub-05",
		studentKey: "maya",
		suggestedScore: 23,
		feedback: "Clear cache invalidation after reload check. Recommend verifying error banner rollback.",
		status: "PENDING" as const,
		reviewerKey: null,
		daysAgo: 2,
	},
	{
		key: "eval-03",
		targetType: "attempt" as const,
		targetKey: "att-06",
		studentKey: "student",
		suggestedScore: 13,
		feedback: "Accurate explanation of early validation benefits and 400 error normalization.",
		status: "PENDING" as const,
		reviewerKey: null,
		daysAgo: 2,
	},
	{
		key: "eval-04",
		targetType: "attempt" as const,
		targetKey: "att-09",
		studentKey: "student",
		suggestedScore: 14,
		feedback: "Concise partial index definition with a concrete WHERE clause example.",
		status: "PENDING" as const,
		reviewerKey: null,
		daysAgo: 1,
	},
	// APPROVED
	{
		key: "eval-05",
		targetType: "submission" as const,
		targetKey: "sub-01",
		studentKey: "student",
		suggestedScore: 18,
		feedback: "Zod schema and AppError mapping meet all rubric criteria.",
		status: "APPROVED" as const,
		reviewerKey: "instructor",
		daysAgo: 15,
	},
	{
		key: "eval-06",
		targetType: "submission" as const,
		targetKey: "sub-02",
		studentKey: "student",
		suggestedScore: 27,
		feedback: "Strong concurrency proof using unique idempotency keys.",
		status: "APPROVED" as const,
		reviewerKey: "instructor",
		daysAgo: 20,
	},
	{
		key: "eval-07",
		targetType: "submission" as const,
		targetKey: "sub-03",
		studentKey: "student",
		suggestedScore: 23,
		feedback: "SIGTERM drain and Prisma disconnect follow production guidance.",
		status: "APPROVED" as const,
		reviewerKey: "instructor",
		daysAgo: 12,
	},
	{
		key: "eval-08",
		targetType: "attempt" as const,
		targetKey: "att-04",
		studentKey: "student",
		suggestedScore: 18,
		feedback: "Solid transactional reasoning for webhook idempotency.",
		status: "APPROVED" as const,
		reviewerKey: "instructor",
		daysAgo: 13,
	},
	// OVERRIDDEN (instructor adjusted final grade vs AI suggestion)
	{
		key: "eval-09",
		targetType: "submission" as const,
		targetKey: "sub-10",
		studentKey: "rafi",
		suggestedScore: 17,
		feedback: "Initial suggestion penalized missing comments; overridden to 19 for strong UUID handling.",
		status: "OVERRIDDEN" as const,
		reviewerKey: "instructor",
		daysAgo: 16,
	},
	{
		key: "eval-10",
		targetType: "submission" as const,
		targetKey: "sub-15",
		studentKey: "maya",
		suggestedScore: 24,
		feedback: "Overridden to 21 because readiness probe shutdown ordering was omitted.",
		status: "OVERRIDDEN" as const,
		reviewerKey: "instructor",
		daysAgo: 9,
	},
	// REJECTED
	{
		key: "eval-11",
		targetType: "attempt" as const,
		targetKey: "att-07",
		studentKey: "maya",
		suggestedScore: 6,
		feedback: "Rejected AI suggestion — rubric misread query key prefix invalidation.",
		status: "REJECTED" as const,
		reviewerKey: "instructor",
		daysAgo: 1,
	},
	{
		key: "eval-12",
		targetType: "attempt" as const,
		targetKey: "att-08",
		studentKey: "maya",
		suggestedScore: 11,
		feedback: "Rejected automated rubric draft; needs manual review of signature verification.",
		status: "REJECTED" as const,
		reviewerKey: "instructor",
		daysAgo: 1,
	},
];

// 12 learning gaps (5 for showcase student with masteryScore < 70)
export const seedLearningGaps = [
	{ key: "gap-01", studentKey: "student", courseKey: "fullStack", lessonIndex: 1, topic: "Express Middleware Ordering", description: "Needs practice ordering validation, auth, and error-handling middleware.", masteryScore: 54.0, daysAgo: 18 },
	{ key: "gap-02", studentKey: "student", courseKey: "distributed", lessonIndex: 1, topic: "Redis Stampede Protection", description: "Review TTL jitter and versioned key invalidation patterns.", masteryScore: 58.5, daysAgo: 14 },
	{ key: "gap-03", studentKey: "student", courseKey: "fullStack", lessonIndex: 3, topic: "Composite Unique Indexes", description: "Missed when to combine columns into a composite unique key.", masteryScore: 62.0, daysAgo: 10 },
	{ key: "gap-04", studentKey: "student", courseKey: "postgresDeepDive", lessonIndex: 0, topic: "Reading Buffer Hit Ratios", description: "Review shared hit vs read counts inside EXPLAIN ANALYZE.", masteryScore: 46.5, daysAgo: 5 },
	{ key: "gap-05", studentKey: "student", courseKey: "nextjsPerf", lessonIndex: 1, topic: "Dynamic Client Imports", description: "Practice code-splitting heavy chart libraries out of the initial bundle.", masteryScore: 66.0, daysAgo: 4 },
	{ key: "gap-06", studentKey: "maya", courseKey: "fullStack", lessonIndex: 2, topic: "Query Key Invalidation", description: "Needs practice targeting list vs detail query keys.", masteryScore: 61.0, daysAgo: 12 },
	{ key: "gap-07", studentKey: "maya", courseKey: "distributed", lessonIndex: 0, topic: "Webhook Signature Checks", description: "Always verify HMAC signatures before parsing event bodies.", masteryScore: 52.0, daysAgo: 9 },
	{ key: "gap-08", studentKey: "rafi", courseKey: "postgresDeepDive", lessonIndex: 1, topic: "Partial Index Predicates", description: "Practice aligning query WHERE clauses with index predicates.", masteryScore: 64.5, daysAgo: 7 },
	{ key: "gap-09", studentKey: "rafi", courseKey: "dockerK8s", lessonIndex: 2, topic: "Kubernetes Readiness Probes", description: "Distinguish liveness restarts from readiness traffic removal.", masteryScore: 59.0, daysAgo: 6 },
	{ key: "gap-10", studentKey: "tania", courseKey: "sqlAnalytics", lessonIndex: 1, topic: "Cohort Fan-out Joins", description: "Guard against duplicate rows when joining orders and items.", masteryScore: 48.0, daysAgo: 11 },
	{ key: "gap-11", studentKey: "arif", courseKey: "dockerK8s", lessonIndex: 0, topic: "Layer Caching Order", description: "Copy lockfiles before source files to maximize Docker cache hits.", masteryScore: 63.0, daysAgo: 8 },
	{ key: "gap-12", studentKey: "nusrat", courseKey: "llmAgents", lessonIndex: 1, topic: "Stream Error Recovery", description: "Avoid emitting fallback text after partial tokens already streamed.", masteryScore: 57.5, daysAgo: 3 },
];

// 12 recommendations (5 for showcase student: 3 pending, 2 completed)
export const seedRecommendations = [
	{ key: "rec-01", studentKey: "student", courseKey: "postgresDeepDive", lessonIndex: 0, title: "Rewatch EXPLAIN ANALYZE Walkthrough", reason: "Targeted to boost your buffer hit ratio mastery above 70%.", isCompleted: false, daysAgo: 4 },
	{ key: "rec-02", studentKey: "student", courseKey: "fullStack", lessonIndex: 1, title: "Practice Express Error Middleware Lab", reason: "Builds confidence on validation and status code normalization.", isCompleted: false, daysAgo: 3 },
	{ key: "rec-03", studentKey: "student", courseKey: "nextjsPerf", lessonIndex: 1, title: "Run Bundle Analyzer on Dashboard Route", reason: "Hands-on exercise for dynamic imports and tree shaking.", isCompleted: false, daysAgo: 2 },
	{ key: "rec-04", studentKey: "student", courseKey: "distributed", lessonIndex: 1, title: "Review Versioned Redis Key Notes", reason: "Follow-up after your Redis Caching quiz.", isCompleted: true, daysAgo: 13 },
	{ key: "rec-05", studentKey: "student", courseKey: "cicdGithub", lessonIndex: 1, title: "Complete Matrix CI Reading", reason: "Great prep for claiming your CI/CD certificate.", isCompleted: true, daysAgo: 18 },
	{ key: "rec-06", studentKey: "maya", courseKey: "fullStack", lessonIndex: 2, title: "Revisit TanStack Query Key Design", reason: "Strengthens mutation invalidation workflows.", isCompleted: false, daysAgo: 6 },
	{ key: "rec-07", studentKey: "maya", courseKey: "distributed", lessonIndex: 0, title: "Complete Webhook Security Checklist", reason: "Covers HMAC verification and replay protection.", isCompleted: false, daysAgo: 5 },
	{ key: "rec-08", studentKey: "rafi", courseKey: "postgresDeepDive", lessonIndex: 1, title: "Benchmark Partial Indexes Locally", reason: "Reinforces WHERE predicate alignment.", isCompleted: false, daysAgo: 4 },
	{ key: "rec-09", studentKey: "rafi", courseKey: "dockerK8s", lessonIndex: 2, title: "Configure Readiness Probe YAML", reason: "Helps prevent 502 errors during rolling deploys.", isCompleted: true, daysAgo: 10 },
	{ key: "rec-10", studentKey: "tania", courseKey: "sqlAnalytics", lessonIndex: 1, title: "Trace Cohort Join Cardinality", reason: "Prevents double-counting in retention metrics.", isCompleted: false, daysAgo: 7 },
	{ key: "rec-11", studentKey: "arif", courseKey: "dockerK8s", lessonIndex: 0, title: "Reorder Dockerfile COPY Steps", reason: "Cuts rebuild time with better layer caching.", isCompleted: true, daysAgo: 9 },
	{ key: "rec-12", studentKey: "nusrat", courseKey: "llmAgents", lessonIndex: 1, title: "Review Pre-Token Fallback Guard", reason: "Ensures clean stream recovery on provider timeouts.", isCompleted: false, daysAgo: 2 },
];

// 10 chat sessions (4 for showcase student), 30 messages total (exact sender: "STUDENT" | "AI")
export const seedChatSessions = [
	{
		key: "chat-01",
		studentKey: "student",
		courseKey: "fullStack",
		title: "Zod Validation vs Prisma Errors",
		daysAgo: 6,
		messages: [
			{ sender: "STUDENT" as const, message: "Should I rely on Prisma errors or validate inputs with Zod first?" },
			{ sender: "AI" as const, message: "Always validate inputs with Zod at the API boundary first. It catches malformed types and missing fields cleanly with 400 responses, while Prisma handles database invariants like unique constraints." },
			{ sender: "STUDENT" as const, message: "Got it — what about unique email conflicts?" },
			{ sender: "AI" as const, message: "Catch Prisma error code P2002 in your global error handler and map it to 409 Conflict with a clear message." },
		],
	},
	{
		key: "chat-02",
		studentKey: "student",
		courseKey: "distributed",
		title: "Redis Cache Invalidation Strategy",
		daysAgo: 10,
		messages: [
			{ sender: "STUDENT" as const, message: "How does versioned caching avoid KEYS scans in Redis?" },
			{ sender: "AI" as const, message: "Store a tiny version counter (like courses:v) and embed it in every list cache key. When a course updates, simply INCR the counter so all old keys become unreachable in O(1) and expire naturally." },
		],
	},
	{
		key: "chat-03",
		studentKey: "student",
		courseKey: "nextjsPerf",
		title: "When to Add Suspense Boundaries",
		daysAgo: 3,
		messages: [
			{ sender: "STUDENT" as const, message: "Where should I place Suspense in a dashboard page?" },
			{ sender: "AI" as const, message: "Keep the header and layout shell outside Suspense so they render instantly, then wrap independent slow data widgets (charts, activity feeds) in separate Suspense boundaries." },
		],
	},
	{
		key: "chat-04",
		studentKey: "student",
		courseKey: "postgresDeepDive",
		title: "Understanding Partial Indexes",
		daysAgo: 1,
		messages: [
			{ sender: "STUDENT" as const, message: "When does Postgres actually use a partial index?" },
			{ sender: "AI" as const, message: "Postgres picks a partial index when your query's WHERE clause implies the index predicate—for example, indexing `WHERE status = 'PENDING'` helps queries filtering specifically for pending rows." },
			{ sender: "STUDENT" as const, message: "Can a partial index also be unique?" },
			{ sender: "AI" as const, message: "Yes! Partial unique indexes are great for enforcing rules like only one active default payment method per user." },
		],
	},
	{
		key: "chat-05",
		studentKey: "maya",
		courseKey: "fullStack",
		title: "TanStack Query Key Structure",
		daysAgo: 8,
		messages: [
			{ sender: "STUDENT" as const, message: "Why put filters inside my query key array?" },
			{ sender: "AI" as const, message: "TanStack Query caches results by the serialized query key. Including filter objects ensures each search or page gets its own cache entry and refetches automatically when filters change." },
			{ sender: "STUDENT" as const, message: "And invalidating the base prefix refreshes all pages?" },
			{ sender: "AI" as const, message: "Exactly—invalidating `['courses']` marks every filtered course list stale cleanly." },
		],
	},
	{
		key: "chat-06",
		studentKey: "maya",
		courseKey: "distributed",
		title: "Webhook Replay Protection",
		daysAgo: 5,
		messages: [
			{ sender: "STUDENT" as const, message: "What if Stripe sends the same webhook twice?" },
			{ sender: "AI" as const, message: "Check the existing payment status and enforce a UNIQUE constraint on transactionId inside a DB transaction, then return HTTP 200 so the provider stops retrying." },
		],
	},
	{
		key: "chat-07",
		studentKey: "rafi",
		courseKey: "dockerK8s",
		title: "Readiness vs Liveness Probes",
		daysAgo: 4,
		messages: [
			{ sender: "STUDENT" as const, message: "When should readiness fail instead of liveness?" },
			{ sender: "AI" as const, message: "Fail readiness when a pod temporarily cannot serve traffic (e.g., DB warmup or draining) so Kubernetes stops routing requests without restarting it unnecessarily." },
			{ sender: "STUDENT" as const, message: "So liveness is only for deadlocked processes?" },
			{ sender: "AI" as const, message: "Yes, use liveness strictly for unrecoverable states where a container restart is the right fix." },
		],
	},
	{
		key: "chat-08",
		studentKey: "tania",
		courseKey: "sqlAnalytics",
		title: "Rolling 7-Day Sums in SQL",
		daysAgo: 7,
		messages: [
			{ sender: "STUDENT" as const, message: "How do I compute a 7-day rolling revenue total?" },
			{ sender: "AI" as const, message: "Aggregate daily revenue in a CTE first, then apply `SUM(daily_rev) OVER (ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)`." },
		],
	},
	{
		key: "chat-09",
		studentKey: "nusrat",
		courseKey: "llmAgents",
		title: "Handling Tool Call Errors",
		daysAgo: 3,
		messages: [
			{ sender: "STUDENT" as const, message: "Should a failed tool call crash the agent loop?" },
			{ sender: "AI" as const, message: "No—catch validation or execution errors, return a structured error message as the tool output, and let the model retry or gracefully inform the user within a max-step cap." },
		],
	},
	{
		key: "chat-10",
		studentKey: "samira",
		courseKey: "pythonData",
		title: "Idempotent Daily Loads",
		daysAgo: 2,
		messages: [
			{ sender: "STUDENT" as const, message: "How do I re-run yesterday's ETL job without duplicate rows?" },
			{ sender: "AI" as const, message: "Use partition overwrite or upsert on a natural primary key scoped to the ingestion date inside a transaction." },
		],
	},
];
