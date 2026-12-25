import type { User, UserRole } from "./auth.types";

// ── Users ────────────────────────────────────────────────────────────────────

export interface AdminUser extends User {
  activeSessionsCount?: number;
  lastActiveAt?: string | null;
  _count?: {
    enrollments?: number;
    orders?: number;
    sessions?: number;
  };
}

export interface AdminUserDetail extends AdminUser {
  stats?: {
    enrolledCourses?: number;
    completedCourses?: number;
    certificatesEarned?: number;
    ordersCount?: number;
    instructedCourses?: number;
  };
}

export interface AdminUsersQueryParams {
  role?: UserRole;
  isActive?: boolean;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface UpdateUserRolePayload {
  role: UserRole;
}

export interface UpdateUserStatusPayload {
  isActive: boolean;
}

export interface UpdateMyProfilePayload {
  name?: string;
  bio?: string | null;
  image?: string | null;
}

export interface InviteUserPayload {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

// ── Categories ───────────────────────────────────────────────────────────────

export interface Category {
  id: string;
  name: string;
  description?: string | null;
  createdAt?: string;
  _count?: {
    courses?: number;
  };
  courseCount?: number;
}

export interface CategoryQueryParams {
  search?: string;
}

export interface CreateCategoryPayload {
  name: string;
  description?: string;
}

export interface UpdateCategoryPayload {
  name?: string;
  description?: string | null;
}

// ── Courses ──────────────────────────────────────────────────────────────────

export type CourseStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export interface AdminCourse {
  id: string;
  instructorId: string;
  categoryId?: string | null;
  title: string;
  slug: string;
  description?: string | null;
  thumbnail?: string | null;
  price: number | string;
  status: CourseStatus;
  createdAt?: string;
  updatedAt?: string;
  category?: {
    id: string;
    name: string;
  } | null;
  instructor?: {
    id: string;
    name: string;
    email?: string;
    image?: string | null;
  } | null;
  _count?: {
    enrollments?: number;
    modules?: number;
  };
  enrolledCount?: number;
}

export interface CourseLessonSummary {
  id: string;
  title: string;
  duration?: number | null;
  orderIndex?: number;
  isPublished?: boolean;
}

export interface CourseModuleSummary {
  id: string;
  title: string;
  description?: string | null;
  orderIndex: number;
  lessons?: CourseLessonSummary[];
}

export interface AdminCourseDetail extends AdminCourse {
  modules?: CourseModuleSummary[];
}

export interface AdminCoursesQueryParams {
  status?: CourseStatus;
  categoryId?: string;
  instructorId?: string;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface CreateCoursePayload {
  title: string;
  categoryId?: string;
  description?: string;
  thumbnail?: string;
  price: number;
}

export interface UpdateCoursePayload {
  title?: string;
  categoryId?: string | null;
  description?: string | null;
  thumbnail?: string | null;
  price?: number;
}

export interface UpdateCourseStatusPayload {
  status: CourseStatus;
}

// ── Orders, Payments & Refunds ───────────────────────────────────────────────

export type OrderStatus =
  | "PENDING"
  | "PAID"
  | "FAILED"
  | "CANCELLED"
  | "REFUNDED";

export type PaymentStatus = "PENDING" | "SUCCESS" | "FAILED" | "REFUNDED";

export interface OrderPayment {
  id: string;
  orderId: string;
  transactionId?: string | null;
  gateway?: string | null;
  amount: number | string;
  status: PaymentStatus;
  paidAt?: string | null;
  createdAt?: string;
  refunds?: Array<{
    id: string;
    amount: number | string;
    reason?: string | null;
    status?: PaymentStatus | null;
    refundedAt?: string | null;
  }>;
}

export interface OrderItemRecord {
  id: string;
  orderId: string;
  courseId: string;
  price: number | string;
  course?: {
    id: string;
    title: string;
    slug?: string;
  };
}

export interface AdminOrder {
  id: string;
  orderCode?: string;
  studentId: string;
  totalAmount: number | string;
  status: OrderStatus;
  idempotencyKey?: string | null;
  createdAt?: string;
  updatedAt?: string;
  student?: {
    id: string;
    name: string;
    email?: string;
  };
  items?: OrderItemRecord[];
  payments?: OrderPayment[];
}

export interface AdminRefund {
  id: string;
  paymentId: string;
  amount: number | string;
  reason?: string | null;
  status?: PaymentStatus | null;
  refundedAt?: string | null;
  createdAt?: string;
  payment?: OrderPayment & {
    order?: AdminOrder;
  };
}

export interface AdminOrdersQueryParams {
  status?: OrderStatus;
  gateway?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface MyOrdersQueryParams {
  status?: OrderStatus;
  page?: number;
  limit?: number;
}

export interface AdminRefundsQueryParams {
  status?: PaymentStatus;
  page?: number;
  limit?: number;
}

export interface CreateRefundPayload {
  amount: number;
  reason?: string;
}

// ── Analytics & Activity ─────────────────────────────────────────────────────

export interface AdminRevenuePoint {
  month: string;
  netRevenue: number;
  refunds: number;
  gmv?: number;
}

export interface AdminUserGrowthPoint {
  month: string;
  activeUsers: number;
  newUsers?: number;
}

export interface AdminActivityItem {
  id: string;
  title: string;
  description: string;
  endpoint?: string | null;
  type?: string | null;
  createdAt: string;
}

export interface AdminAnalyticsData {
  totalGmv?: number;
  netRevenue?: number;
  totalRefunds?: number;
  pendingRefundsCount?: number;
  pendingRefundsAmount?: number;
  refundRate?: number;
  gmvChangePercent?: number;
  netRevenueChangePercent?: number;
  activeUsers?: number;
  newUsersThisMonth?: number;
  publishedCourses?: number;
  draftCourses?: number;
  archivedCourses?: number;
  totalCourses?: number;
  pendingAiEvaluations?: number;
  monthlyTrend?: AdminRevenuePoint[];
  userGrowthTrend?: AdminUserGrowthPoint[];
  recentActivity?: AdminActivityItem[];
}

// ── AI Evaluations ───────────────────────────────────────────────────────────

export type AiEvaluationStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "OVERRIDDEN";

export interface AiEvaluation {
  id: string;
  studentId?: string;
  attemptId?: string | null;
  submissionId?: string | null;
  suggestedScore?: number | null;
  finalScore?: number | null;
  feedback?: string | null;
  modelName?: string | null;
  status: AiEvaluationStatus;
  createdAt?: string;
  reviewedAt?: string | null;
  student?: {
    id: string;
    name: string;
    email?: string;
  };
  assignmentTitle?: string | null;
  quizTitle?: string | null;
  courseTitle?: string | null;
}

export interface ReviewAiEvaluationPayload {
  status: Exclude<AiEvaluationStatus, "PENDING">;
  finalScore?: number;
  feedback?: string;
}

// ── Notifications ────────────────────────────────────────────────────────────

export type NotificationType =
  | "COURSE"
  | "ASSIGNMENT"
  | "GRADE"
  | "PAYMENT"
  | "SYSTEM"
  | "AI";

export interface NotificationRecord {
  id: string;
  title: string;
  message?: string | null;
  type?: NotificationType | null;
  isRead: boolean;
  createdAt: string;
}

// ── Signed Uploads ───────────────────────────────────────────────────────────

export interface SignedUploadRequest {
  folder: string;
  resourceType: "image" | "video" | "raw" | "auto";
}

export interface SignedUploadResponse {
  signature: string;
  timestamp: number | string;
  apiKey: string;
  cloudName: string;
  folder?: string;
  uploadUrl?: string;
  publicId?: string;
}
