**Scholarly** প্রজেক্টটির **Backend + Frontend** একসাথে (vertical-slice পদ্ধতিতে) শেষ করার জন্য সম্পূর্ণ ব্যাকলগ নিচে দেওয়া হলো—প্রতিটি মডিউলে আগে `[DB]`/`[BE]`, ঠিক তারপরেই তার সংশ্লিষ্ট `[FE]` (Next.js) UI সাজিয়ে **SCH-01 থেকে SCH-71** পর্যন্ত ascending order-এ মার্জ করা হয়েছে।

---

### Phase 0: Project Setup & Full-Stack Architecture

একই সাথে Express API এবং Next.js client-এর ফাউন্ডেশন রেডি করা।

* **SCH-01 `[BE + FE]` — Repository & Workspace Setup:** Express.js API + Next.js (App Router) client (অথবা monorepo) init করা, TypeScript, ESLint, Prettier, এবং shared Zod validation package/folder setup করা।
* **SCH-02 `[BE + FE]` — Environment & Config Management:** Backend `.env` (`DATABASE_URL`, `REDIS_URL`, `BETTER_AUTH_SECRET`, `CLOUDINARY_*`, `STRIPE/SSLCOMMERZ/BKASH_*`, `GEMINI_API_KEY`, SMTP/Resend credentials) + Frontend `.env.local` (`NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `NEXT_PUBLIC_SOCKET_URL`) এবং startup env validation।
* **SCH-03 `[BE]` — Core Express Utilities:** Standard success/error response envelope helper, global error handler middleware, async wrapper, Winston/Pino logger, CORS (`credentials: true`), এবং Helmet config।
* **SCH-04 `[BE]` — Redis & Rate Limiter Setup:** Redis connection setup (OTP, session cache, AI summary cache, catalog caching) + rate-limiting middleware।
* **SCH-05 `[FE]` — Design System & Layout Shells:** Tailwind CSS / UI kit setup, typography/theme, global Navbar/Footer, Student/Instructor/Admin Dashboard Sidebar layouts, loading skeletons, এবং global error boundary/toast setup।
* **SCH-06 `[FE]` — Typed API Client & State Layer:** Fetch/Axios wrapper (`credentials: "include"`, automatic 401 refresh-token interceptor), data-fetching/cache provider (যেমন TanStack Query), এবং shared Zod form validation helper।

---

### Phase 1: Database Design, Schema & Migrations

দেওয়া পূর্ণ ERD অনুযায়ী সব enum, table, index এবং relation PostgreSQL + Prisma-তে implement করা।

* **SCH-07 `[DB]` — Prisma Init & Enums:** `prisma init` করে ১১টি enum define করা (`user_role`, `course_status`, `enrollment_status`, `order_status`, `payment_status`, `question_type`, `submission_status`, `attendance_status`, `ai_generation_type`, `ai_evaluation_status`, `notification_type`)।
* **SCH-08 `[DB]` — Auth & User Tables:** `users`, `sessions`, `accounts` models + unique indexes (`users.email`, `sessions.token`)।
* **SCH-09 `[DB]` — Course & Curriculum Tables:** `categories`, `courses`, `modules`, `lessons`, `lesson_summaries` models + `courses.slug` unique index।
* **SCH-10 `[DB]` — Enrollment, Progress & Attendance Tables:** `enrollments`, `lesson_progress`, `attendance_sessions`, `attendance_records` + composite unique indexes (`(studentId, courseId)`, `(studentId, lessonId)`, `(attendanceSessionId, studentId)`)।
* **SCH-11 `[DB]` — Quiz, Assignment & Grading Tables:** `quizzes`, `questions`, `question_options`, `quiz_attempts`, `quiz_answers`, `assignments`, `assignment_submissions` (`(assignmentId, studentId)` unique), এবং `grades`।
* **SCH-12 `[DB]` — Commerce & Certificate Tables:** `orders` (`idempotencyKey` unique), `order_items`, `payments` (`transactionId` unique), `refunds`, `certificates` (`verificationCode` unique)।
* **SCH-13 `[DB]` — AI, Chat & Notification Tables:** `ai_generations`, `ai_evaluations`, `learning_gaps`, `recommendations`, `chat_sessions`, `chat_messages`, `notifications`।
* **SCH-14 `[DB]` — First Migration & Seed Script:** `npx prisma migrate dev --name init` run করা, relationships/cascade delete verify করা, এবং `seed.ts` দিয়ে default `ADMIN`, test `INSTRUCTOR`, `STUDENT`, কিছু categories আর demo course seed করা।

---

### Phase 2: Authentication, Sessions & User Management

API security/RBAC বানানোর সাথে সাথেই Auth ও User Management UI শেষ করা।

* **SCH-15 `[BE]` — BetterAuth + Bcrypt Setup:** BetterAuth Prisma adapter connect করা, password hashing, HTTP-only cookie (`better-auth.session_token`), এবং JWT access/refresh token logic setup।
* **SCH-16 `[BE]` — Auth Core Endpoints:** `POST /auth/sign-up/email` (6-digit OTP Redis-এ save + email send), `POST /auth/verify-email-otp`, `POST /auth/sign-in/email`, `POST /auth/sign-out`, `POST /auth/refresh-token`।
* **SCH-17 `[FE]` — Auth Core Pages & Route Guards:** Sign-up page, 6-digit OTP verification page (resend countdown সহ), Login page, এবং role-based Protected Route / middleware redirects।
* **SCH-18 `[BE]` — OAuth & Password Recovery:** `POST /auth/google` (Google ID token verify + `accounts` upsert), `POST /auth/forgot-password` (OTP/token Redis-এ), `POST /auth/reset-password` (password update + সব sessions revoke)।
* **SCH-19 `[FE]` — Google Login & Password Recovery UI:** Google Sign-In button integration, Forgot Password page, এবং Reset Password page।
* **SCH-20 `[BE]` — Session Management & RBAC Middleware:** `GET /auth/sessions`, `DELETE /auth/sessions/:sessionId`, `requireAuth` middleware, এবং `requireRole("ADMIN" | "INSTRUCTOR" | "STUDENT")` guard।
* **SCH-21 `[BE]` — Users Module (`/users`):** `GET/PATCH /users/me`, `GET /users` (paginated + filtered), `GET /users/:userId`, `PATCH /users/:userId/role`, `PATCH /users/:userId/status`, `DELETE /users/:userId`।
* **SCH-22 `[FE]` — Profile, Sessions & Admin Users UI:** Profile settings page (avatar upload SCH-24 এ plug-in হবে), Active Sessions list/revoke UI, এবং Admin Dashboard-এ User list, role change ও active/inactive status toggle table।

---

### Phase 3: Media Upload, Categories, Course Authoring & Public Marketplace

Instructor course বানাবে, Admin moderate করবে, এবং Public visitor কোর্স দেখতে পারবে।

* **SCH-23 `[BE]` — Cloudinary Signed Upload:** `POST /uploads/sign` endpoint (videos, thumbnails, assignment files, avatars)।
* **SCH-24 `[FE]` — Reusable Signed Media Uploader Component:** Direct-to-Cloudinary uploader hook ও component (progress bar + preview); Profile Avatar upload-এ (`SCH-22`) এখানেই connect করা।
* **SCH-25 `[BE]` — Categories CRUD (`/categories`):** Admin create/update/delete + Public list/get।
* **SCH-26 `[FE]` — Admin Categories Management UI:** Admin Dashboard-এ Category list, create/edit/delete modal।
* **SCH-27 `[BE]` — Courses CRUD (`/courses`):** Create (`DRAFT` + auto `slug`), Public list (Redis cache 5m), Instructor my courses, Details by `slugOrId`, Update (cache invalidation), Status transition (`DRAFT` → `PUBLISHED` → `ARCHIVED`), Delete/Archive।
* **SCH-28 `[BE]` — Modules & Lessons CRUD:** Create/read/update/delete + batch transaction reorder endpoints (`/modules/reorder`, `/lessons/reorder`) এবং `GET /lessons/:lessonId/summary`।
* **SCH-29 `[FE]` — Instructor Course Builder UI:** Instructor My Courses list, Course create/edit form (thumbnail upload, category, price), drag-and-drop Modules & Lessons builder (reorder API সহ), video/content editor, এবং publish/archive toggle।
* **SCH-30 `[FE]` — Public Marketplace & Course Details UI:** Home page, Course Catalog (search, category/price filter, pagination), এবং Course Details page (curriculum preview, instructor card — Free Enroll `SCH-33` ও Buy Now `SCH-48` এ wire হবে)।
* **SCH-31 `[FE]` — Admin Course Moderation UI:** Admin Dashboard-এ সব কোর্সের table, filter, এবং status moderation (`PUBLISHED` / `ARCHIVED`) controls।

---

### Phase 4: Enrollments, Course Player, Progress & Attendance

Student এনরোল করে ভিডিও দেখবে, প্রগ্রেস সেভ হবে, এবং লাইভ ক্লাসের Attendance ট্র্যাক হবে।

* **SCH-32 `[BE]` — Free Enrollment & Roster:** `POST /enrollments/free`, `GET /enrollments/my`, `GET /courses/:courseId/enrollments`, `PATCH /enrollments/:enrollmentId/status`, `DELETE /enrollments/:enrollmentId`।
* **SCH-33 `[FE]` — Free Enroll Flow, My Courses & Roster UI:** Course Details page-এ Free Enroll action wire করা, Student Dashboard-এ My Courses grid (progress/status সহ), এবং Instructor Dashboard-এ Enrolled Students roster।
* **SCH-34 `[BE]` — Course Player & Lesson Progress:** `GET /courses/:courseId/learn` (curriculum tree + `lesson_progress`) এবং `PUT /lessons/:lessonId/progress` (upsert + auto course completion check)।
* **SCH-35 `[FE]` — Student Course Player UI (Core):** Video player + lesson content viewer + collapsible module/lesson sidebar + completion toggle + overall progress bar। *(AI Lesson Summary `SCH-54` এবং AI Tutor Chat `SCH-60` এ এই player-এই যুক্ত হবে।)*
* **SCH-36 `[BE]` — Attendance Management:** `POST/GET /courses/:courseId/attendance-sessions` (bulk insert records), `GET /attendance-sessions/:sessionId`, `GET /courses/:courseId/attendance/me`, `PATCH /attendance-records/:recordId`, `DELETE /attendance-sessions/:sessionId`।
* **SCH-37 `[FE]` — Instructor Attendance Sheet & Student Attendance UI:** Instructor Dashboard-এ session create ও bulk `PRESENT` / `ABSENT` / `LATE` marking sheet + Student Dashboard-এ course-wise attendance history ও percentage view।

---

### Phase 5: Quizzes, Assignments & Grading Engine

Manual এবং Auto-grading পুরো workflow একসাথে BE + FE শেষ করা।

* **SCH-38 `[BE]` — Quiz & Question Builder:** Quiz CRUD, Questions CRUD (transaction-এ `question_options` সহ), Options CRUD (`GET /quizzes/:quizId`-এ student-এর কাছ থেকে `isCorrect` hide রাখা)।
* **SCH-39 `[FE]` — Instructor Quiz Builder UI:** Lesson-linked Quiz form (total/passing marks, time limit) + dynamic Question/Options editor (`MCQ`, `TRUE_FALSE`, `SHORT_ANSWER`, `LONG_ANSWER`)।
* **SCH-40 `[BE]` — Quiz Attempt & Auto-Grader:** `POST /quizzes/:quizId/attempts`, `POST /quiz-attempts/:attemptId/submit` (`MCQ`/`TRUE_FALSE` auto-grade, `SHORT`/`LONG` queue for AI/human), `GET /quiz-attempts/:attemptId`।
* **SCH-41 `[FE]` — Student Quiz Runner & Result UI:** Countdown timer, question navigator, submit confirmation, এবং auto-graded result + pending manual review badge view।
* **SCH-42 `[BE]` — Assignments & Submissions:** Assignment CRUD, `POST /assignments/:assignmentId/submissions` (deadline check করে `SUBMITTED` vs `LATE`), list ও single submission read।
* **SCH-43 `[FE]` — Assignment Builder & Student Upload UI:** Instructor assignment creation form + Course Player/Student Dashboard-এ assignment brief, deadline badge, text এবং Cloudinary file submission upload।
* **SCH-44 `[BE]` — Grading Queue & Final Grades:** `GET /grades/queue`, `POST /grades` (attempt `isGraded` / submission `GRADED` update + notification record create), `PATCH /grades/:gradeId`, `GET /grades/my`, `GET /grades/:gradeId`।
* **SCH-45 `[FE]` — Instructor Grading Queue & Student Grades UI:** Instructor grading queue (quiz short/long answers + assignment submissions review, marks, feedback, publish toggle) এবং Student Grades table ও feedback drawer। *(AI Evaluation review/override panel `SCH-56` এ এতে যুক্ত হবে।)*

---

### Phase 6: Orders, Payments, Refunds & Certificates

Monetization, webhook processing এবং verifiable certificate system।

* **SCH-46 `[BE]` — Order Checkout:** `POST /orders` (`idempotencyKey` check করে `orders`, `order_items`, `payments` transaction-এ create + gateway URL return)।
* **SCH-47 `[BE]` — Payment Webhook Handler:** `POST /webhooks/payments/:gateway` (signature verify, `payments` → `SUCCESS`, `orders` → `PAID`, auto `enrollments` → `ACTIVE`)।
* **SCH-48 `[FE]` — Paid Checkout & Payment Status Pages UI:** Course Details "Buy Now" button → Checkout summary page (client-side `idempotencyKey`) → gateway redirect ও `/payments/success`, `/payments/fail`, `/payments/cancel` callback pages।
* **SCH-49 `[BE]` — Refunds & Order History:** `GET /orders/my`, `GET /orders/:orderId`, `POST /payments/:paymentId/refunds` (admin), `GET /refunds`।
* **SCH-50 `[FE]` — Student Orders & Admin Orders/Refunds UI:** Student Dashboard-এ Order/Payment history + Admin Dashboard-এ all orders table, status filter, এবং Refund action modal।
* **SCH-51 `[BE]` — Certificates Generation & Verification:** `POST /courses/:courseId/certificates` (`COMPLETED` check + PDF/URL + unique `verificationCode`), `GET /certificates/my`, `GET /certificates/verify/:verificationCode`।
* **SCH-52 `[FE]` — Student Certificates & Public Verify Page UI:** Student Dashboard-এ certificate claim/preview/download + Public `/verify/[verificationCode]` verification page।

---

### Phase 7: AI Engine, Tutor Chat & Realtime Notifications

LLM features, human-in-the-loop grading review এবং Socket.io/SSE live updates।

* **SCH-53 `[BE]` — AI Content Generation:** `POST /ai/generations` (`SUMMARY`, `QUIZ`, `QUESTION`) + Zod output validation + Redis cache (`lesson_summaries` save)।
* **SCH-54 `[FE]` — Instructor AI Generator & Student Summary UI:** Instructor Course/Quiz Builder-এ AI Summary/Quiz/Question generator modal + Course Player (`SCH-35`) এ Lesson Summary tab connect করা (`GET /lessons/:lessonId/summary`)।
* **SCH-55 `[BE]` — AI Subjective Evaluation & Review:** `POST /ai/evaluations` (`PENDING` draft score/feedback), `GET /ai/evaluations`, `PATCH /ai/evaluations/:evaluationId/review` (`APPROVED`, `REJECTED`, `OVERRIDDEN` → `grades` table sync)।
* **SCH-56 `[FE]` — Instructor AI Evaluation Review UI:** Existing Grading Queue (`SCH-45`) upgrade করে AI suggested score/feedback display ও `Approve` / `Reject` / `Override` workflow যুক্ত করা।
* **SCH-57 `[BE]` — Learning Gaps & Recommendations:** Quiz/grade data থেকে `learning_gaps` detect করা, `GET /ai/learning-gaps/my`, `GET /ai/recommendations/my`, `PATCH /ai/recommendations/:recId`।
* **SCH-58 `[FE]` — Student Learning Gaps & Recommendations UI:** Student Dashboard-এ weak topics mastery view + personalized study recommendations checklist (mark completed)।
* **SCH-59 `[BE]` — AI Tutor Chat (Streaming):** `chat_sessions` & `chat_messages` CRUD + Socket.io/SSE streaming endpoint (`POST /ai/chat/sessions/:sessionId/messages`)।
* **SCH-60 `[FE]` — Course Player AI Tutor Chat UI:** Course Player (`SCH-35`) এ collapsible AI Tutor chat panel, session history switcher, এবং real-time streaming markdown response renderer।
* **SCH-61 `[BE]` — Notifications & Socket.io Events:** `notifications` CRUD (`GET`, read, read-all, delete) + Realtime emit (`submission:new`, `grade:published`, `attendance:updated`, `ai:chat:chunk`)।
* **SCH-62 `[FE]` — Realtime Notification Bell & Toasts UI:** Global Socket.io client provider + Navbar notification bell (unread count badge, dropdown list, mark read/read-all/delete, live toast notifications)।

---

### Phase 8: Analytics & Role-Based Dashboards

Recharts-এর জন্য aggregated endpoint এবং তার সাথে সাথেই dashboard overview UI।

* **SCH-63 `[BE]` — Student Analytics API:** `GET /analytics/student` (progress, quiz score trends, weak topics)।
* **SCH-64 `[FE]` — Student Dashboard Overview UI:** Recharts দিয়ে course progress cards, quiz score trend chart, weak topics snapshot, এবং upcoming assignment deadlines।
* **SCH-65 `[BE]` — Instructor Analytics API:** `GET /analytics/instructor` (course revenue, enrollments, grading queue count, attendance rate)।
* **SCH-66 `[FE]` — Instructor Dashboard Overview UI:** Revenue ও enrollment trend charts, pending grading queue shortcut card, এবং course-wise attendance rate breakdown।
* **SCH-67 `[BE]` — Admin Analytics API:** `GET /analytics/admin` (total GMV, refunds, active users, published courses)।
* **SCH-68 `[FE]` — Admin Platform Analytics Overview UI:** Total GMV বনাম refunds chart, active user growth, published courses KPI, এবং platform health overview।

---

### Phase 9: Testing, Security & Production Deployment

End-to-end verification থেকে live production release।

* **SCH-69 `[BE + FE]` — API, Webhook & E2E Flow Tests:** Postman/automated API tests (happy path + `401`, `403`, `409`, `429`), payment webhook idempotency double-check, এবং মূল full-stack flow test (Sign-up → Enroll/Pay → Learn → Quiz → Grade → Certificate)।
* **SCH-70 `[BE + FE]` — Security & Performance Audit:** Zod validation coverage, SQL/XSS checks, Redis TTL tuning, DB indexes verification, `isCorrect`/`password` field leak check, এবং Next.js bundle/image/rendering optimization।
* **SCH-71 `[BE + FE]` — Production Deployment & Monitoring:** Managed PostgreSQL + Redis, Backend API deploy, Frontend Next.js deploy, custom domain + HTTPS, production CORS/SameSite cookie config, live payment webhook URL setup, এবং error monitoring (Sentry/logs)।