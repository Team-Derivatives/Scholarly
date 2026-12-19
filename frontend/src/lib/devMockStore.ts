import type {
  AdminAnalyticsData,
  AdminCourseDetail,
  AdminCoursesQueryParams,
  AdminOrder,
  AdminOrdersQueryParams,
  AdminRefund,
  AdminRefundsQueryParams,
  AdminUserDetail,
  AdminUsersQueryParams,
  AiEvaluation,
  AiEvaluationStatus,
  Category,
  CategoryQueryParams,
  CreateCategoryPayload,
  CreateCoursePayload,
  CreateRefundPayload,
  InviteUserPayload,
  ReviewAiEvaluationPayload,
  UpdateCategoryPayload,
  UpdateCoursePayload,
  UpdateCourseStatusPayload,
  UpdateMyProfilePayload,
  UpdateUserRolePayload,
  UpdateUserStatusPayload,
} from "@/types/admin.types";
import type { SessionRecord, User } from "@/types/auth.types";
import type { ApiResponse } from "@/types/common.types";
import { getDevBypassUser, isDevMockDataEnabled } from "./authUtils";

interface MockDataset {
  analytics: AdminAnalyticsData;
  users: AdminUserDetail[];
  categories: Category[];
  courses: AdminCourseDetail[];
  orders: AdminOrder[];
  refunds: AdminRefund[];
  sessions: SessionRecord[];
  aiEvaluations: AiEvaluation[];
  me?: User;
}

let cachedPromise: Promise<MockDataset | null> | null = null;
let store: MockDataset | null = null;

// Runtime fetch avoids importing a gitignored file so clean clones & CI builds never break.
async function loadStore(): Promise<MockDataset | null> {
  if (!isDevMockDataEnabled() || typeof window === "undefined") return null;
  if (store) return store;
  if (!cachedPromise) {
    cachedPromise = fetch("/dev-mocks/admin.json", { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<MockDataset>) : null))
      .then((data) => {
        if (data) {
          data.me = data.me ?? getDevBypassUser(window.location.pathname);
          store = data;
        }
        return data;
      })
      .catch(() => null);
  }
  return cachedPromise;
}

function paginate<T>(items: T[], page = 1, limit = 10) {
  const safeLimit = Math.max(1, limit);
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * safeLimit;
  return {
    slice: items.slice(start, start + safeLimit),
    meta: { page: safePage, limit: safeLimit, total, totalPages },
  };
}

function ok<T>(
  data: T,
  message = "Retrieved from local dev mock",
  meta?: ApiResponse<T>["meta"],
): ApiResponse<T> {
  return { success: true, message, data, ...(meta ? { meta } : {}) };
}

export async function mockGetMe(): Promise<ApiResponse<User> | null> {
  const db = await loadStore();
  if (!db) return null;
  return ok(db.me ?? getDevBypassUser());
}

export async function mockUpdateMe(
  payload: UpdateMyProfilePayload,
): Promise<ApiResponse<User> | null> {
  const db = await loadStore();
  if (!db) return null;
  db.me = { ...(db.me ?? getDevBypassUser()), ...payload, updatedAt: new Date().toISOString() };
  return ok(db.me, "Profile updated (mock)");
}

export async function mockGetAnalytics(): Promise<ApiResponse<AdminAnalyticsData> | null> {
  const db = await loadStore();
  if (!db) return null;
  const pendingEvalCount = db.aiEvaluations.filter((e) => e.status === "PENDING").length;
  return ok({ ...db.analytics, pendingAiEvaluations: pendingEvalCount });
}

export async function mockGetUsers(
  params?: AdminUsersQueryParams,
): Promise<ApiResponse<AdminUserDetail[]> | null> {
  const db = await loadStore();
  if (!db) return null;
  const q = params?.search?.trim().toLowerCase() ?? "";
  let list = db.users.filter((u) => {
    if (params?.role && u.role !== params.role) return false;
    if (params?.isActive !== undefined && (u.isActive !== false) !== params.isActive) return false;
    if (q && !`${u.name} ${u.email}`.toLowerCase().includes(q)) return false;
    return true;
  });
  if (params?.sortOrder === "desc") list = [...list].reverse();
  const { slice, meta } = paginate(list, params?.page, params?.limit);
  return ok(slice, "Users retrieved (mock)", meta);
}

export async function mockGetUserById(userId: string): Promise<ApiResponse<AdminUserDetail> | null> {
  const db = await loadStore();
  if (!db) return null;
  const found = db.users.find((u) => u.id === userId) ?? db.users[0];
  return found ? ok(found) : null;
}

