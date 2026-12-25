export interface PublicCategory {
  id: string;
  name: string;
  description?: string | null;
  _count?: {
    courses?: number;
  };
  courseCount?: number;
}

export interface PublicCourseLesson {
  id: string;
  title: string;
  duration?: number | null;
  orderIndex: number;
  isPublished?: boolean;
  isPreview?: boolean;
  videoUrl?: string | null;
}

export interface PublicCourseModule {
  id: string;
  title: string;
  description?: string | null;
  orderIndex: number;
  lessons: PublicCourseLesson[];
}

export interface PublicCourseInstructor {
  id: string;
  name: string;
  image?: string | null;
  headline?: string | null;
  bio?: string | null;
  coursesCount?: number;
  studentsCount?: number;
  stats?: string | null;
}

export interface PublicCourse {
  id: string;
  instructorId: string;
  categoryId?: string | null;
  title: string;
  slug: string;
  description?: string | null;
  thumbnail?: string | null;
  price: number | string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  createdAt?: string;
  updatedAt?: string;
  category?: {
    id: string;
    name: string;
  } | null;
  instructor?: PublicCourseInstructor | null;
  _count?: {
    enrollments?: number;
    modules?: number;
  };
  enrolledCount?: number;
  lessonsCount?: number;
  totalDuration?: number;
}

export interface PublicCourseDetail extends PublicCourse {
  modules?: PublicCourseModule[];
  learningOutcomes?: string[];
}

export type PriceTierFilter = "all" | "free" | "paid";

export type PriceRangePreset = "any" | "0-3000" | "0-6000" | "0-12000" | "12000+";

export type CourseSortOption = "newest" | "popular" | "price_asc" | "price_desc";

export interface PublicCoursesQueryParams {
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export type EnrollmentStatus = "PENDING" | "ACTIVE" | "COMPLETED" | "CANCELLED";

export interface EnrollmentProgress {
  completedLessons: number;
  totalLessons: number;
  progressPercentage: number;
}

export interface StudentEnrollmentCourse {
  id: string;
  title: string;
  slug: string;
  thumbnail?: string | null;
  price?: number | string | null;
  instructor?: {
    id: string;
    name: string;
  } | null;
}

export interface StudentEnrollment {
  id: string;
  studentId?: string;
  courseId: string;
  status: EnrollmentStatus;
  enrolledAt?: string;
  completedAt?: string | null;
  progress?: EnrollmentProgress;
  progressPercentage?: number;
  course?: StudentEnrollmentCourse;
}

export type PaymentGateway = "SSLCOMMERZ" | "BKASH";

export interface CreateOrderPayload {
  courseIds: string[];
  idempotencyKey: string;
  gateway: PaymentGateway;
}

export interface CreateOrderResponse {
  order: {
    id: string;
    status: string;
    totalAmount: number;
    currency: string;
    idempotencyKey: string | null;
  };
  payment: {
    id: string;
    gateway: string | null;
    status: string;
    amount: number;
  };
  checkoutUrl: string;
  idempotentReplay: boolean;
}
