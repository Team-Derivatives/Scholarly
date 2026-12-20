import type {
  CourseStatus,
  CreateCoursePayload,
  UpdateCoursePayload,
} from "@/types/admin.types";
import type { ApiResponse } from "@/types/common.types";
import type {
  CreateLessonPayload,
  CreateModulePayload,
  InstructorCourse,
  InstructorCoursesQueryParams,
  InstructorLesson,
  InstructorModule,
  ReorderItem,
  UpdateLessonPayload,
  UpdateModulePayload,
} from "@/types/instructor.types";
import { getDevRoleOverride, isDevMockDataEnabled } from "./authUtils";

interface InstructorMockDataset {
  courses: InstructorCourse[];
  modulesByCourseId: Record<string, InstructorModule[]>;
}

let cachedPromise: Promise<InstructorMockDataset | null> | null = null;
let store: InstructorMockDataset | null = null;

function shouldUseInstructorDevMock(): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    typeof window !== "undefined" &&
    (isDevMockDataEnabled() || Boolean(getDevRoleOverride()))
  );
}

async function loadStore(): Promise<InstructorMockDataset | null> {
  if (!shouldUseInstructorDevMock()) return null;
  if (store) return store;
  if (!cachedPromise) {
    cachedPromise = fetch("/dev-mocks/instructor.json", { cache: "no-store" })
      .then((res) =>
        res.ok ? (res.json() as Promise<InstructorMockDataset>) : null,
      )
      .then((data) => {
        if (data) store = data;
        return data;
      })
      .catch(() => null);
  }
  return cachedPromise;
}

function ok<T>(
  data: T,
  message = "Retrieved from local dev mock",
  meta?: ApiResponse<T>["meta"],
): ApiResponse<T> {
  return { success: true, message, data, ...(meta ? { meta } : {}) };
}

function makeHttpError(status: number, message: string) {
  return {
    status,
    response: { status },
    data: { success: false, message },
    message,
  };
}

function slugify(title: string): string {
  return (
    title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "course"
  );
}

function withCounts(
  db: InstructorMockDataset,
  course: InstructorCourse,
): InstructorCourse {
  const mods = db.modulesByCourseId[course.id] ?? [];
  const lessonsCount = mods.reduce(
    (sum, m) => sum + (m.lessons?.length ?? 0),
    0,
  );
  return {
    ...course,
    lessonsCount,
    _count: {
      ...(course._count ?? {}),
      modules: mods.length,
    },
  };
}

function findModule(db: InstructorMockDataset, moduleId: string) {
  for (const [courseId, mods] of Object.entries(db.modulesByCourseId)) {
    const idx = mods.findIndex((m) => m.id === moduleId);
    if (idx !== -1) {
      return { courseId, mods, idx, mod: mods[idx] };
    }
  }
  return null;
}

function findLesson(db: InstructorMockDataset, lessonId: string) {
  for (const [courseId, mods] of Object.entries(db.modulesByCourseId)) {
    for (const mod of mods) {
      const idx = mod.lessons.findIndex((l) => l.id === lessonId);
      if (idx !== -1) {
        return { courseId, mod, idx, lesson: mod.lessons[idx] };
      }
    }
  }
  return null;
}

export async function mockGetInstructorCourses(
  params?: InstructorCoursesQueryParams,
): Promise<ApiResponse<InstructorCourse[]> | null> {
  const db = await loadStore();
  if (!db) return null;

  const filtered = params?.status
    ? db.courses.filter((c) => c.status === params.status)
    : db.courses;

  const page = Math.max(1, params?.page ?? 1);
  const limit = Math.max(1, params?.limit ?? 10);
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;
  const slice = filtered
    .slice(start, start + limit)
    .map((c) => withCounts(db, c));

  return ok(slice, "Instructor courses retrieved (mock)", {
    page: safePage,
    limit,
    total,
    totalPages,
  });
}

export async function mockCreateInstructorCourse(
  payload: CreateCoursePayload,
): Promise<ApiResponse<InstructorCourse> | null> {
  const db = await loadStore();
  if (!db) return null;

  const id = `inst-course-${Date.now()}`;
  const baseSlug = slugify(payload.title);
  const taken = new Set(db.courses.map((c) => c.slug));
  let slug = baseSlug;
  let suffix = 2;
  while (taken.has(slug)) {
    slug = `${baseSlug}-${suffix}`;
    suffix += 1;
  }

  const now = new Date().toISOString();
  const created: InstructorCourse = {
    id,
    instructorId: "dev-bypass-instructor",
    categoryId: payload.categoryId ?? null,
    title: payload.title,
    slug,
    description: payload.description ?? null,
    thumbnail: payload.thumbnail ?? null,
    price: payload.price,
    status: "DRAFT",
    createdAt: now,
    updatedAt: now,
    category: payload.categoryId
      ? { id: payload.categoryId, name: "Selected Category" }
      : null,
    instructor: { id: "dev-bypass-instructor", name: "Dr. Samira Tasnim" },
    enrolledCount: 0,
    grossRevenue: 0,
    lessonsCount: 0,
    _count: { enrollments: 0, modules: 0 },
  };

  db.courses.unshift(created);
  db.modulesByCourseId[id] = [];
  return ok(created, "Course created in DRAFT (mock)");
}