export async function mockUpdateUserRole(userId: string, payload: UpdateUserRolePayload) {
  const db = await loadStore();
  if (!db) return null;
  const target = db.users.find((u) => u.id === userId);
  if (!target) return null;
  target.role = payload.role;
  target.updatedAt = new Date().toISOString();
  return ok(target, `Role updated to ${payload.role} (mock)`);
}

export async function mockUpdateUserStatus(userId: string, payload: UpdateUserStatusPayload) {
  const db = await loadStore();
  if (!db) return null;
  const target = db.users.find((u) => u.id === userId);
  if (!target) return null;
  target.isActive = payload.isActive;
  target.updatedAt = new Date().toISOString();
  return ok(target, `User ${payload.isActive ? "activated" : "deactivated"} (mock)`);
}

export async function mockDeleteUser(userId: string) {
  const db = await loadStore();
  if (!db) return null;
  const target = db.users.find((u) => u.id === userId);
  if (target) {
    target.isActive = false;
    target.activeSessionsCount = 0;
  }
  return ok({ id: userId, isActive: false }, "User deactivated & sessions revoked (mock)");
}

export async function mockInviteUser(payload: InviteUserPayload) {
  const db = await loadStore();
  if (!db) return null;
  const created: AdminUserDetail = {
    id: `usr-${Date.now()}`,
    name: payload.name,
    email: payload.email,
    role: payload.role,
    isActive: true,
    emailVerified: false,
    activeSessionsCount: 0,
    createdAt: new Date().toISOString(),
  };
  db.users.unshift(created);
  return ok(created, "User invited (mock)");
}

export async function mockGetCategories(params?: CategoryQueryParams) {
  const db = await loadStore();
  if (!db) return null;
  const q = params?.search?.trim().toLowerCase() ?? "";
  const list = q
    ? db.categories.filter((c) => c.name.toLowerCase().includes(q))
    : db.categories;
  return ok(list, "Categories retrieved (mock)");
}

export async function mockCreateCategory(payload: CreateCategoryPayload) {
  const db = await loadStore();
  if (!db) return null;
  const created: Category = {
    id: `cat-${Date.now()}`,
    name: payload.name,
    description: payload.description ?? null,
    createdAt: new Date().toISOString(),
    _count: { courses: 0 },
  };
  db.categories.push(created);
  return ok(created, "Category created (mock)");
}

export async function mockUpdateCategory(categoryId: string, payload: UpdateCategoryPayload) {
  const db = await loadStore();
  if (!db) return null;
  const target = db.categories.find((c) => c.id === categoryId);
  if (!target) return null;
  if (payload.name !== undefined) target.name = payload.name;
  if (payload.description !== undefined) target.description = payload.description;
  return ok(target, "Category updated (mock)");
}

export async function mockDeleteCategory(categoryId: string) {
  const db = await loadStore();
  if (!db) return null;
  const idx = db.categories.findIndex((c) => c.id === categoryId);
  if (idx === -1) return null;
  const [removed] = db.categories.splice(idx, 1);
  return ok(removed, "Category deleted (mock)");
}

export async function mockGetCourses(params?: AdminCoursesQueryParams) {
  const db = await loadStore();
  if (!db) return null;
  const q = params?.search?.trim().toLowerCase() ?? "";
  let list = db.courses.filter((c) => {
    if (params?.status && c.status !== params.status) return false;
    if (params?.categoryId && c.categoryId !== params.categoryId) return false;
    if (params?.instructorId && c.instructorId !== params.instructorId) return false;
    if (q && !`${c.title} ${c.slug} ${c.instructor?.name ?? ""}`.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });
  if (params?.sortOrder === "desc") list = [...list].reverse();
  const { slice, meta } = paginate(list, params?.page, params?.limit);
  return ok(slice, "Courses retrieved (mock)", meta);
}

export async function mockGetCourseDetails(slugOrId: string) {
  const db = await loadStore();
  if (!db) return null;
  const found = db.courses.find((c) => c.id === slugOrId || c.slug === slugOrId);
  return found ? ok(found) : null;
}

export async function mockCreateCourse(payload: CreateCoursePayload) {
  const db = await loadStore();
  if (!db) return null;
  const cat = db.categories.find((c) => c.id === payload.categoryId) ?? null;
  const created: AdminCourseDetail = {
    id: `crs-${Date.now()}`,
    instructorId: "usr-01",
    categoryId: cat?.id ?? null,
    title: payload.title,
    slug: payload.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 24),
    description: payload.description ?? null,
    thumbnail: payload.thumbnail ?? null,
    price: payload.price,
    status: "DRAFT",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    category: cat ? { id: cat.id, name: cat.name } : null,
    instructor: { id: "usr-01", name: "Dr. Samira Tasnim" },
    _count: { enrollments: 0, modules: 0 },
    modules: [],
  };
  db.courses.unshift(created);
  return ok(created, "Course created in DRAFT (mock)");
}

