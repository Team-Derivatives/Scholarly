# Backend Changes Needed for Public Courses Pages

This report documents every gap found between the current backend implementation, [`doc/api-design/overview.md`](./doc/api-design/overview.md), and the Figma Public Courses designs (`node-id=88-2`). No backend files were modified.

---

## 1. Missing Endpoints (Modules Empty / Unmounted)

The following endpoints are referenced in `doc/api-design/overview.md` and wired in the frontend, but `backend/src/modules/enrollments/` and `backend/src/modules/payments/` are currently empty and not mounted in `backend/src/app.ts`:

| Method | Endpoint | Access | Needed For |
| --- | --- | --- | --- |
| `POST` | `/api/v1/enrollments/free` | `STUDENT` | One-click enrollment in `price: 0` courses from `/courses/[slug]` (`{ courseId }`). |
| `GET` | `/api/v1/enrollments/my` | `STUDENT` | Checking enrolled status on `/courses/[slug]` so the CTA switches to `Continue Learning →` and preview/locked lesson indicators unlock. |
| `POST` | `/api/v1/orders` | `STUDENT` | Paid course checkout from `/courses/[slug]` (`{ courseIds: uuid[], idempotencyKey, gateway }`). Expected response should return `checkoutUrl` (or `gatewayUrl` / `url`) for redirect to Stripe, SSLCommerz, or bKash. |

Until these endpoints exist, the frontend gracefully treats `/enrollments/my` errors as "not enrolled" and surfaces API error toasts when a student clicks **Enroll Free** or continues through the checkout gateway dialog.

---

## 2. Missing Query Parameters on `GET /api/v1/courses`

In `backend/src/modules/course/course.validation.ts` and `course.service.ts`:

- **`sortBy` & `sortOrder` are not accepted or applied.**
  - `doc/api-design/overview.md` §1.3 defines `?sortBy=createdAt&sortOrder=desc`.
  - The catalog UI sends `sortBy` (`createdAt`, `enrollments`, `price`) and `sortOrder` (`asc`, `desc`).
  - Current backend always orders by `{ createdAt: "desc" }`.
  - *(Frontend currently applies a page-local fallback sort for `price_asc` / `price_desc` only.)*
- **Default `limit` mismatch:**
  - `backend/src/modules/course/course.validation.ts` defaults `limit` to `10` (max `50`).
  - `doc/api-design/overview.md` §1.1 specifies `limit: 12`, which matches the 3-column catalog grid.

---

## 3. Missing Response Fields on `GET /api/v1/courses` (List)

In `backend/src/modules/course/course.service.ts` (`listPublicCourses`), the `include` currently only returns `category: { id, name }` and `instructor: { id, name }`. To render full catalog cards without fallbacks, please add:

- `instructor.image` (for instructor avatar on cards)
- `_count.modules` (to display `X mod`)
- `_count.enrollments` or `enrolledCount` (to support popularity sorting and student counts)
- `lessonsCount` (optional aggregate across published lessons)
- `totalDuration` (optional total duration of published lessons in **seconds**)

---

## 4. Missing Response Fields on `GET /api/v1/courses/:slugOrId` (Detail)

In `backend/src/modules/course/course.service.ts` (`getCourseBySlugOrId`), please consider adding:

- `_count.enrollments` / `enrolledCount` (hero meta line: `1,248 enrolled`)
- `learningOutcomes` (`string[]`, optional) for the **"What you'll master"** section (frontend currently falls back to module titles when absent)
- Instructor metadata: `headline`, `bio`, and optional summary `stats` (courses count / total students / completion rate) for the Instructor card
- Public lesson preview support:
  - `isPreview` boolean field on `Lesson` (or Prisma schema migration)
  - Optional `videoUrl` returned only when `isPreview === true` on public detail responses
- **Standardize `Lesson.duration` unit to seconds** (frontend formats `MM:SS` for lessons and `Xh Ym` for totals assuming seconds).

---

## 5. Redis Caching on `GET /api/v1/courses`

`doc/api-design/overview.md` §2.4 states `GET /courses` lists `PUBLISHED` courses **(Redis cached)** and `PATCH /courses/:courseId` invalidates cache. Currently `course.service.ts` queries Prisma directly on every request without Redis caching or invalidation.

---

## 6. Instructor Course Builder (`SCH-29`) Backend Gaps

While implementing the Instructor My Courses (`/instructor/courses`) and Course Studio (`/instructor/courses/[courseId]`) pages against Figma `node-id=97:2`, the following backend gaps were found in `backend/src/modules/course/`, `curriculum/`, and `app.ts`:

1. **`GET /api/v1/courses/:slugOrId` rejects `DRAFT` and `ARCHIVED` courses for owners/admins.**
   - In `course.service.ts` (`getCourseBySlugOrId`), the `where` clause hardcodes `status: "PUBLISHED"`.
   - Attach `optionalAuth` and allow the owning `INSTRUCTOR` or `ADMIN` to fetch their own `DRAFT` / `ARCHIVED` course by ID or slug.
   - *(Frontend currently works around this by fetching `GET /courses/instructor/my?limit=50` first.)*

2. **`GET /api/v1/courses/instructor/my` missing filters and aggregate counts.**
   - Currently accepts only `status`, `page`, and `limit` — does not support `search` or `categoryId`.
   - Currently includes only `category: { id, name }`. To populate the Figma My Courses table and summary bar without fallbacks, please add:
     - `_count.modules`
     - `lessonsCount`
     - `_count.enrollments` / `enrolledCount`
     - `grossRevenue` (optional per-course sum once orders/payments exist)
   - *(Frontend currently filters `search` and `categoryId` client-side on the active page and displays `—` when counts are absent.)*

3. **`Lesson.isPreview` field missing from Prisma schema & validation.**
   - `backend/prisma/course.prisma` (`Lesson` model) and `curriculum.validation.ts` (`createLessonSchema`, `updateLessonSchema`) do not have an `isPreview: Boolean` field yet (used for the Figma **Free Preview** toggle and public syllabus preview pills).

4. **`POST /api/v1/ai/generations` (`SCH-53`) not mounted yet.**
   - The **AI Lesson Assist** bar (`Generate AI Summary`, `Generate Quiz`) in the Course Studio Curriculum tab calls `POST /api/v1/ai/generations`. Until `SCH-53` is mounted in `backend/src/app.ts`, clicking those buttons displays an API error toast.