export async function mockUpdateInstructorCourse(
  courseId: string,
  payload: UpdateCoursePayload,
): Promise<ApiResponse<InstructorCourse> | null> {
  const db = await loadStore();
  if (!db) return null;

  const idx = db.courses.findIndex((c) => c.id === courseId);
  if (idx === -1) throw makeHttpError(404, "Course not found");

  const updated: InstructorCourse = {
    ...db.courses[idx],
    ...(payload.title !== undefined ? { title: payload.title } : {}),
    ...(payload.categoryId !== undefined
      ? { categoryId: payload.categoryId }
      : {}),
    ...(payload.description !== undefined
      ? { description: payload.description }
      : {}),
    ...(payload.thumbnail !== undefined
      ? { thumbnail: payload.thumbnail }
      : {}),
    ...(payload.price !== undefined ? { price: payload.price } : {}),
    updatedAt: new Date().toISOString(),
  };

  db.courses[idx] = updated;
  return ok(withCounts(db, updated), "Course updated (mock)");
}

export async function mockUpdateInstructorCourseStatus(
  courseId: string,
  status: CourseStatus,
): Promise<ApiResponse<InstructorCourse> | null> {
  const db = await loadStore();
  if (!db) return null;

  const idx = db.courses.findIndex((c) => c.id === courseId);
  if (idx === -1) throw makeHttpError(404, "Course not found");

  const course = db.courses[idx];
  if (status === "PUBLISHED") {
    const mods = db.modulesByCourseId[courseId] ?? [];
    const hasPublishedLesson = mods.some((m) =>
      m.lessons.some((l) => l.isPublished),
    );
    if (!hasPublishedLesson) {
      throw makeHttpError(
        400,
        "Cannot publish a course without at least one module containing a published lesson",
      );
    }
  }

  const updated: InstructorCourse = {
    ...course,
    status,
    updatedAt: new Date().toISOString(),
  };
  db.courses[idx] = updated;
  return ok(withCounts(db, updated), `Course moved to ${status} (mock)`);
}

export async function mockDeleteInstructorCourse(
  courseId: string,
): Promise<ApiResponse<{ id: string }> | null> {
  const db = await loadStore();
  if (!db) return null;

  const idx = db.courses.findIndex((c) => c.id === courseId);
  if (idx === -1) throw makeHttpError(404, "Course not found");

  const course = db.courses[idx];
  if (course.status === "DRAFT") {
    db.courses.splice(idx, 1);
    delete db.modulesByCourseId[courseId];
    return ok({ id: courseId }, "Draft course deleted permanently (mock)");
  }

  db.courses[idx] = {
    ...course,
    status: "ARCHIVED",
    updatedAt: new Date().toISOString(),
  };
  return ok({ id: courseId }, "Course archived (mock)");
}

export async function mockGetCourseModules(
  courseId: string,
): Promise<ApiResponse<InstructorModule[]> | null> {
  const db = await loadStore();
  if (!db) return null;

  const mods = db.modulesByCourseId[courseId] ?? [];
  const sorted = [...mods]
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map((m) => ({
      ...m,
      lessons: [...m.lessons].sort((a, b) => a.orderIndex - b.orderIndex),
    }));
  return ok(sorted, "Modules retrieved (mock)");
}

export async function mockCreateCourseModule(
  courseId: string,
  payload: CreateModulePayload,
): Promise<ApiResponse<InstructorModule> | null> {
  const db = await loadStore();
  if (!db) return null;

  const mods = db.modulesByCourseId[courseId] ?? [];
  const created: InstructorModule = {
    id: `mod-${Date.now()}`,
    courseId,
    title: payload.title,
    description: payload.description ?? null,
    orderIndex: payload.orderIndex ?? mods.length,
    createdAt: new Date().toISOString(),
    lessons: [],
  };
  db.modulesByCourseId[courseId] = [...mods, created];
  return ok(created, "Module created (mock)");
}

export async function mockUpdateCourseModule(
  moduleId: string,
  payload: UpdateModulePayload,
): Promise<ApiResponse<InstructorModule> | null> {
  const db = await loadStore();
  if (!db) return null;

  const found = findModule(db, moduleId);
  if (!found) throw makeHttpError(404, "Module not found");

  const updated: InstructorModule = {
    ...found.mod,
    ...(payload.title !== undefined ? { title: payload.title } : {}),
    ...(payload.description !== undefined
      ? { description: payload.description }
      : {}),
    ...(payload.orderIndex !== undefined
      ? { orderIndex: payload.orderIndex }
      : {}),
  };
  found.mods[found.idx] = updated;
  return ok(updated, "Module updated (mock)");
}