export async function mockUpdateCourse(courseId: string, payload: UpdateCoursePayload) {
  const db = await loadStore();
  if (!db) return null;
  const target = db.courses.find((c) => c.id === courseId);
  if (!target) return null;
  Object.assign(target, payload, { updatedAt: new Date().toISOString() });
  return ok(target, "Course updated (mock)");
}

export async function mockUpdateCourseStatus(courseId: string, payload: UpdateCourseStatusPayload) {
  const db = await loadStore();
  if (!db) return null;
  const target = db.courses.find((c) => c.id === courseId);
  if (!target) return null;
  target.status = payload.status;
  target.updatedAt = new Date().toISOString();
  return ok(target, `Course moved to ${payload.status} (mock)`);
}

export async function mockDeleteCourse(courseId: string) {
  const db = await loadStore();
  if (!db) return null;
  const idx = db.courses.findIndex((c) => c.id === courseId);
  if (idx >= 0) db.courses.splice(idx, 1);
  return ok({ id: courseId }, "Course removed (mock)");
}

export async function mockGetOrders(params?: AdminOrdersQueryParams) {
  const db = await loadStore();
  if (!db) return null;
  const q = params?.search?.trim().toLowerCase() ?? "";
  const list = db.orders.filter((o) => {
    if (params?.status && o.status !== params.status) return false;
    if (params?.gateway && (o.payments?.[0]?.gateway ?? "").toLowerCase() !== params.gateway.toLowerCase()) {
      return false;
    }
    const hay = `${o.id} ${o.orderCode ?? ""} ${o.student?.name ?? ""} ${o.items?.[0]?.course?.title ?? ""}`.toLowerCase();
    if (q && !hay.includes(q)) return false;
    return true;
  });
  const { slice, meta } = paginate(list, params?.page, params?.limit);
  return ok(slice, "Orders retrieved (mock)", meta);
}

export async function mockGetOrderById(orderId: string) {
  const db = await loadStore();
  if (!db) return null;
  const found = db.orders.find((o) => o.id === orderId);
  return found ? ok(found) : null;
}

export async function mockGetRefunds(params?: AdminRefundsQueryParams) {
  const db = await loadStore();
  if (!db) return null;
  const list = params?.status ? db.refunds.filter((r) => r.status === params.status) : db.refunds;
  const { slice, meta } = paginate(list, params?.page, params?.limit);
  return ok(slice, "Refunds retrieved (mock)", meta);
}

export async function mockIssueRefund(paymentId: string, payload: CreateRefundPayload) {
  const db = await loadStore();
  if (!db) return null;
  const order = db.orders.find((o) => o.payments?.some((p) => p.id === paymentId));
  if (order) {
    order.status = "REFUNDED";
    if (order.payments?.[0]) order.payments[0].status = "REFUNDED";
  }
  const refund: AdminRefund = {
    id: `ref-${Date.now()}`,
    paymentId,
    amount: payload.amount,
    reason: payload.reason ?? null,
    status: "REFUNDED",
    refundedAt: new Date().toISOString(),
    payment: order?.payments?.[0] ? { ...order.payments[0], order } : undefined,
  };
  db.refunds.unshift(refund);
  return ok(refund, "Refund issued (mock)");
}

export async function mockGetSessions() {
  const db = await loadStore();
  if (!db) return null;
  return ok(db.sessions, "Sessions retrieved (mock)");
}

export async function mockRevokeSession(sessionId: string) {
  const db = await loadStore();
  if (!db) return null;
  db.sessions = db.sessions.filter((s) => s.id !== sessionId);
  return ok(null, "Session revoked (mock)");
}

export async function mockGetAiEvaluations(status?: AiEvaluationStatus) {
  const db = await loadStore();
  if (!db) return null;
  const list = status
    ? db.aiEvaluations.filter((e) => e.status === status)
    : db.aiEvaluations;
  return ok(list, "AI evaluations retrieved (mock)");
}

export async function mockReviewAiEvaluation(
  evaluationId: string,
  payload: ReviewAiEvaluationPayload,
) {
  const db = await loadStore();
  if (!db) return null;
  const target = db.aiEvaluations.find((e) => e.id === evaluationId);
  if (!target) return null;
  target.status = payload.status;
  if (payload.finalScore !== undefined) target.finalScore = payload.finalScore;
  if (payload.feedback !== undefined) target.feedback = payload.feedback;
  target.reviewedAt = new Date().toISOString();
  return ok(target, `Evaluation ${payload.status.toLowerCase()} (mock)`);
}
