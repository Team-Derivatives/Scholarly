<div align="center">

# Scholarly

**Full-stack AI-Assisted Learning Management System (LMS) with a course-grounded RAG tutor, human-in-the-loop AI grading, dual payment gateways, real-time notifications, and verifiable PDF certificates.**

[![Next.js](https://img.shields.io/badge/Next.js-16.5-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3-61DAFB?style=flat-square&logo=react&logoColor=000000)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5%20%2F%206-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Express](https://img.shields.io/badge/Express-5.3-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-7.10-2D3748?style=flat-square&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-pgvector-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://github.com/pgvector/pgvector)
[![Redis](https://img.shields.io/badge/Redis-ioredis-DC382D?style=flat-square&logo=redis&logoColor=white)](https://redis.io/)
[![Socket.io](https://img.shields.io/badge/Socket.io-4.8-010101?style=flat-square&logo=socketdotio&logoColor=white)](https://socket.io/)
[![OpenRouter](https://img.shields.io/badge/AI-OpenRouter%20%2B%20LangChain-6366F1?style=flat-square)](https://openrouter.ai/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4.3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vitest](https://img.shields.io/badge/Tests-Vitest%20%2B%20Supertest-6E9F18?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev/)

<p>
  <a href="https://scholarly-frontend-iota.vercel.app/"><strong>Live Web App</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="https://scholarly-backend.vercel.app/"><strong>Live API Server</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="backend/postman/Scholarly.postman_collection_sadiq.json"><strong>Postman Collection</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="doc/api-design/overview.md"><strong>API Design Docs</strong></a>
</p>

</div>

---

| Resource | Link |
| --- | --- |
| **Live Frontend** | https://scholarly-frontend-iota.vercel.app/ |
| **Live Backend API** | https://scholarly-backend.vercel.app/ |
| **Repository** | https://github.com/Team-Derivatives/Scholarly |
| **Postman Collection** | [backend/postman/Scholarly.postman_collection_sadiq.json](backend/postman/Scholarly.postman_collection_sadiq.json) |
| **API & Architecture Docs** | [doc/api-design/overview.md](doc/api-design/overview.md) |

---

## Table of Contents

- [Overview & Role Portals](#overview--role-portals)
- [Engineering Highlights](#engineering-highlights)
- [Architecture & System Flows](#architecture--system-flows)
- [Tech Stack & Repository Structure](#tech-stack--repository-structure)
- [Database Schema](#database-schema)
- [API Reference, Real-Time Events & RBAC](#api-reference-real-time-events--rbac)
- [Getting Started & Demo Accounts](#getting-started--demo-accounts)
- [Environment Variables](#environment-variables)
- [Production Deployment](#production-deployment)
- [Roadmap](#roadmap)
- [Contributors & License](#contributors--license)

---

## Overview & Role Portals

**Scholarly** unifies course delivery, commerce, assessment, live attendance, AI tutoring, and credential verification into one cohesive TypeScript platform with three role-scoped portals (**Student**, **Instructor**, and **Admin**) plus a public marketplace and certificate verification site.

### Public Marketplace & Verification

| Route | Capabilities |
| --- | --- |
| `/` | 11-section editorial landing page: Hero, Metrics Ledger, Core Modules, AI Engine showcase, Featured Courses, Role Workflows, Live Certificate Verification Lookup, Pricing, Testimonials, FAQ, and Newsletter CTA |
| `/courses` & `/courses/[slug]` | Full-text search, category & price-range filtering, sorting, URL-synced pagination, preview videos/curriculum outline, learning outcomes, instructor bio & stats, Free Enroll, and SSLCommerz / bKash checkout |
| `/verify` & `/verify/[verificationCode]` | Public server-signed credential verification portal |
| `/payments/{success,fail,cancel}` | Post-gateway callback result views |
| `/about-us` | Platform overview and mission |

### Student Portal (`/student/*`)

- **Overview Dashboard (`/student`)**: Analytics charts for completion rate, quiz score trends, upcoming assignments, and weak topics.
- **Course Player (`/student/courses/[courseId]`)**: Video playback with throttled watch-progress sync (15s / >= 5% delta), markdown lesson notes, AI-generated **Lesson Summary** tab, inline timed **Quizzes** (auto-graded MCQ & True/False; written answers queued for review), inline **Assignments** (text + Cloudinary file uploads with automatic `LATE` detection), collapsible module sidebar, and a toggleable **AI Tutor Panel** (streaming SSE markdown responses, clickable lesson source citations, session switcher/history).
- **AI Insights (`/student/insights`)**: Detected learning gaps with mastery scores, on-demand gap detection, and personalized study recommendations with completion toggles.
- **Academic & Billing Tracking**: Grades (`/student/grades`), attendance history & rate (`/student/attendance`), downloadable PDF certificates (`/student/certificates`), order history & receipts (`/student/orders`), active device sessions (`/student/sessions`), and profile/avatar settings (`/student/settings`).

### Instructor Portal (`/instructor/*`)

- **Overview Analytics (`/instructor`)**: Course revenue, active enrollments, pending grading queue count, and attendance rate breakdown.
- **4-Tab Course Studio (`/instructor/courses/[courseId]`)**:
  1. **Basics**: Metadata, Cloudinary thumbnail upload, category, pricing, learning outcomes, and `DRAFT` / `PUBLISHED` / `ARCHIVED` lifecycle transitions.
  2. **Curriculum**: Module & lesson CRUD, transactional drag/reorder, preview toggles, and the **Lesson AI Generator Dialog** (Lesson Summaries, 5-question structured JSON Quizzes, and practice/discussion questions).
  3. **Quizzes**: Lesson-linked quiz builder supporting `MCQ`, `TRUE_FALSE`, `SHORT_ANSWER`, and `LONG_ANSWER` questions with options.
  4. **Assignments**: Deadline-aware assignment briefs and mark configuration.
- **Grading Queue (`/instructor/grading`)**: Pending assignment submissions and written quiz answers enhanced with **Human-in-the-Loop AI Evaluation** (generate AI draft score & feedback -> `Approve`, `Reject`, or `Override` -> atomically syncs to `grades`, emits `grade:published` via Socket.io, and runs learning-gap detection).
- **Attendance (`/instructor/attendance`)**: Session creation auto-populated with the full enrolled roster (omitted students default to `ABSENT`), bulk `PRESENT` / `LATE` / `ABSENT` updates, and per-student attendance rate summaries.
- **Student Roster (`/instructor/students`)**: Searchable, status-filtered enrollments with live lesson progress tracking.

### Admin Portal (`/admin/*`)

- **Platform Analytics (`/admin`)**: GMV, net revenue, and refund charts (`recharts`), active user counts, course status distribution, and an **AI Evaluations Audit Drawer**.
- **User Management (`/admin/users`)**: Search/filter table, detail sheet, single & bulk role updates, invite dialog, account activation/banning, and soft deletion with session revocation.
- **Catalog Moderation**: Category CRUD (`/admin/categories`) and platform-wide course review/preview sheet with status moderation (`/admin/courses`).
- **Orders & Refunds (`/admin/orders`)**: Full receipt inspection and partial/full refund execution backed by SSLCommerz and bKash APIs.
- **Sessions & Settings**: Active device session management (`/admin/sessions`) and profile configuration (`/admin/settings`).

---

## Engineering Highlights

### 1. Resilient Multi-Model AI & Hybrid RAG Pipeline
- **Files:** `backend/src/lib/llm.ts`, `backend/src/lib/vectorStore.ts`, `backend/src/modules/chat/`, `backend/src/modules/ai/`
- Uses **OpenRouter** (OpenAI-compatible) with an automatic **multi-model fallback chain** (`OPENROUTER_CHAT_MODEL` + comma-separated `OPENROUTER_FALLBACK_CHAT_MODELS`) across both `.invoke()` and `.stream()` calls.
- Custom `OpenRouterEmbeddings` writes lesson vectors to PostgreSQL `pgvector` (`lesson_embeddings`, cosine distance). Published lessons are **auto-indexed** on curriculum create/update/delete, and `seed.ts` supports batch reindexing when keys are configured.
- Chat turns enforce enrollment guards, read the last 10 turns from Redis (1h TTL, DB fallback), condense follow-up queries, retrieve top-4 `pgvector` chunks (**falling back automatically to Prisma keyword search** if the vector store is empty or unavailable), and inject the student's active `LearningGap`s and pending `Recommendation`s directly into the system prompt.
- Streams grounded answers over **SSE** (`Accept: text/event-stream`) while simultaneously broadcasting `ai:chat:chunk` over Socket.io.
- **Human-in-the-loop grading**: AI writes `PENDING` evaluations (`AIEvaluation`); instructor approval or override atomically updates `grades`, emits `grade:published`, and triggers `<70%` mastery **learning-gap detection + personalized recommendations**.

### 2. Dual-Gateway Commerce & Verifiable PDF Credentials
- **Files:** `backend/src/modules/orders/`, `backend/src/modules/payment/`, `backend/src/modules/refund/`, `backend/src/modules/certificate/`
- Supports **SSLCommerz v4** (MD5 signature & server-side validation API) and **bKash Tokenized Checkout**.
- Order creation enforces idempotency (`idempotencyKey` unique constraint + Prisma `P2002` race handling) inside database transactions.
- `/api/v1/webhooks` is deliberately mounted **before** CORS middleware in `backend/src/app.ts` so cross-origin form POST callbacks from payment gateways succeed without being blocked by `FRONTEND_URL`.
- Partial and full refunds execute under **`Serializable` transaction isolation**, selectively revoking enrollments when appropriate.
- Upon course completion, **PDFKit** renders landscape A4 certificates server-side, uploads them to Cloudinary, and issues unique UUID `verificationCode`s verifiable at `/verify/[verificationCode]`.

### 3. Hybrid Auth, Token-Family Rotation & Defense-in-Depth Security
- **Files:** `backend/src/modules/auth/token.service.ts`, `backend/src/lib/better-auth.ts`, `frontend/src/lib/apiClient.ts`, `frontend/src/proxy.ts`
- Combines **Better Auth** (with `emailOTP` plugin) and stateless **15-minute HS256 JWTs (`jose`)** paired with **64-byte SHA-256-hashed opaque refresh tokens**.
- **Refresh-token reuse detection**: Attempting to reuse a previously rotated/revoked refresh token atomically revokes the entire `familyId` inside a Prisma transaction.
- Redis-backed 6-digit email OTP verification & password recovery with HTML email templates via Nodemailer.
- Frontend `apiClient.ts` (`ofetch`) implements a **single-flight 401 refresh interceptor** that deduplicates concurrent refreshes via a shared `refreshPromise`.
- Hardened with `helmet`, multi-origin `cors` (`credentials: true`), `trust proxy`, `express-rate-limit` (**20 req/min** on `/api/v1/ai` and `/api/v1/ai/chat`), Zod v4 validation, and 3-role RBAC enforced on Express middleware and mirrored in Next.js `proxy.ts`.

### 4. Fail-Open Versioned Redis Caching & Direct-to-Cloud Media
- **Files:** `backend/src/lib/redis.ts`, `backend/src/modules/course/course.cache.ts`, `backend/src/modules/upload/`, `frontend/next.config.ts`
- Public catalog queries (`GET /api/v1/courses`) use SHA-256-hashed keys scoped by an integer version key (`courses:list:v{N}:{hash}`) with a **300ms timeout**, `X-Cache: HIT|MISS` response headers, and **O(1) bulk invalidation via `INCR`**.
- Redis runs in **fail-open** mode: if `REDIS_URL` is unset or Redis is unreachable, requests fall through cleanly to PostgreSQL.
- Media uploads use **signed direct-to-Cloudinary** credentials (`POST /api/v1/uploads/sign`) with role-scoped folders (`avatars` for all authenticated users; `course-thumbnails`, `lesson-videos`, and `lesson-files` for `INSTRUCTOR`/`ADMIN`).
- Next.js 16 Turbopack proxies `/api/v1/:path*` to the backend origin, preserving same-origin HTTP-only cookies without CORS friction.

### 5. Modular Prisma 7 Schema, Deterministic Seed & Test Suite
- **Files:** `backend/prisma/*.prisma`, `backend/prisma7.config.ts`, `backend/src/seed/`, `backend/tests/`
- Schema is split cleanly across **11 domain `.prisma` files** (+ `schema.prisma`), containing **35 models**, **11 enums**, and **6 SQL migrations**, driven by a `@prisma/adapter-pg` pool (`max: 20`, 60s transaction timeout).
- Idempotent deterministic-UUID seed script (`npm run seed`) populates realistic relational data across users, categories, courses, curriculum, enrollments, orders/payments/refunds, attendance, assessments, grades, certificates, notifications, AI records, chat sessions, and optional `pgvector` embeddings.
- Automated **Vitest + Supertest** suite covering unit tests (`phase7.test.ts`, `phase8.analytics.test.ts`) and live-DB integration tests (`auth.test.ts`, `chat.test.ts`).

---

## Architecture & System Flows

### 1. System Architecture

```mermaid
flowchart TB
    subgraph Client["Frontend (Next.js 16 App Router + Turbopack)"]
        UI["React 19 + Tailwind v4 + shadcn/ui"]
        Proxy["src/proxy.ts (RBAC Route Guards)"]
        APIClient["apiClient.ts (ofetch + Single-Flight 401 Refresh)"]
        NextRewrite["next.config.ts (/api/v1 Rewrite Proxy)"]
        SocketClient["SocketProvider (socket.io-client)"]
        Uploader["Direct Cloudinary Uploader"]
    end

    subgraph Server["Backend (Express 5 + Socket.io)"]
        Helmet["Helmet + Trust Proxy"]
        Webhooks["/api/v1/webhooks (Pre-CORS Payment Callbacks)"]
        BetterAuth["Better Auth (/auth/*)"]
        API["20 Active REST Modules (/api/v1/*)"]
        Limiter["AI Rate Limiter (20 req/min)"]
        SocketSrv["Socket.io Server (JWT or Cookie Handshake)"]
        PDF["PDFKit Certificate Renderer"]
    end

    subgraph Data["Persistence & External Services"]
        PG["PostgreSQL + pgvector (Prisma 7)"]
        Redis["Redis (Fail-Open Cache, OTP, Chat Memory)"]
        OpenRouter["OpenRouter API (Multi-Model LLM + Embeddings)"]
        Cloud["Cloudinary (Media + Raw PDFs)"]
        PayGW["SSLCommerz v4 & bKash APIs"]
        SMTP["SMTP / Nodemailer"]
    end

    UI --> Proxy --> APIClient --> NextRewrite --> Helmet --> API
    UI --> SocketClient <--> SocketSrv
    UI --> Uploader --> Cloud
    PayGW --> Webhooks --> PG
    BetterAuth --> PG
    API --> Limiter --> OpenRouter
    API --> PG
    API --> Redis
    API --> PayGW
    API --> SMTP
    API --> PDF --> Cloud
    API --> SocketSrv
```

### 2. AI / RAG & Learning-Gap Loop

```mermaid
flowchart LR
    subgraph Indexing["Automatic Lesson Indexing"]
        Cur["Curriculum CRUD (Create / Update / Delete)"]
        Idx["chat.indexer.ts"]
        Vec["PostgreSQL pgvector (lesson_embeddings)"]
        Cur --> Idx --> Vec
    end

    subgraph Tutoring["Course-Grounded AI Tutor"]
        Msg["Student Message (SSE / POST)"]
        Guard["Enrollment Guard"]
        Mem["Redis Memory (Last 10 Turns, 1h TTL)"]
        Cond["Condense Follow-Up Chain"]
        Ret["Top-4 pgvector Search (Keyword Fallback)"]
        GapCtx["Inject LearningGaps & Recommendations"]
        LLM["OpenRouter Fallback Chain (.stream / .invoke)"]
        Stream["SSE Token Stream + Socket.io ai:chat:chunk"]

        Msg --> Guard --> Mem --> Cond --> Ret --> GapCtx --> LLM --> Stream
        Vec --> Ret
    end

    subgraph EvalLoop["Human-in-the-Loop Grading & Gaps"]
        Sub["Quiz Attempt / Assignment Submission"]
        AIEval["AI Draft Evaluation (PENDING)"]
        Rev["Instructor Review (Approve / Reject / Override)"]
        Grade["grades Table Sync + grade:published"]
        Detect["Mastery Check (Under 70% Threshold)"]
        Out["LearningGap + Recommendation Records"]

        Sub --> AIEval --> Rev --> Grade --> Detect --> Out
        Out -.-> GapCtx
    end
```

### 3. Authentication, Token-Family Rotation & RBAC Lifecycle

```mermaid
sequenceDiagram
    actor User
    participant FE as Next.js Client (apiClient.ts)
    participant MW as Express (checkAuth / requireRole)
    participant Auth as Auth & Token Service
    participant DB as PostgreSQL (Session / RefreshToken)
    participant Redis as Redis (OTP Store)

    User->>FE: Sign Up (email, password)
    FE->>Auth: POST /api/v1/auth/sign-up/email
    Auth->>Redis: Store 6-digit OTP (TTL)
    Auth-->>User: Send HTML OTP Email (Nodemailer)

    User->>FE: Submit OTP
    FE->>Auth: POST /api/v1/auth/verify-otp
    Auth->>Redis: Verify & consume OTP
    Auth->>DB: Mark emailVerified = true

    User->>FE: Sign In
    FE->>Auth: POST /api/v1/auth/sign-in/email
    Auth->>DB: Store hashed 64-byte RefreshToken (familyId)
    Auth-->>FE: 15m HS256 JWT + HTTP-only Cookie / Refresh Token

    FE->>MW: Protected Request (Bearer JWT or Session Cookie)
    MW->>MW: Verify JWT (jose) or Better Auth session + RBAC role
    MW-->>FE: 401 Unauthorized (Expired JWT)

    FE->>Auth: Single-flight POST /api/v1/auth/refresh-token
    alt Valid active refresh token
        Auth->>DB: Revoke old token & issue rotated token (same familyId)
        Auth-->>FE: New 15m JWT + New Refresh Token
        FE->>MW: Retry original request
        MW-->>FE: 200 OK
    else Reused revoked refresh token
        Auth->>DB: Atomically revoke ALL tokens in familyId
        Auth-->>FE: 401 Reuse Detected (Force Re-login)
    end
```

### 4. Real-Time Events & Cache Invalidation Flow

```mermaid
sequenceDiagram
    participant FE as SocketProvider (socket.io-client)
    participant IO as Socket.io Server (socket.ts)
    participant Svc as Backend Services (Grading / Assignment / Attendance / AI)
    participant RQ as TanStack Query Cache

    FE->>IO: Connect (Bearer JWT or better-auth.session_token cookie)
    alt Expired token on handshake
        IO-->>FE: connect_error
        FE->>FE: Refresh access token & reconnect
    end
    IO->>IO: Join personal room user:{userId}

    Svc->>IO: Emit notification:new / grade:published / submission:new / attendance:updated / ai:chat:chunk
    IO-->>FE: Deliver event to user:{userId}
    FE->>FE: Deduplicate via 50-ID ring buffer
    FE->>RQ: Surgically invalidate matching query keys
    FE-->>FE: Trigger Sonner live toast (for notifications)
```

---

## Tech Stack & Repository Structure

### Tech Stack (Verified Exact Versions)

<details>
<summary><strong>Backend Stack (<code>backend/package.json</code> — ESM)</strong></summary>

| Layer | Technology / Package | Version |
| --- | --- | --- |
| Runtime & Language | Node.js, TypeScript, `tsx` | TS `^6.0.3`, `tsx ^4.23.16` |
| Web Framework | Express 5 | `^5.3.0` |
| Database & ORM | PostgreSQL + `pgvector`, Prisma 7 (`prisma-client`), `@prisma/adapter-pg`, `pg`, `@neondatabase/serverless`, `@prisma/adapter-neon` | Prisma `^7.10.1`, `pg ^8.23.1` |
| Auth & Security | `better-auth`, `bcryptjs`, `bcrypt`, `jsonwebtoken`, `jose` (via better-auth/HS256), `helmet`, `cors`, `cookie-parser`, `express-rate-limit` | `better-auth ^1.7.30`, `helmet ^9.0.0`, `express-rate-limit ^8.7.6` |
| Caching | Redis (`ioredis`, fail-open wrapper) | `^6.2.0` |
| Real-Time | Socket.io + Server-Sent Events (SSE) | `^4.8.4` |
| AI / LLM / RAG | OpenRouter via `@langchain/core`, `@langchain/openai`, `@langchain/pgvector`, `openai` | `@langchain/core ^1.5.7`, `@langchain/openai ^1.9.1`, `@langchain/pgvector ^0.1.0` |
| Payments | SSLCommerz v4 & bKash Tokenized Checkout | Native `fetch` |
| Media & PDFs | Cloudinary v2 + PDFKit | `cloudinary ^2.12.0`, `pdfkit ^0.21.0` |
| Email | Nodemailer (SMTP HTML templates) | `^10.6.8` |
| Validation | Zod v4 | `^4.6.7` |
| Testing | Vitest + Supertest | `vitest ^5.1.2`, `supertest ^7.3.2` |

</details>

<details>
<summary><strong>Frontend Stack (<code>frontend/package.json</code>)</strong></summary>

| Layer | Technology / Package | Version |
| --- | --- | --- |
| Framework | Next.js (App Router, Turbopack, `src/proxy.ts`) | `16.5.1` |
| UI Runtime | React & React DOM | `19.3.1` |
| Styling & UI Kit | Tailwind CSS v4 (`@tailwindcss/turbopack`), `shadcn` (`base-nova`), `@base-ui/react`, `class-variance-authority`, `lucide-react`, `tw-animate-css`, `next-themes` | Tailwind `4.3.3`, `@base-ui/react ^1.9.0`, `shadcn ^4.24.1` |
| Typography | `Inter`, `Plus Jakarta Sans`, `JetBrains Mono` (`next/font/google`) | — |
| Data Fetching & Forms | `@tanstack/react-query`, `@tanstack/react-form`, `ofetch`, `zod` | Query `^5.108.7`, Form `^1.33.6`, `ofetch ^1.5.1`, `zod ^4.6.7` |
| State Management | React Context (`AuthProvider`, `SocketProvider`, `ThemeProvider`) + TanStack Query | — |
| Charts, Motion & Docs | `recharts`, `motion`, `react-markdown`, `remark-gfm`, `sonner`, `socket.io-client`, `date-fns`, `react-day-picker` | `recharts ^3.8.0`, `motion ^15.0.3`, `socket.io-client ^4.8.4` |
| Tooling | ESLint 10 (`eslint-config-next`), TypeScript 5 | `eslint ^10`, TS `^5` |

</details>

### Repository Structure

```text
Scholarly/
├── backend/
│   ├── prisma/                  # 11 domain .prisma files + schema.prisma (35 models, 11 enums) + 6 migrations
│   ├── prisma7.config.ts        # Prisma 7 CLI configuration (DIRECT_URL ?? DATABASE_URL)
│   ├── postman/                 # Exported Postman collection & globals
│   ├── src/
│   │   ├── app.ts               # Express 5 app, Helmet, pre-CORS webhooks, Better Auth, route mounts
│   │   ├── server.ts            # HTTP server bootstrap, Prisma connect, Socket.io init
│   │   ├── config/              # Typed env configuration
│   │   ├── lib/                 # prisma, redis, socket, llm, vectorStore, mailer, better-auth, cloudinary
│   │   ├── middlewares/         # checkAuth, requireRole/authorize, validateRequest, globalErrorHandler, notFound
│   │   ├── modules/             # 20 active feature modules (ai, analytics, assignment, attendance, auth,
│   │   │                        #   category, certificate, chat, course, curriculum, enrollment, grading,
│   │   │                        #   notification, orders, payment, progress, quiz, refund, upload, users)
│   │   ├── seed/                # Idempotent deterministic-UUID seed (seed.ts + data.ts)
│   │   └── utils/               # AppError, catchAsync, response envelopes
│   └── tests/                   # Vitest + Supertest suite (auth, chat, phase7, phase8.analytics)
├── frontend/
│   ├── next.config.ts           # Turbopack CSS loader, Cloudinary image domains, /api/v1 rewrite proxy
│   ├── public/images/           # Brand illustrations, SVGs, and landing/auth visuals
│   └── src/
│       ├── api/                 # 15 typed ofetch API client modules
│       ├── app/                 # Route groups: (public)/(marketing), (public)/(authentication),
│       │                        #   (dashboard)/{admin,instructor,student}, /unauthorized
│       ├── components/          # admin/, common/, form/, layouts/, modules/, ui/ (26 primitives)
│       ├── hooks/               # 17 TanStack Query hook modules
│       ├── lib/                 # apiClient.ts (single-flight 401 refresh), helpers
│       ├── providers/           # Theme, Query, Google (stub), Auth, Socket.io providers
│       ├── proxy.ts             # Next.js 16 middleware for role-prefix route protection
│       ├── types/               # Domain TypeScript definitions
│       └── validation/          # Zod form schemas
└── doc/
    ├── api-design/              # REST API specs (overview, auth, users, analytics)
    ├── project-timeline/        # Vertical-slice delivery plan (SCH-01 to SCH-71)
    └── tutorial/                # Team-wise API testing guide
```

---

## Database Schema

Scholarly uses **PostgreSQL + `pgvector`** managed through **Prisma 7** (`backend/prisma7.config.ts`). The schema is modularized across **11 domain `.prisma` files** (plus `schema.prisma`) defining **35 models**, **11 enums**, and **6 SQL migrations**.

### Core Database ERD

```mermaid
erDiagram
    User ||--o{ Session : has
    User ||--o{ RefreshToken : rotates
    User ||--o{ Account : links
    User ||--o{ Notification : receives
    User ||--o{ Course : teaches
    Category ||--o{ Course : categorizes
    Course ||--o{ Module : contains
    Module ||--o{ Lesson : contains
    Lesson ||--o{ LessonSummary : summarizes
    Lesson ||--o{ LessonEmbedding : embeds
    User ||--o{ Enrollment : enrolls
    Course ||--o{ Enrollment : tracks
    User ||--o{ LessonProgress : completes
    Lesson ||--o{ LessonProgress : records
    Course ||--o{ AttendanceSession : schedules
    AttendanceSession ||--o{ AttendanceRecord : logs
    Lesson ||--o{ Quiz : assesses
    Quiz ||--o{ Question : includes
    Question ||--o{ QuestionOption : offers
    Quiz ||--o{ QuizAttempt : records
    QuizAttempt ||--o{ QuizAnswer : stores
    Lesson ||--o{ Assignment : assigns
    Assignment ||--o{ AssignmentSubmission : collects
    QuizAttempt ||--o{ Grade : graded_by
    AssignmentSubmission ||--o{ Grade : graded_by
    User ||--o{ Order : places
    Order ||--o{ OrderItem : lists
    Order ||--o{ Payment : settles
    Payment ||--o{ Refund : refunds
    User ||--o{ Certificate : earns
    Course ||--o{ Certificate : certifies
    Lesson ||--o{ AIGeneration : generates
    QuizAttempt ||--o{ AIEvaluation : evaluates
    AssignmentSubmission ||--o{ AIEvaluation : evaluates
    User ||--o{ LearningGap : exhibits
    User ||--o{ Recommendation : receives
    User ||--o{ ChatSession : starts
    ChatSession ||--o{ ChatMessage : contains
```

<details>
<summary><strong>Complete 35-Model & 11-Enum Reference (by <code>backend/prisma/*.prisma</code>)</strong></summary>

| File | Models (35 total) | Enums (11 total) & Key Constraints |
| --- | --- | --- |
| `user.prisma` | `User`, `Notification` | `user_role` (`ADMIN`, `INSTRUCTOR`, `STUDENT`); `notification_type` (`COURSE`, `ASSIGNMENT`, `GRADE`, `PAYMENT`, `SYSTEM`, `AI`); `User.email` unique |
| `auth.prisma` | `Session`, `Account`, `Verification` | `Session.token` unique; `Account` unique `[providerId, accountId]` |
| `refresh-token.prisma` | `RefreshToken` | `tokenHash` unique; `familyId` indexed for reuse detection |
| `course.prisma` | `Category`, `Course`, `Module`, `Lesson`, `LessonSummary`, `Certificate` | `course_status` (`DRAFT`, `PUBLISHED`, `ARCHIVED`); `Course.slug` unique; `Certificate.verificationCode` unique |
| `enrollment.prisma` | `Enrollment`, `LessonProgress` | `enrollment_status` (`PENDING`, `ACTIVE`, `COMPLETED`, `CANCELLED`); unique `[studentId, courseId]` and `[studentId, lessonId]` |
| `attendance.prisma` | `AttendanceSession`, `AttendanceRecord` | `attendance_status` (`PRESENT`, `ABSENT`, `LATE`); unique `[attendanceSessionId, studentId]` |
| `assessment.prisma` | `Quiz`, `Question`, `QuestionOption`, `QuizAttempt`, `QuizAnswer`, `Grade` | `question_type` (`MCQ`, `TRUE_FALSE`, `SHORT_ANSWER`, `LONG_ANSWER`) |
| `assignment.prisma` | `Assignment`, `AssignmentSubmission` | `submission_status` (`SUBMITTED`, `LATE`, `GRADED`); unique `[assignmentId, studentId]` |
| `payment.prisma` | `Order`, `OrderItem`, `Payment`, `Refund` | `order_status` (`PENDING`, `PAID`, `FAILED`, `CANCELLED`, `REFUNDED`); `payment_status` (`PENDING`, `SUCCESS`, `FAILED`, `REFUNDED`); `Order.idempotencyKey` & `Payment.transactionId` unique |
| `ai.prisma` | `AIGeneration`, `AIEvaluation`, `LearningGap`, `Recommendation`, `ChatSession`, `ChatMessage` | `ai_generation_type` (`SUMMARY`, `QUIZ`, `QUESTION`); `ai_evaluation_status` (`PENDING`, `APPROVED`, `REJECTED`, `OVERRIDDEN`) |
| `chat.prisma` | `LessonEmbedding` | `pgvector` `Unsupported("vector")` table (`lesson_embeddings`) for cosine-distance RAG search |

</details>

**Migrations (`backend/prisma/migrations/`):**
1. `20261217140757_fahim_migration` — Core schema
2. `20261217165005_add_better_auth_account_password` — Better Auth account password column
3. `20261217171955_remove_user_password_for_better_auth` — Delegate password storage to `Account`
4. `20261218025811_add_refresh_tokens` — Opaque token-family rotation table
5. `20261220182229_add_preview_outcomes_and_instructor_bio` — Lesson previews, course learning outcomes, instructor bio/headline
6. `20261223045844_add_lesson_embedding` — `pgvector` lesson embeddings table

---

## API Reference, Real-Time Events & RBAC

- **Base URL:** `/api/v1` (plus health check `GET /` and Better Auth handler `ALL /auth/*`)
- **Authentication:** HTTP-only cookie (`better-auth.session_token`) or `Authorization: Bearer <accessToken>`
- **Response Envelopes:** Consistent JSON envelopes (`{ success: true, message, data, meta? }` and `{ success: false, error/message }`)
- **Reference Docs:**
  - [API Design Overview](doc/api-design/overview.md) · [Auth Spec](doc/api-design/auth.md) · [Users Spec](doc/api-design/users.md) · [Analytics Spec](doc/api-design/analytics.md)
  - [Team-Wise API Testing Tutorial](doc/tutorial/team-wise-api-testing.md) · [Vertical-Slice Timeline (SCH-01–SCH-71)](doc/project-timeline/all-steps.md)
  - [Postman Collection](backend/postman/Scholarly.postman_collection_sadiq.json)

> **Note:** Several REST paths in the live Express routers evolved beyond the early draft in [doc/api-design/overview.md](doc/api-design/overview.md). The tables below reflect the **actual mounted routes** in `backend/src/`.

### API Modules Overview

| Domain | Base Path | Notes |
| --- | --- | --- |
| **Health & Better Auth** | `/`, `/auth/*` | Welcome endpoint + Better Auth Node handler |
| **Auth & Sessions** | `/api/v1/auth` | OTP signup/verify/resend, JWT rotation, password reset, device sessions |
| **Users** | `/api/v1/users` | Self profile + admin RBAC, activation, soft-delete |
| **Categories** | `/api/v1/categories` | Public catalog categories + admin CRUD |
| **Courses** | `/api/v1/courses` | Versioned Redis cache (`X-Cache: HIT/MISS`), instructor & moderation CRUD |
| **Curriculum** | `/api/v1` | Modules, lessons, transactional reorder, lesson AI summaries |
| **Uploads** | `/api/v1/uploads` | Role-scoped Cloudinary signed upload parameters |
| **Enrollments** | `/api/v1` | Free enroll, student list, instructor roster, lifecycle status |
| **Progress** | `/api/v1` | Course player payload + lesson progress upsert & auto-completion |
| **Attendance** | `/api/v1` | Bulk roster session tracking & per-student attendance rates |
| **Quizzes** | `/api/v1/quizzes` | Quiz/question/option CRUD + timed attempts & auto-grading |
| **Assignments** | `/api/v1/assignments` | Briefs, deadline-aware submissions & updates |
| **Grading** | `/api/v1/grades` | Queues for submissions & written quiz answers, publish flow |
| **Orders & Refunds** | `/api/v1/orders`, `/api/v1/refunds` | Idempotent checkout, history, `Serializable` partial/full refunds |
| **Payment Webhooks** | `/api/v1/webhooks/payments` | Pre-CORS SSLCommerz IPN/return/fail/cancel & bKash callbacks |
| **Certificates** | `/api/v1` | PDFKit generation on completion & public verification lookup |
| **AI Engine** | `/api/v1/ai` | **Rate-limited 20 req/min**: generations, evaluations, learning gaps, recommendations |
| **AI RAG Chat** | `/api/v1/ai/chat` | **Rate-limited 20 req/min**: course-grounded sessions + SSE streaming |
| **Notifications** | `/api/v1/notifications` | Read, mark-all-read, delete (paired with Socket.io) |
| **Analytics** | `/api/v1/analytics` | Role-specific aggregations (`student`, `instructor`, `admin`) |

### RBAC Permission Matrix

| Module | `STUDENT` | `INSTRUCTOR` | `ADMIN` |
| --- | --- | --- | --- |
| **Auth & Sessions** | Own account/sessions | Own account/sessions | Own account/sessions |
| **Users** | Read/Update own | Read/Update own | Full CRUD, Role, Ban |
| **Categories** | Read | Read | Full CRUD |
| **Courses, Modules, Lessons** | Read published/enrolled/preview | Full CRUD on own | Full CRUD on all |
| **Enrollments & Progress** | Free enroll, Read/Update own | Read/Update roster on own | Full oversight |
| **Attendance** | Read own | Full CRUD on own courses | Read all |
| **Quizzes & Assignments** | Read, Attempt/Submit | Full CRUD on own courses | Full CRUD / Audit |
| **Grades** | Read own published | Queue & Grade own courses | Full oversight |
| **Orders, Payments, Refunds** | Create & Read own | Read course earnings | Read all + Issue Refunds |
| **Certificates** | Generate/Read own, Verify | Verify | Verify / Oversight |
| **AI Engine & RAG Chat** | Tutor chat, own gaps/recs | Generate content, review evals | Full oversight & audit |
| **Notifications** | Read/Update/Delete own | Read/Update/Delete own | Read/Update/Delete own |

<details>
<summary><strong>Full Mounted REST Endpoint Reference (Verified Against <code>backend/src/modules/*</code>)</strong></summary>

#### Auth (`/api/v1/auth`)
- `POST /sign-up/email` · `POST /verify-otp` · `POST /resend-otp` · `POST /sign-in/email`
- `POST /refresh-token` · `POST /forgot-password` · `POST /reset-password`
- `POST /sign-out` *(Auth)* · `GET /sessions` *(Auth)* · `DELETE /sessions/:sessionId` *(Auth)*

#### Users (`/api/v1/users`) & Categories (`/api/v1/categories`)
- `GET /users/me` · `PATCH /users/me` *(Auth)*
- `GET /users` · `GET /users/:userId` · `PATCH /users/:userId/role` · `PATCH /users/:userId/status` · `DELETE /users/:userId` *(Admin)*
- `GET /categories` · `GET /categories/:categoryId` *(Public)*
- `POST /categories` · `PATCH /categories/:categoryId` · `DELETE /categories/:categoryId` *(Admin)*

#### Courses (`/api/v1/courses`), Curriculum (`/api/v1`) & Uploads (`/api/v1/uploads`)
- `GET /courses` *(Public, cached)* · `GET /courses/instructor/my` *(Instructor)* · `GET /courses/:slugOrId` *(Optional Auth)*
- `POST /courses` · `PATCH /courses/:courseId` · `PATCH /courses/:courseId/status` · `DELETE /courses/:courseId` *(Instructor/Admin)*
- `POST /courses/:courseId/modules` · `GET /courses/:courseId/modules` · `PATCH /courses/:courseId/modules/reorder` · `PATCH /modules/:moduleId` · `DELETE /modules/:moduleId`
- `POST /modules/:moduleId/lessons` · `PATCH /modules/:moduleId/lessons/reorder` · `GET /lessons/:lessonId` · `PATCH /lessons/:lessonId` · `DELETE /lessons/:lessonId` · `GET /lessons/:lessonId/summary`
- `POST /uploads/sign` *(Auth; role-scoped folders)*

#### Enrollments, Progress & Attendance (`/api/v1`)
- `POST /enrollments/free` *(Student)* · `GET /enrollments/my` *(Student)* · `GET /courses/:courseId/enrollments` *(Instructor/Admin)* · `PATCH /enrollments/:enrollmentId/status` *(Instructor/Admin)* · `DELETE /enrollments/:enrollmentId` *(Student/Admin)*
- `GET /courses/:courseId/learn` *(Enrolled/Owner/Admin)* · `PUT /lessons/:lessonId/progress` *(Student)*
- `POST /courses/:courseId/attendance-sessions` · `GET /courses/:courseId/attendance-sessions` · `GET /attendance-sessions/:sessionId` · `DELETE /attendance-sessions/:sessionId` · `PATCH /attendance-records/:recordId` · `GET /courses/:courseId/attendance/me` *(Student)*

#### Quizzes (`/api/v1/quizzes`), Assignments (`/api/v1/assignments`) & Grading (`/api/v1/grades`)
- `GET /quizzes/lesson/:lessonId` · `GET /quizzes/:quizId` · `POST /quizzes` · `PATCH /quizzes/:quizId` · `DELETE /quizzes/:quizId`
- `POST /quizzes/:quizId/questions` · `PATCH /quizzes/questions/:questionId` · `DELETE /quizzes/questions/:questionId`
- `POST /quizzes/questions/:questionId/options` · `PATCH /quizzes/options/:optionId` · `DELETE /quizzes/options/:optionId`
- `POST /quizzes/attempts/start` *(Student)* · `POST /quizzes/attempts/:attemptId/submit` *(Student)*
- `GET /assignments/lesson/:lessonId` · `GET /assignments/my-submissions` *(Student)* · `GET /assignments/:assignmentId` · `POST /assignments` · `PATCH /assignments/:assignmentId` · `DELETE /assignments/:assignmentId`
- `POST /assignments/:assignmentId/submissions` *(Student)* · `PATCH /assignments/submissions/:submissionId` *(Student)*
- `GET /grades/queue/submissions` · `PATCH /grades/submissions/:submissionId` · `GET /grades/queue/quiz-attempts` · `PATCH /grades/quiz-attempts/:attemptId/questions/:questionId` · `GET /grades/my-grades` *(Student)* · `PATCH /grades/:gradeId/publish`

#### Orders, Webhooks, Refunds & Certificates
- `POST /orders` *(Student, idempotent)* · `GET /orders` *(Admin)* · `GET /orders/my` *(Student)* · `GET /orders/:orderId` *(Student/Admin)*
- `POST /api/v1/webhooks/payments/sslcommerz` · `POST .../sslcommerz/return` · `POST .../sslcommerz/fail` · `POST .../sslcommerz/cancel` · `GET /api/v1/webhooks/payments/bkash` *(Pre-CORS)*
- `POST /api/v1/payments/:paymentId/refunds` *(Admin)* · `GET /api/v1/refunds` *(Admin)*
- `POST /api/v1/courses/:courseId/certificates` *(Student)* · `GET /api/v1/certificates/my` *(Student)* · `GET /api/v1/certificates/verify/:verificationCode` *(Public)*

#### AI Engine (`/api/v1/ai`), RAG Chat (`/api/v1/ai/chat`), Notifications & Analytics
- `POST /ai/generations` · `GET /ai/generations` · `GET /ai/generations/:id` · `DELETE /ai/generations/:id` *(Instructor/Admin)*
- `POST /ai/evaluations` · `GET /ai/evaluations` · `PATCH /ai/evaluations/:id/review` *(Instructor/Admin)* · `GET /ai/evaluations/me` *(Student)* · `GET /ai/evaluations/:id` *(Auth)*
- `POST /ai/learning-gaps/detect` *(Auth)* · `GET /ai/learning-gaps/my` (alias `/me`) · `GET /ai/learning-gaps` · `POST /ai/learning-gaps` · `PATCH /ai/learning-gaps/:id` · `DELETE /ai/learning-gaps/:id`
- `GET /ai/recommendations/my` (alias `/me`) · `GET /ai/recommendations` · `POST /ai/recommendations` · `PATCH /ai/recommendations/:id` (alias `/:id/status`) · `DELETE /ai/recommendations/:id`
- `POST /ai/chat/sessions` · `GET /ai/chat/sessions` · `DELETE /ai/chat/sessions/:sessionId` · `GET /ai/chat/sessions/:sessionId/messages` · `POST /ai/chat/sessions/:sessionId/messages` *(SSE supported, Student)*
- `GET /notifications` · `PATCH /notifications/read-all` · `PATCH /notifications/:id/read` · `DELETE /notifications/:id` *(Auth)*
- `GET /analytics/student` *(Student)* · `GET /analytics/instructor` *(Instructor)* · `GET /analytics/admin` *(Admin)*

</details>

<details>
<summary><strong>Socket.io Events & SSE Streaming Contract</strong></summary>

#### Socket.io Server Events (Room: `user:{userId}`)
Handshake accepts either `Authorization: Bearer <accessToken>` / auth token or the HTTP-only `better-auth.session_token` cookie.

| Event | Trigger | Frontend Action |
| --- | --- | --- |
| `notification:new` | Persisted notification created | Live Sonner toast (50-ID dedup ring) + notification badge refresh |
| `grade:published` | Grade published or AI evaluation approved/overridden | Invalidates student grades, analytics, and insights queries |
| `submission:new` | Student submits assignment / quiz attempt | Invalidates instructor grading queue queries |
| `attendance:updated` | Attendance session created or record marked | Invalidates student/instructor attendance queries |
| `ai:chat:chunk` | Streaming token from AI Tutor generation | Real-time incremental chat rendering |

#### SSE Streaming (`POST /api/v1/ai/chat/sessions/:sessionId/messages`)
Send `Accept: text/event-stream` to receive chunked Server-Sent Events:
- `data: {"type":"token","token":"..."}` — Streamed markdown token chunk
- `data: {"type":"done","data":{...}}` — Final persisted message metadata and cited lesson sources

</details>

---

## Getting Started & Demo Accounts

### Prerequisites

- **Node.js** 20+ and **npm**
- **PostgreSQL** 15+ with the **`pgvector`** extension enabled (e.g., Neon or local Postgres with `pgvector`)
- **Optional (gracefully degraded or feature-scoped):** Redis (fail-open caching/OTP/memory), OpenRouter API key (AI generation, evaluation, RAG chat & embeddings), Cloudinary (media uploads & PDF certificates), SMTP credentials (OTP & reset emails), SSLCommerz / bKash sandbox keys

### Local Setup

#### 1. Clone & Start the Backend (`http://localhost:5000`)

```bash
git clone https://github.com/Team-Derivatives/Scholarly.git
cd Scholarly/backend
npm install
cp .env.example .env
# Edit .env using the code-verified variables table below
```

Generate the Prisma client, apply migrations, seed the database, and start the dev server:

```bash
npm run prisma:generate
npm run prisma:migrate
npm run seed
npm run dev
```

> **Note:** Prisma 7 config lives at `backend/prisma7.config.ts`. If your Prisma CLI version expects an explicit config flag, pass `--config prisma7.config.ts` (e.g., `npx prisma migrate dev --config prisma7.config.ts`).

#### 2. Start the Frontend (`http://localhost:3000`)

In a separate terminal:

```bash
cd Scholarly/frontend
npm install
cp .env.example .env.local
npm run dev
```

Leaving `NEXT_PUBLIC_API_BASE_URL` unset locally routes API calls through the Next.js `/api/v1/:path*` rewrite proxy to `http://localhost:5000`. Set `NEXT_PUBLIC_SOCKET_URL=http://localhost:5000` for real-time Socket.io connections.

### Seeded Demo Accounts

Running `npm run seed` in `backend/` executes an idempotent, deterministic-UUID seed populating **16 users, 6 categories, 16 courses** (with modules, lessons, and summaries), **24 enrollments, 16 orders/payments, 4 refunds, 12 attendance sessions, 12 quizzes, 16 attempts, 12 assignments, 15 submissions, 6 certificates, 18 notifications, 12 AI generations, 12 AI evaluations, 12 learning gaps, 12 recommendations, 10 chat sessions**, and optional `pgvector` embeddings when OpenRouter keys are set. A sample certificate verification code is also printed to stdout.

| Role | Default Email | Default Password | Env Override Keys |
| --- | --- | --- | --- |
| **Admin** | `admin@scholarly.dev` | `Admin@12345` | `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` |
| **Instructor** | `instructor@scholarly.dev` | `Instructor@12345` | `SEED_INSTRUCTOR_EMAIL` / `SEED_INSTRUCTOR_PASSWORD` |
| **Student** | `student@scholarly.dev` | `Student@12345` | `SEED_STUDENT_EMAIL` / `SEED_STUDENT_PASSWORD` |

### Scripts & Testing

| Directory | Command | Description |
| --- | --- | --- |
| `backend/` | `npm run dev` | Start dev API + Socket.io server (`tsx watch src/server.ts`) |
| `backend/` | `npm run build` / `npm start` | Compile TypeScript (`tsc`) / run production build (`dist/src/server.js`) |
| `backend/` | `npm run vercel-build` | Generate Prisma 7 client for Vercel builds |
| `backend/` | `npm run seed` | Run idempotent database seed (+ optional `pgvector` reindexing) |
| `backend/` | `npm test` / `npm run test:watch` | Run Vitest + Supertest suite |
| `frontend/` | `npm run dev` | Start Next.js 16 Turbopack dev server |
| `frontend/` | `npm run build` / `npm start` | Production build and start |
| `frontend/` | `npm run lint` | Run ESLint 10 (`eslint-config-next`) |

**Backend Test Suite (`backend/tests/`):**
- **Unit tests (mocked Prisma/Redis/LLM):** `phase7.test.ts`, `phase8.analytics.test.ts`
- **Integration tests (Supertest against live DB):** `auth.test.ts`, `chat.test.ts` *(requires seeded student + OpenRouter config)*

---

## Environment Variables

> **Heads-up on `backend/.env.example` differences:** Actual backend source code reads **`SMTP_PASS`** and **`SMTP_FROM`** (whereas `.env.example` currently names them `SMTP_PASSWORD` / `EMAIL_SENDER`), and also reads **`BETTER_AUTH_SECRET`**, **`BETTER_AUTH_URL`**, **`GOOGLE_CLIENT_SECRET`**, **`CLIENT_URL`**, **`APP_URL`**, and **`SSL_BASE_URL`**, which are not yet listed in `.env.example`. Always use the code-verified names below.

<details>
<summary><strong>Backend (<code>backend/.env</code>) — Code-Verified Reference</strong></summary>

| Group | Variable | Required | Purpose / Default |
| --- | --- | --- | --- |
| **Core** | `NODE_ENV` | Yes | `development`, `production`, or `test` |
| **Core** | `PORT` | Yes | HTTP & Socket.io listen port (e.g., `5000`) |
| **Database** | `DATABASE_URL` | Yes | PostgreSQL connection string (`pgvector` enabled) |
| **Database** | `DIRECT_URL` | Optional | Direct Postgres URL for Prisma 7 CLI migrations (`prisma7.config.ts`) |
| **Auth** | `ACCESS_TOKEN_SECRET` | Yes | HS256 JWT signing secret (min 32 chars) |
| **Auth** | `BETTER_AUTH_SECRET` | Yes | Better Auth session encryption secret |
| **Auth** | `BETTER_AUTH_URL` | Yes | Public backend base URL for Better Auth |
| **Auth** | `BCRYPT_SALT_ROUNDS` | Optional | Password hashing cost factor (e.g., `12`) |
| **Auth** | `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional | Google OAuth provider credentials |
| **URLs & CORS** | `FRONTEND_URL` | Yes | Single origin or comma-separated allowed origins for CORS & Socket.io |
| **URLs & CORS** | `CLIENT_URL` | For Payments | Frontend redirect origin for `/payments/{success,fail,cancel}` |
| **URLs & CORS** | `APP_URL` | For Payments | Public backend base URL for SSLCommerz IPN & bKash callback URLs |
| **Email (SMTP)** | `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Yes | Required by `mailer.ts` for OTP & password reset emails |
| **Email (SMTP)** | `SMTP_HOST`, `SMTP_PORT` | Optional | Defaults to `smtp.gmail.com` / `465` |
| **Redis** | `REDIS_URL` | Optional | Fail-open when omitted (catalog cache, OTP store, AI chat memory) |
| **OpenRouter AI** | `OPENROUTER_API_KEY` | Optional | Enables AI content generation, evaluations, and RAG chat |
| **OpenRouter AI** | `OPENROUTER_CHAT_MODEL` | Optional | Primary LLM (e.g., `openai/gpt-4o-mini`) |
| **OpenRouter AI** | `OPENROUTER_FALLBACK_CHAT_MODELS` | Optional | Comma-separated fallback model IDs |
| **OpenRouter AI** | `OPENROUTER_EMBEDDING_MODEL` | Optional | Embedding model for `pgvector` (e.g., `openai/text-embedding-3-small`) |
| **Cloudinary** | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Optional | Signed direct uploads & raw PDF certificate storage |
| **SSLCommerz** | `SSL_BASE_URL`, `SSL_STORE_ID`, `SSL_STORE_PASSWORD` | Optional | SSLCommerz v4 checkout & validation API |
| **bKash** | `BKASH_BASE_URL`, `BKASH_USERNAME`, `BKASH_PASSWORD`, `BKASH_APP_KEY`, `BKASH_APP_SECRET` | Optional | bKash Tokenized Checkout API |
| **Seed** | `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_INSTRUCTOR_EMAIL`, `SEED_INSTRUCTOR_PASSWORD`, `SEED_STUDENT_EMAIL`, `SEED_STUDENT_PASSWORD` | Optional | Override default demo seed credentials |

</details>

<details>
<summary><strong>Frontend (<code>frontend/.env.local</code>) — Code-Verified Reference</strong></summary>

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | Optional | Direct backend API base URL. Leave unset locally to use the `/api/v1` rewrite proxy. |
| `BACKEND_INTERNAL_URL` | Production | Server-side rewrite target in `next.config.ts` so `/api/v1/:path*` proxies cleanly in prod. |
| `NEXT_PUBLIC_SOCKET_URL` | Production | Direct backend origin for Socket.io (required in prod; Next.js rewrites do not proxy WebSockets). Defaults to `http://localhost:5000` locally. |
| `NEXT_PUBLIC_DEMO_STUDENT_EMAIL` / `_PASSWORD` | Optional | Override quick-fill demo button on `/login` |
| `NEXT_PUBLIC_DEMO_INSTRUCTOR_EMAIL` / `_PASSWORD` | Optional | Override quick-fill demo button on `/login` |
| `NEXT_PUBLIC_DEMO_ADMIN_EMAIL` / `_PASSWORD` | Optional | Override quick-fill demo button on `/login` |

</details>

---

## Production Deployment

Scholarly is deployed as a **split frontend + backend** setup on Vercel:
- **Frontend:** https://scholarly-frontend-iota.vercel.app/
- **Backend:** https://scholarly-backend.vercel.app/

### Key Production Checklist

1. **Same-Origin API Proxying (`frontend`):** Set `BACKEND_INTERNAL_URL=https://scholarly-backend.vercel.app` so Next.js rewrites `/api/v1/:path*` to the backend and preserves HTTP-only cookies without cross-site issues.
2. **Direct WebSocket Origin (`frontend`):** Next.js `/api/v1` rewrites do **not** proxy WebSockets. Set `NEXT_PUBLIC_SOCKET_URL` directly to your backend origin. *(Note: stateful long-lived Socket.io connections work best on a persistent Node.js host rather than ephemeral serverless invocations.)*
3. **Backend Origins & Callbacks (`backend`):**
   - `FRONTEND_URL` — Include your production frontend origin (supports comma-separated lists) for CORS and Socket.io.
   - `CLIENT_URL` — Production frontend origin for SSLCommerz / bKash payment result redirects.
   - `APP_URL` — Public backend URL registered for payment gateway webhooks (`/api/v1/webhooks/payments/*`).
   - Build command `npm run vercel-build` runs `prisma generate` automatically.
4. **Managed Services Provisioning:**
   - **PostgreSQL + `pgvector`** (e.g., Neon) with migrations applied (`DIRECT_URL` for CLI migrations)
   - **Redis** (optional; fail-open if omitted, strongly recommended for OTP & caching)
   - **Cloudinary** (course thumbnails, lesson assets, and PDF certificates)
   - **OpenRouter** (primary + fallback chat models and embedding model)
   - **SMTP** (`SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`)
   - **SSLCommerz / bKash** merchant credentials with live webhook URLs

---

## Roadmap

- Complete frontend **Google OAuth** wiring (`GoogleProvider` + Better Auth OAuth callback integration)
- Unify frontend and backend **email OTP verification & resend** routes across the auth forms
- Add **Docker Compose** local development stack (PostgreSQL + `pgvector` + Redis) and **GitHub Actions CI/CD** workflows
- Expand automated verification with **Playwright** end-to-end tests covering checkout, course player, grading, and certificate flows
- Add a **Redis Socket.io adapter** to support horizontal multi-instance real-time scaling

---

## Contributors & License

Built by **[Team Derivatives](https://github.com/Team-Derivatives/Scholarly)**:

- **Md. Asif Shahriar Tauhid** ([@asif-shahriar-tauhid](https://github.com/asif-shahriar-tauhid))
- **Md. Abdul Hai Fahim**
- **Md. Sadiq Ibn Mas-Ud**
- **Rehena Begum**
- **Golam Kibria**
- **mdtahsinislam** ([@mdtahsinislam](https://github.com/mdtahsinislam))

### License

No root `LICENSE` file is currently committed to this repository. `backend/package.json` declares `ISC`, and `frontend/package.json` is marked `private: true`. Please contact the repository maintainers before redistributing.
