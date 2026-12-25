# Analytics API Specification (`/analytics`)

Exact request and response JSON contracts expected by the Phase 8 frontend dashboards (`SCH-64`, `SCH-66`, `SCH-68`). All responses use the standard Scholarly envelope from [overview.md](./overview.md).

**Currency:** All monetary values are in **BDT** (`৳`).

---

## 1. Student Analytics

### `GET /api/v1/analytics/student`

- **Access:** `STUDENT` only
- **Query:** None

**Response (`200 OK`):**

```json
{
  "success": true,
  "message": "Student analytics retrieved successfully",
  "data": {
    "enrolledCoursesCount": 4,
    "completedCoursesCount": 1,
    "avgCompletionPercentage": 62.5,
    "avgQuizScore": 78.4,
    "courseProgress": [
      {
        "courseId": "uuid",
        "title": "TypeScript Foundations",
        "slug": "typescript-foundations",
        "completedLessons": 8,
        "totalLessons": 12,
        "progressPercentage": 66.7,
        "status": "ACTIVE"
      }
    ],
    "quizScoreTrend": [
      {
        "label": "Quiz 1",
        "quizTitle": "Generics Check",
        "date": "2026-12-10T10:00:00.000Z",
        "scorePercentage": 80,
        "marksObtained": 16,
        "totalMarks": 20
      }
    ],
    "weakTopics": [
      {
        "id": "uuid",
        "courseId": "uuid",
        "lessonId": "uuid",
        "courseTitle": "TypeScript Foundations",
        "lessonTitle": "Conditional Types",
        "topic": "Conditional Types",
        "masteryScore": 45,
        "detectedAt": "2026-12-18T12:00:00.000Z"
      }
    ],
    "upcomingDeadlines": [
      {
        "assignmentId": "uuid",
        "title": "Build a Type-Safe API Client",
        "courseId": "uuid",
        "courseTitle": "TypeScript Foundations",
        "lessonId": "uuid",
        "deadline": "2026-12-30T23:59:59.000Z",
        "totalMarks": 50,
        "isSubmitted": false
      }
    ]
  }
}
```

- `avgQuizScore` should be `null` when the student has no graded quiz attempts.
- `weakTopics` should be sorted by `masteryScore` ascending.
- `upcomingDeadlines` should contain assignments with `deadline >= now()`, ordered soonest first.

---

## 2. Instructor Analytics

### `GET /api/v1/analytics/instructor`

- **Access:** `INSTRUCTOR` only
- **Query:**
  - `courseId` (optional `uuid`) — scope all metrics and series to one course owned by the instructor.

**Response (`200 OK`):**

```json
{
  "success": true,
  "message": "Instructor analytics retrieved successfully",
  "data": {
    "totalRevenue": 48500,
    "activeStudents": 124,
    "pendingGradingCount": 9,
    "pendingSubmissionsCount": 6,
    "pendingQuizAttemptsCount": 3,
    "avgAttendanceRate": 84.2,
    "revenueTrend": [
      { "month": "Sep", "revenue": 12000 },
      { "month": "Oct", "revenue": 16500 },
      { "month": "Nov", "revenue": 20000 }
    ],
    "enrollmentTrend": [
      { "month": "Sep", "enrollments": 32 },
      { "month": "Oct", "enrollments": 41 },
      { "month": "Nov", "enrollments": 51 }
    ],
    "courseAttendance": [
      {
        "courseId": "uuid",
        "courseTitle": "TypeScript Foundations",
        "sessionsCount": 8,
        "attendanceRate": 88.5,
        "presentCount": 140,
        "lateCount": 12,
        "absentCount": 20
      }
    ]
  }
}
```

- `totalRevenue` is the sum of `order_items.price` (in BDT) for orders with `SUCCESS` payments across the instructor's course(s).
- `attendanceRate` = `(PRESENT + LATE) / totalRecords * 100` (1 decimal, `0` when no records).

---

## 3. Admin Analytics

### `GET /api/v1/analytics/admin`

- **Access:** `ADMIN` only
- **Query:**
  - `from` (optional ISO datetime)
  - `to` (optional ISO datetime)

**Response (`200 OK`):**

```json
{
  "success": true,
  "message": "Admin analytics retrieved successfully",
  "data": {
    "totalGmv": 250000,
    "netRevenue": 235000,
    "totalRefunds": 15000,
    "pendingRefundsCount": 2,
    "pendingRefundsAmount": 4500,
    "refundRate": 6.0,
    "gmvChangePercent": 14.2,
    "netRevenueChangePercent": 12.8,
    "activeUsers": 1420,
    "newUsersThisMonth": 86,
    "publishedCourses": 24,
    "draftCourses": 5,
    "archivedCourses": 2,
    "totalCourses": 31,
    "pendingAiEvaluations": 7,
    "monthlyTrend": [
      { "month": "Sep", "netRevenue": 70000, "refunds": 5000, "gmv": 75000 },
      { "month": "Oct", "netRevenue": 80000, "refunds": 4000, "gmv": 84000 },
      { "month": "Nov", "netRevenue": 85000, "refunds": 6000, "gmv": 91000 }
    ],
    "userGrowthTrend": [
      { "month": "Sep", "activeUsers": 1210, "newUsers": 72 },
      { "month": "Oct", "activeUsers": 1334, "newUsers": 124 },
      { "month": "Nov", "activeUsers": 1420, "newUsers": 86 }
    ],
    "recentActivity": [
      {
        "id": "uuid",
        "title": "Course Published",
        "description": "TypeScript Foundations went live",
        "endpoint": "PATCH /courses/:id/status",
        "type": "COURSE",
        "createdAt": "2026-12-20T09:00:00.000Z"
      }
    ]
  }
}
```