export async function mockReorderCourseModules(
  courseId: string,
  items: ReorderItem[],
): Promise<ApiResponse<InstructorModule[]> | null> {
  const db = await loadStore();
  if (!db) return null;

  const mods = db.modulesByCourseId[courseId] ?? [];
  const orderMap = new Map(items.map((item) => [item.id, item.orderIndex]));
  const next = mods
    .map((m) => ({ ...m, orderIndex: orderMap.get(m.id) ?? m.orderIndex }))
    .sort((a, b) => a.orderIndex - b.orderIndex);
  db.modulesByCourseId[courseId] = next;
  return ok(next, "Modules reordered (mock)");
}

export async function mockDeleteCourseModule(
  moduleId: string,
): Promise<ApiResponse<{ id: string }> | null> {
  const db = await loadStore();
  if (!db) return null;

  const found = findModule(db, moduleId);
  if (!found) throw makeHttpError(404, "Module not found");
  found.mods.splice(found.idx, 1);
  return ok({ id: moduleId }, "Module deleted (mock)");
}

export async function mockCreateModuleLesson(
  moduleId: string,
  payload: CreateLessonPayload,
): Promise<ApiResponse<InstructorLesson> | null> {
  const db = await loadStore();
  if (!db) return null;

  const found = findModule(db, moduleId);
  if (!found) throw makeHttpError(404, "Module not found");

  const created: InstructorLesson = {
    id: `les-${Date.now()}`,
    moduleId,
    title: payload.title,
    content: payload.content ?? null,
    videoUrl: payload.videoUrl ?? null,
    duration: payload.duration ?? null,
    orderIndex: payload.orderIndex ?? found.mod.lessons.length,
    isPublished: payload.isPublished ?? false,
    createdAt: new Date().toISOString(),
  };
  found.mod.lessons.push(created);
  return ok(created, "Lesson created (mock)");
}

export async function mockGetLessonById(
  lessonId: string,
): Promise<ApiResponse<InstructorLesson> | null> {
  const db = await loadStore();
  if (!db) return null;

  const found = findLesson(db, lessonId);
  if (!found) throw makeHttpError(404, "Lesson not found");
  return ok(found.lesson, "Lesson retrieved (mock)");
}

export async function mockUpdateLesson(
  lessonId: string,
  payload: UpdateLessonPayload,
): Promise<ApiResponse<InstructorLesson> | null> {
  const db = await loadStore();
  if (!db) return null;

  const found = findLesson(db, lessonId);
  if (!found) throw makeHttpError(404, "Lesson not found");

  const updated: InstructorLesson = {
    ...found.lesson,
    ...(payload.title !== undefined ? { title: payload.title } : {}),
    ...(payload.content !== undefined ? { content: payload.content } : {}),
    ...(payload.videoUrl !== undefined ? { videoUrl: payload.videoUrl } : {}),
    ...(payload.duration !== undefined ? { duration: payload.duration } : {}),
    ...(payload.isPublished !== undefined
      ? { isPublished: payload.isPublished }
      : {}),
    updatedAt: new Date().toISOString(),
  };
  found.mod.lessons[found.idx] = updated;
  return ok(updated, "Lesson updated (mock)");
}

export async function mockReorderModuleLessons(
  moduleId: string,
  items: ReorderItem[],
): Promise<ApiResponse<InstructorLesson[]> | null> {
  const db = await loadStore();
  if (!db) return null;

  const found = findModule(db, moduleId);
  if (!found) throw makeHttpError(404, "Module not found");

  const orderMap = new Map(items.map((item) => [item.id, item.orderIndex]));
  const next = found.mod.lessons
    .map((l) => ({ ...l, orderIndex: orderMap.get(l.id) ?? l.orderIndex }))
    .sort((a, b) => a.orderIndex - b.orderIndex);
  found.mod.lessons = next;
  return ok(next, "Lessons reordered (mock)");
}

export async function mockDeleteLesson(
  lessonId: string,
): Promise<ApiResponse<{ id: string }> | null> {
  const db = await loadStore();
  if (!db) return null;

  const found = findLesson(db, lessonId);
  if (!found) throw makeHttpError(404, "Lesson not found");
  found.mod.lessons.splice(found.idx, 1);
  return ok({ id: lessonId }, "Lesson deleted (mock)");
}

export async function mockGenerateLessonAiContent(payload: {
  lessonId: string;
  type: "SUMMARY" | "QUIZ" | "QUESTION";
}): Promise<ApiResponse<unknown> | null> {
  const db = await loadStore();
  if (!db) return null;

  const found = findLesson(db, payload.lessonId);
  if (!found) throw makeHttpError(404, "Lesson not found");

  if (payload.type === "SUMMARY") {
    const summary = {
      id: `sum-${Date.now()}`,
      lessonId: payload.lessonId,
      summary: `Mock AI Summary for "${found.lesson.title}":\n1. Core concepts introduced and motivated.\n2. Step-by-step walkthrough with practical example.\n3. Key edge cases to review before the quiz.`,
      generatedBy: "gemini-2.5-flash (mock)",
      createdAt: new Date().toISOString(),
    };
    found.mod.lessons[found.idx] = { ...found.lesson, summary };
    return ok(summary, "AI summary generated (mock)");
  }

  return ok(
    { lessonId: payload.lessonId, type: payload.type, status: "DRAFT" },
    `AI ${payload.type.toLowerCase()} draft generated (mock)`,
  );
}
