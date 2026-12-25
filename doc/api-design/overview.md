# Scholarly — Full REST API Design Specification (DB-Aligned)

**Base URL:** `[https://api.scholarly.edu/api/v1](https://api.scholarly.edu/api/v1)`

**Content-Type:** `application/json`

**Authentication:** HTTP-only Session Cookie (`better-auth.session_token`) or `Authorization: Bearer <accessToken>`

**Validation:** Shared TypeScript + Zod schemas matching every database table & enum

---

## 1. Global Conventions

### 1.1 Standard Success Envelope

```json
{
  "success": true,
  "message": "Resource retrieved successfully",
  "data": {},
  "meta": {
    "page": 1,
    "limit": 12,
    "total": 48,
    "totalPages": 4
  }
}

```

### 1.2 Standard Error Envelope

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request payload",
    "details": [{ "field": "price", "issue": "Must be a non-negative number" }]
  }
}

```

### 1.3 Common Status Codes & Query Params

* **Status Codes:** `200 OK`, `201 Created`, `202 Accepted` (async AI/stream), `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`, `429 Too Many Requests`
* **Query Params:** `?page=1&limit=12&sortBy=createdAt&sortOrder=desc&search=typescript`

---

## 2. Module-by-Module REST API Reference

### 2.1 Authentication (`/auth`)

*Tables: `users`, `sessions`, `accounts*`

| CRUD | Method | Endpoint | Access | Request Body | Behavior / Response |
| --- | --- | --- | --- | --- | --- |
| **Create** | `POST` | `/auth/sign-up/email` | Public | `{ name, email, password, role? }` | Creates `users` row (`emailVerified: false`), hashes password, sends 6-digit OTP via Redis (`201`) |
| **Create** | `POST` | `/auth/verify-email-otp` | Public | `{ email, otp }` | Verifies OTP, sets `users.emailVerified = true`, creates `sessions` row & tokens (`200`) |
| **Create** | `POST` | `/auth/sign-in/email` | Public | `{ email, password }` | Verifies password & `isActive`, creates `sessions` row (`ipAddress`, `userAgent`), sets cookie (`200`) |
| **Delete** | `POST` | `/auth/sign-out` | Auth | — | Deletes active `sessions` row in DB & Redis; clears cookie (`200`) |
| **Create** | `POST` | `/auth/refresh-token` | Public (Cookie/Token) | `{ refreshToken? }` | Rotates token pair in `sessions` / `accounts` & issues new `accessToken` (`200`) |
| **Create** | `POST` | `/auth/google` | Public | `{ idToken }` | Verifies Google OAuth; upserts `users` + `accounts` (`providerId: "google"`) & creates session (`200`) |
| **Create** | `POST` | `/auth/forgot-password` | Public | `{ email }` | Stores reset token/OTP in Redis and sends reset email (`200`) |
| **Update** | `POST` | `/auth/reset-password` | Public | `{ email, token, newPassword }` | Updates `users.password` and revokes all active `sessions` (`200`) |
| **Read** | `GET` | `/auth/sessions` | Auth | — | Lists current user's active `sessions` (device/IP history) (`200`) |
| **Delete** | `DELETE` | `/auth/sessions/:sessionId` | Auth (Owner) | — | Revokes a specific session/device (`200`) |

---

### 2.2 Users (`/users`)

*Tables: `users*`

| CRUD | Method | Endpoint | Access | Request Body / Query | Behavior / Response |
| --- | --- | --- | --- | --- | --- |
| **Read** | `GET` | `/users/me` | Auth | — | Returns own profile (excludes `password`) (`200`) |
| **Update** | `PATCH` | `/users/me` | Auth | `{ name?, image? }` | Updates own profile fields (`200`) |
| **Read** | `GET` | `/users` | `ADMIN` | `?role=&isActive=&search=&page=&limit=` | Paginated list of platform users (`200`) |
| **Read** | `GET` | `/users/:userId` | `ADMIN` | — | Detailed user record + enrollment/order counts (`200`) |
| **Update** | `PATCH` | `/users/:userId/role` | `ADMIN` | `{ role: "ADMIN" | "INSTRUCTOR" | "STUDENT" }` | Updates `users.role` (`200`) |
| **Update** | `PATCH` | `/users/:userId/status` | `ADMIN` | `{ isActive: boolean }` | Activates or bans/deactivates user (`200`) |
| **Delete** | `DELETE` | `/users/:userId` | `ADMIN` | — | Soft-deletes user (`isActive: false`) & revokes sessions (`200`) |

---

### 2.3 Categories (`/categories`)

*Tables: `categories`*

| CRUD | Method | Endpoint | Access | Request Body / Query | Behavior / Response |
| --- | --- | --- | --- | --- | --- |
| **Create** | `POST` | `/categories` | `ADMIN` | `{ name (2-150), description? }` | Rejects case-insensitive duplicate `name` (`409`); creates category (`201`) |
| **Read** | `GET` | `/categories` | Public | `?search=` | Case-insensitive search on `name`, ordered by `name` asc, includes `PUBLISHED` course count (`200`) |
| **Read** | `GET` | `/categories/:categoryId` | Public | — | Validates UUID (`400`); returns category with `PUBLISHED` course count (`200`, `404` if missing) |
| **Update** | `PATCH` | `/categories/:categoryId` | `ADMIN` | `{ name?, description? }` (≥ 1 field) | Updates metadata (`200`, `404` if missing, `409` on duplicate `name`); invalidates course list cache |
| **Delete** | `DELETE` | `/categories/:categoryId` | `ADMIN` | — | Deletes category (`404` if missing; sets linked `courses.categoryId` to `null` via `ON DELETE SET NULL`); invalidates course list cache (`200`) |

---

### 2.4 Courses (`/courses`)

*Tables: `courses` | Enum: `course_status` (`DRAFT`, `PUBLISHED`, `ARCHIVED`)*

| CRUD | Method | Endpoint | Access | Request Body / Query | Behavior / Response |
| --- | --- | --- | --- | --- | --- |
| **Create** | `POST` | `/courses` | `INSTRUCTOR`, `ADMIN` | `{ title (3-200), categoryId?, description?, thumbnail? (URL), price? (>= 0, default 0), learningOutcomes? (1-200 chars each, max 20) }` | `instructorId` from user; validates `categoryId` (`404`); unique `slug` (`-2`, `-3`... + retry, fallback `"course"`); `DRAFT`; invalidates list cache (`201`) |
| **Read** | `GET` | `/courses` | Public | `?categoryId=&minPrice=&maxPrice=&search=&sortBy=createdAt&sortOrder=desc&page=1&limit=12` (max `50`; `sortBy`: `createdAt|price|title|popularity`) | `PUBLISHED` only, `minPrice > maxPrice` → `400`; includes `instructor.image`, `_count.modules`, `_count.enrollments` (`ACTIVE`/`COMPLETED`), `lessonsCount` (published), `totalDuration` (seconds); fail-open versioned Redis cache (`120s` TTL) + `X-Cache: HIT|MISS`; `meta` pagination (`200`) |
| **Read** | `GET` | `/courses/instructor/my` | `INSTRUCTOR` | `?status=&categoryId=&search=&page=1&limit=10` (max `50`) | Lists owner's courses with `category`, `_count.modules`, `_count.enrollments` (`ACTIVE`/`COMPLETED`), `lessonsCount` (all lessons), `grossRevenue` (sum of `order_items.price` where order has `SUCCESS` payment), & `meta` (`200`) |
| **Read** | `GET` | `/courses/:slugOrId` | Public (`optionalAuth`) / Owner / `ADMIN` | — | UUID → `id` else `slug`; owner/`ADMIN` sees any status + all modules & lessons (`isPublished`, `isPreview`); others see `PUBLISHED` only (`404` otherwise) + published outline (`id, title, duration, orderIndex, isPreview`, `videoUrl` only if `isPreview`); includes `learningOutcomes`, `_count.enrollments`, & `instructor` (`id, name, image, headline, bio, coursesCount, studentsCount`) (`200`) |
| **Update** | `PATCH` | `/courses/:courseId` | Owner / `ADMIN` | `{ title?, categoryId?, description?, thumbnail?, price?, learningOutcomes? }` (≥ 1 field; `learningOutcomes`: 1-200 chars, max 20) | Updates course details without changing `slug`; invalidates course list cache (`200`) |
| **Update** | `PATCH` | `/courses/:courseId/status` | Owner / `ADMIN` | `{ status: "DRAFT" | "PUBLISHED" | "ARCHIVED" }` | Allowed: `DRAFT→PUBLISHED`, `PUBLISHED→ARCHIVED`, `ARCHIVED→PUBLISHED`, `PUBLISHED→DRAFT` (`400` otherwise). Publishing requires ≥ 1 module with ≥ 1 published lesson (`400`); invalidates list cache (`200`) |
| **Delete** | `DELETE` | `/courses/:courseId` | Owner / `ADMIN` | — | Permanently deletes `DRAFT` course with 0 enrollments (cascades modules/lessons); otherwise sets status to `ARCHIVED`; invalidates list cache (`200`) |

---

### 2.5 Curriculum: Modules, Lessons & Summaries

*Tables: `modules`, `lessons`, `lesson_summaries`*

| CRUD | Method | Endpoint | Access | Request Body / Query | Behavior / Response |
| --- | --- | --- | --- | --- | --- |
| **Create** | `POST` | `/courses/:courseId/modules` | Owner / `ADMIN` | `{ title (2-200), description?, orderIndex? }` | Adds module (`orderIndex` defaults to max + 1) (`201`) |
| **Read** | `GET` | `/courses/:courseId/modules` | Public (`optionalAuth`) / Owner / `ADMIN` | — | Owner/`ADMIN` sees all modules & lessons (even on non-`PUBLISHED` courses); others get published lesson outline (`id, title, duration, orderIndex, isPreview`, plus `videoUrl` only if `isPreview`) on `PUBLISHED` courses only (`404` otherwise) (`200`) |
| **Update** | `PATCH` | `/modules/:moduleId` | Owner / `ADMIN` | `{ title?, description?, orderIndex? }` (≥ 1 field) | Updates module (`200`) |
| **Update** | `PATCH` | `/courses/:courseId/modules/reorder` | Owner / `ADMIN` | `{ items: [{ id, orderIndex }] }` (non-empty, unique IDs) | Verifies all IDs belong to `courseId` (`400`); batch-updates `orderIndex` in `prisma.$transaction` (`200`) |
| **Delete** | `DELETE` | `/modules/:moduleId` | Owner / `ADMIN` | — | Deletes module, cascades child lessons (`onDelete: Cascade`), & invalidates course list cache (`200`) |
| **Create** | `POST` | `/modules/:moduleId/lessons` | Owner / `ADMIN` | `{ title (2-200), content?, videoUrl? (URL), duration? (int >= 0, seconds), orderIndex?, isPublished?, isPreview? (default false) }` | Creates lesson (`orderIndex` defaults to max + 1) & invalidates course list cache (`201`) |
| **Read** | `GET` | `/lessons/:lessonId` | Enrolled / Preview / Owner / `ADMIN` | — | Non-enrolled logged-in user allowed if `isPreview` & `isPublished` & course `PUBLISHED`; otherwise requires `ACTIVE`/`COMPLETED` enrollment (`403`; `404` if missing); returns full lesson & latest `summary` or `null` (`200`) |
| **Update** | `PATCH` | `/lessons/:lessonId` | Owner / `ADMIN` | `{ title?, content?, videoUrl?, duration? (seconds), isPublished?, isPreview? }` (≥ 1 field) | Updates lesson & invalidates course list cache (`200`) |
| **Update** | `PATCH` | `/modules/:moduleId/lessons/reorder` | Owner / `ADMIN` | `{ items: [{ id, orderIndex }] }` (non-empty, unique IDs) | Verifies all IDs belong to `moduleId` (`400`); batch-updates `orderIndex` in `prisma.$transaction` (`200`) |
| **Delete** | `DELETE` | `/lessons/:lessonId` | Owner / `ADMIN` | — | Deletes lesson & invalidates course list cache (`200`) |
| **Read** | `GET` | `/lessons/:lessonId/summary` | Enrolled / Preview / Owner / `ADMIN` | — | Same access as `GET /lessons/:lessonId`; returns latest `lesson_summaries` (`404` if none exists) (`200`) |
| **Create** | `POST` | `/uploads/sign` | Auth | `{ folder, resourceType }` | `resourceType`: `image|video|raw`; `folder`: `course-thumbnails|lesson-videos|lesson-files|avatars` (`avatars` any role; others `INSTRUCTOR`/`ADMIN` only, else `403`); prefixes `scholarly/`; returns `{ cloudName, apiKey, timestamp, signature, folder, resourceType, uploadUrl }` (`200`) |

---

### 2.6 Enrollments & Learning Progress

*Tables: `enrollments`, `lesson_progress` | Enum: `enrollment_status` (`PENDING`, `ACTIVE`, `COMPLETED`, `CANCELLED`)*

| CRUD | Method | Endpoint | Access | Request Body / Query | Behavior / Response |
| --- | --- | --- | --- | --- | --- |
| **Create** | `POST` | `/enrollments/free` | `STUDENT` | `{ courseId (uuid) }` | Course must exist (`404`), be `PUBLISHED` & `price: 0` (`400` otherwise). `409` if already `ACTIVE`/`COMPLETED`; reactivates `CANCELLED`/`PENDING` to `ACTIVE` (`completedAt: null`) or creates `ACTIVE`; invalidates course list cache (`201`) |
| **Read** | `GET` | `/enrollments/my` | `STUDENT` | `?status=PENDING|ACTIVE|COMPLETED|CANCELLED` | Lists student's enrollments (newest first) with `isPaid`, `course { id, title, slug, thumbnail, price, instructor { id, name } }`, & `progress { completedLessons, totalLessons, progressPercentage }` (published lessons only) (`200`) |
| **Read** | `GET` | `/courses/:courseId/enrollments` | Owner / `ADMIN` | `?status=&search=&page=1&limit=20` (max `50`) | `search` on student `name`/`email`; returns `student { id, name, email, image }`, `status`, `isPaid`, `enrolledAt`, `completedAt`, `progress`, & `meta` (`200`) |
| **Update** | `PATCH` | `/enrollments/:enrollmentId/status` | Owner / `ADMIN` | `{ status: "ACTIVE" | "COMPLETED" | "CANCELLED" }` | Sets `completedAt` to now on `COMPLETED`, `null` on `ACTIVE`/`CANCELLED`; if `status: "CANCELLED"` and enrollment is paid (`PAID` order item exists), non-`ADMIN` (course owner) gets `400` (`ADMIN` allowed with non-refunded note); invalidates course list cache (`200`) |
| **Read** | `GET` | `/courses/:courseId/learn` | Enrolled (`ACTIVE`/`COMPLETED`) / Owner / `ADMIN` | — | `404` if course missing, `403` otherwise; returns `course { id, title, slug }`, `modules` with published `lessons` (`id, title, duration, orderIndex, isPreview, progress`) & `summary { totalLessons, completedLessons, progressPercentage, resumeLessonId }` (`200`) |
| **Update** | `PUT` | `/lessons/:lessonId/progress` | Enrolled `STUDENT` (`ACTIVE`/`COMPLETED`) | `{ progressPercentage (0-100), isCompleted? }` | Published lesson required (`404` otherwise, `403` if not enrolled). Upserts `lesson_progress` & `lastWatchedAt`; `100%` or `isCompleted: true` marks completed (keeps `completedAt` & `100%` unless `isCompleted: false`); syncs `Enrollment` `ACTIVE`↔`COMPLETED` in transaction; returns progress + `{ totalLessons, completedLessons, progressPercentage, courseCompleted }` (`200`) |
| **Delete** | `DELETE` | `/enrollments/:enrollmentId` | Student (Owner) / `ADMIN` | — | Soft-cancels (`status: "CANCELLED"`); returns `200` if already `CANCELLED`. Paid enrollments (`PAID` order item exists) can only be cancelled by `ADMIN` (with non-refunded note); students get `400` `"Paid enrollments can only be cancelled through an admin refund"`; invalidates course list cache (`200`) |

---

### 2.7 Attendance Management (`/attendance`)

*Tables: `attendance_sessions`, `attendance_records` | Enum: `attendance_status` (`PRESENT`, `ABSENT`, `LATE`)*

| CRUD | Method | Endpoint | Access | Request Body / Query | Behavior / Response |
| --- | --- | --- | --- | --- | --- |
| **Create** | `POST` | `/courses/:courseId/attendance-sessions` | Course `INSTRUCTOR` only | `{ lessonId? (uuid), title? (max 255), sessionDate (ISO), records?: [{ studentId, status }] }` | `lessonId` must belong to `courseId` (`400`); unique `studentId`s with `ACTIVE`/`COMPLETED` enrollment (`400` listing invalid IDs). Creates session + full roster in `prisma.$transaction` (omitted enrolled students default to `ABSENT`) (`201`) |
| **Read** | `GET` | `/courses/:courseId/attendance-sessions` | Course `INSTRUCTOR` / `ADMIN` | `?from=&to=&lessonId=&page=1&limit=20` (max `100`) | Newest `sessionDate` first; returns `{ sessions, studentSummary }` & `meta`. Each session has `lesson` & `counts { present, late, absent, total }`; `studentSummary` has `attendanceRate = (PRESENT + LATE) / total * 100` (1 decimal, `0` if `total = 0`) (`200`) |
| **Read** | `GET` | `/attendance-sessions/:sessionId` | Course `INSTRUCTOR` / `ADMIN` | — | Returns session with `lesson` & `records` (`student { id, name, email, image }`) ordered by student `name` asc (`200`) |
| **Read** | `GET` | `/courses/:courseId/attendance/me` | Enrolled `STUDENT` (`ACTIVE`/`COMPLETED`) | — | `404` if course missing, `403` if not enrolled; returns `records` (newest session first with `session` & `lesson`) & `summary { present, late, absent, total, attendanceRate }` (`200`) |
| **Update** | `PATCH` | `/attendance-records/:recordId` | Course `INSTRUCTOR` only | `{ status: "PRESENT" | "ABSENT" | "LATE" }` | Updates `status` and sets `markedAt` to now (`200`) |
| **Delete** | `DELETE` | `/attendance-sessions/:sessionId` | Course `INSTRUCTOR` only | — | Deletes session and cascades child `attendance_records` (`onDelete: Cascade`) (`200`) |

---

### 2.8 Quizzes, Questions, Options & Attempts

*Tables: `quizzes`, `questions`, `question_options`, `quiz_attempts`, `quiz_answers` | Enum: `question_type` (`MCQ`, `TRUE_FALSE`, `SHORT_ANSWER`, `LONG_ANSWER`)*

| CRUD | Method | Endpoint | Access | Request Body / Query | Behavior / Response |
| --- | --- | --- | --- | --- | --- |
| **Create** | `POST` | `/lessons/:lessonId/quizzes` | Owner | `{ title, description?, totalMarks?, passingMarks?, timeLimit? }` | Creates quiz (`201`) |
| **Read** | `GET` | `/lessons/:lessonId/quizzes` | Enrolled / Owner | — | Lists quizzes for a lesson (`200`) |
| **Read** | `GET` | `/quizzes/:quizId` | Enrolled / Owner | — | Returns quiz, questions & options (strips `isCorrect` for students) (`200`) |
| **Update** | `PATCH` | `/quizzes/:quizId` | Owner | `{ title?, description?, totalMarks?, passingMarks?, timeLimit? }` | Updates quiz settings (`200`) |
| **Delete** | `DELETE` | `/quizzes/:quizId` | Owner | — | Deletes quiz (`200`) |
| **Create** | `POST` | `/quizzes/:quizId/questions` | Owner | `{ questionText, questionType, marks, orderIndex?, options?: [{ optionText, isCorrect }] }` | Creates `questions` + optional `question_options` in transaction (`201`) |
| **Update** | `PATCH` | `/questions/:questionId` | Owner | `{ questionText?, questionType?, marks?, orderIndex? }` | Updates question (`200`) |
| **Delete** | `DELETE` | `/questions/:questionId` | Owner | — | Deletes question (`200`) |
| **Create** | `POST` | `/questions/:questionId/options` | Owner | `{ optionText, isCorrect }` | Adds option to MCQ/True-False question (`201`) |
| **Update** | `PATCH` | `/question-options/:optionId` | Owner | `{ optionText?, isCorrect? }` | Updates option (`200`) |
| **Delete** | `DELETE` | `/question-options/:optionId` | Owner | — | Removes option (`200`) |
| **Create** | `POST` | `/quizzes/:quizId/attempts` | Enrolled | — | Starts a `quiz_attempts` row (`startedAt`) (`201`) |
| **Create** | `POST` | `/quiz-attempts/:attemptId/submit` | Enrolled (Owner) | `{ answers: [{ questionId, selectedOptionId?, answerText? }] }` | Saves `quiz_answers`, auto-grades `MCQ`/`TRUE_FALSE`, queues `SHORT_ANSWER`/`LONG_ANSWER` for AI/human grading (`200`) |
| **Read** | `GET` | `/quiz-attempts/:attemptId` | Student / Owner | — | Returns attempt score, answers & `isGraded` status (`200`) |

---

### 2.9 Assignments & Submissions

*Tables: `assignments`, `assignment_submissions` | Enum: `submission_status` (`SUBMITTED`, `LATE`, `GRADED`)*

| CRUD | Method | Endpoint | Access | Request Body / Query | Behavior / Response |
| --- | --- | --- | --- | --- | --- |
| **Create** | `POST` | `/lessons/:lessonId/assignments` | Owner | `{ title, description?, totalMarks?, deadline? }` | Creates assignment (`201`) |
| **Read** | `GET` | `/lessons/:lessonId/assignments` | Enrolled / Owner | — | Lists assignments for lesson (`200`) |
| **Read** | `GET` | `/assignments/:assignmentId` | Enrolled / Owner | — | Assignment details + student's submission if exists (`200`) |
| **Update** | `PATCH` | `/assignments/:assignmentId` | Owner | `{ title?, description?, totalMarks?, deadline? }` | Updates assignment (`200`) |
| **Delete** | `DELETE` | `/assignments/:assignmentId` | Owner | — | Deletes assignment (`200`) |
| **Create** | `POST` | `/assignments/:assignmentId/submissions` | Enrolled | `{ submissionText?, fileUrl? }` | Creates/updates submission; sets `LATE` if past `deadline`, else `SUBMITTED` (`201`) |
| **Read** | `GET` | `/assignments/:assignmentId/submissions` | Owner | `?status=&page=&limit=` | Lists all student submissions for instructor review (`200`) |
| **Read** | `GET` | `/submissions/:submissionId` | Student / Owner | — | Gets a specific submission (`200`) |

---

### 2.10 Grading (`/grades`)

*Tables: `grades*`

| CRUD | Method | Endpoint | Access | Request Body / Query | Behavior / Response |
| --- | --- | --- | --- | --- | --- |
| **Read** | `GET` | `/grades/queue` | `INSTRUCTOR`, `ADMIN` | `?courseId=&type=QUIZ|ASSIGNMENT&page=` | Lists ungraded attempts & submissions (`200`) |
| **Create** | `POST` | `/grades` | Owner / `ADMIN` | `{ studentId, quizAttemptId?, submissionId?, marksObtained, feedback?, isPublished? }` | Creates grade, updates attempt `isGraded` / submission `GRADED`; sends `GRADE` notification if published (`201`) |
| **Update** | `PATCH` | `/grades/:gradeId` | Owner / `ADMIN` | `{ marksObtained?, feedback?, isPublished? }` | Updates/publishes grade (`200`) |
| **Read** | `GET` | `/grades/my` | `STUDENT` | `?courseId=` | Lists student's published grades & feedback (`200`) |
| **Read** | `GET` | `/grades/:gradeId` | Student / Owner / `ADMIN` | — | Returns single grade details (`200`) |

---

### 2.11 Orders, Payments & Refunds

*Tables: `orders`, `order_items`, `payments`, `refunds` | Enums: `order_status`, `payment_status*`

| CRUD | Method | Endpoint | Access | Request Body / Query | Behavior / Response |
| --- | --- | --- | --- | --- | --- |
| **Create** | `POST` | `/orders` | `STUDENT` | `{ courseIds: uuid[], idempotencyKey, gateway }` | Creates `orders` (`PENDING`), `order_items`, and `payments` (`PENDING`); returns gateway checkout URL (`201`) |
| **Read** | `GET` | `/orders/my` | `STUDENT` | `?status=&page=&limit=` | Lists student's orders, items & payment status (`200`) |
| **Read** | `GET` | `/orders/:orderId` | Owner / `ADMIN` | — | Full order receipt with items & payments (`200`) |
| **Create** | `POST` | `/webhooks/payments/:gateway` | Webhook | Gateway payload + signature header | Verifies signature, updates `payments` to `SUCCESS`/`FAILED`, `orders` to `PAID`, activates `enrollments` (`200`) |
| **Create** | `POST` | `/payments/:paymentId/refunds` | `ADMIN` | `{ amount, reason? }` | Creates `refunds` record, updates `payments` & `orders` to `REFUNDED`, cancels enrollment (`201`) |
| **Read** | `GET` | `/refunds` | `ADMIN` | `?status=&page=&limit=` | Lists all refund records (`200`) |

---

### 2.12 Certificates (`/certificates`)

*Tables: `certificates*`

| CRUD | Method | Endpoint | Access | Request Body / Query | Behavior / Response |
| --- | --- | --- | --- | --- | --- |
| **Create** | `POST` | `/courses/:courseId/certificates` | Enrolled | — | Validates `enrollment_status = COMPLETED`; generates PDF URL & unique `verificationCode` (`201`) |
| **Read** | `GET` | `/certificates/my` | `STUDENT` | — | Lists student's earned certificates (`200`) |
| **Read** | `GET` | `/certificates/verify/:verificationCode` | Public | — | Verifies credential and returns public student/course info (`200`) |

---

### 2.13 AI Engine (`/ai`)

*Tables: `ai_generations`, `ai_evaluations`, `learning_gaps`, `recommendations` | Enums: `ai_generation_type`, `ai_evaluation_status*`

| CRUD | Method | Endpoint | Access | Request Body / Query | Behavior / Response |
| --- | --- | --- | --- | --- | --- |
| **Create** | `POST` | `/ai/generations` | Owner / `ADMIN` | `{ lessonId, type: "SUMMARY" | "QUIZ" | "QUESTION", prompt?, modelName? }` | Runs LLM, logs result in `ai_generations`; saves `lesson_summaries` if `SUMMARY` (`201`) |
| **Read** | `GET` | `/ai/generations` | Owner / `ADMIN` | `?lessonId=&type=&page=` | History of AI generations (`200`) |
| **Create** | `POST` | `/ai/evaluations` | Owner / `ADMIN` | `{ attemptId?, submissionId? }` | Generates AI `suggestedScore` & `feedback`; saves `ai_evaluations` (`PENDING`) (`201`) |
| **Read** | `GET` | `/ai/evaluations` | Owner / `ADMIN` | `?status=PENDING&page=` | Lists AI evaluations awaiting human review (`200`) |
| **Update** | `PATCH` | `/ai/evaluations/:evaluationId/review` | Owner / `ADMIN` | `{ status: "APPROVED" | "REJECTED" | "OVERRIDDEN", finalScore?, feedback? }` | Updates `ai_evaluations` (`reviewedBy`, `reviewedAt`); creates/updates `grades` if approved/overridden (`200`) |
| **Read** | `GET` | `/ai/learning-gaps/my` | `STUDENT` | `?courseId=` | Lists student's detected `learning_gaps` (`masteryScore`, `topic`) (`200`) |
| **Read** | `GET` | `/ai/recommendations/my` | `STUDENT` | `?isCompleted=false` | Lists personalized `recommendations` (`200`) |
| **Update** | `PATCH` | `/ai/recommendations/:recId` | `STUDENT` | `{ isCompleted: true }` | Marks recommendation completed/dismissed (`200`) |

---

### 2.14 AI Learning Assistant (`/ai/chat`)

*Tables: `chat_sessions`, `chat_messages*`

| CRUD | Method | Endpoint | Access | Request Body / Query | Behavior / Response |
| --- | --- | --- | --- | --- | --- |
| **Create** | `POST` | `/ai/chat/sessions` | `STUDENT` | `{ courseId?, title? }` | Creates new `chat_sessions` row (`201`) |
| **Read** | `GET` | `/ai/chat/sessions` | `STUDENT` | `?courseId=&page=` | Lists student's chat sessions (`200`) |
| **Delete** | `DELETE` | `/ai/chat/sessions/:sessionId` | Student (Owner) | — | Deletes chat session & cascades `chat_messages` (`200`) |
| **Read** | `GET` | `/ai/chat/sessions/:sessionId/messages` | Student (Owner) | `?page=&limit=` | Fetches conversation history (`200`) |
| **Create** | `POST` | `/ai/chat/sessions/:sessionId/messages` | Student (Owner) | `{ message }` | Saves user message, runs RAG/LLM, saves AI reply (supports streaming via SSE/Socket.io) (`201` / `202`) |

---

### 2.15 Notifications (`/notifications`)

*Tables: `notifications` | Enum: `notification_type` (`COURSE`, `ASSIGNMENT`, `GRADE`, `PAYMENT`, `SYSTEM`, `AI`)*

| CRUD | Method | Endpoint | Access | Request Body / Query | Behavior / Response |
| --- | --- | --- | --- | --- | --- |
| **Read** | `GET` | `/notifications` | Auth | `?isRead=&type=&page=&limit=` | Lists user's notifications (`200`) |
| **Update** | `PATCH` | `/notifications/:notificationId/read` | Auth (Owner) | — | Marks notification `isRead: true` (`200`) |
| **Update** | `PATCH` | `/notifications/read-all` | Auth | — | Marks all user's unread notifications as read (`200`) |
| **Delete** | `DELETE` | `/notifications/:notificationId` | Auth (Owner) | — | Deletes a notification (`200`) |

---

### 2.16 Analytics (`/analytics`)

*Aggregated queries across `enrollments`, `orders`, `payments`, `grades`, `learning_gaps`, `users*`

| Method | Endpoint | Access | Query | Response / Data |
| --- | --- | --- | --- | --- |
| `GET` | `/analytics/student` | `STUDENT` | — | Enrolled count, avg completion %, quiz trend, `learning_gaps` summary (`200`) |
| `GET` | `/analytics/instructor` | `INSTRUCTOR` | `?courseId=` | Revenue, active students, pending grading count, attendance rate (`200`) |
| `GET` | `/analytics/admin` | `ADMIN` | `?from=&to=` | Total GMV, net revenue, refunds, active users, course count (`200`) |

---

## 3. RBAC Permission Matrix

| Module | `STUDENT` | `INSTRUCTOR` | `ADMIN` |
| --- | --- | --- | --- |
| **Auth & Sessions** | Own account/sessions | Own account/sessions | Own account/sessions |
| **Users** | Read/Update own | Read/Update own | Full CRUD + Role/Ban |
| **Categories** | Read | Read | Full CRUD |
| **Courses, Modules, Lessons** | Read published/enrolled | Full CRUD on own | Full CRUD on all |
| **Enrollments & Progress** | Create free, Read/Update own | Read roster for own courses | Full CRUD / Override |
| **Attendance** | Read own | Full CRUD on own courses | Read all |
| **Quizzes & Assignments** | Read, Attempt/Submit | Full CRUD on own courses | Read / Delete all |
| **Grades** | Read own published | Create/Update on own courses | Full CRUD / Audit |
| **Orders, Payments, Refunds** | Create & Read own | Read earnings on own courses | Full oversight + Refunds |
| **Certificates** | Generate/Read own, Verify | Verify | Read / Verify all |
| **AI Engine & Chat** | Chat, Read own gaps/recs | Generate content & review evals | Full oversight |
| **Notifications** | Read/Update/Delete own | Read/Update/Delete own | Read/Update/Delete own |

---

## 4. Recommended Core Build Order

1. **Phase 1 (Foundation):** `/auth`, `/users`, `/categories`, `/uploads/sign`
2. **Phase 2 (LMS Core):** `/courses`, `/modules`, `/lessons`, `/enrollments`, `/lesson-progress`
3. **Phase 3 (Assessment & Grading):** `/quizzes` (+ questions/options/attempts), `/assignments` (+ submissions), `/grades`, `/attendance-sessions`
4. **Phase 4 (Commerce):** `/orders`, `/webhooks/payments/:gateway`, `/refunds`, `/certificates`
5. **Phase 5 (AI & Realtime):** `/ai/generations`, `/ai/evaluations`, `/ai/learning-gaps`, `/ai/recommendations`, `/ai/chat`, `/notifications`, `/analytics`