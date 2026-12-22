import type { AdminCourse, CourseStatus } from "./admin.types";
import type { EnrollmentProgress, EnrollmentStatus } from "./courses.types";

export interface InstructorCourse extends AdminCourse {
  lessonsCount?: number;
  grossRevenue?: number;
}

export interface InstructorCoursesQueryParams {
  status?: CourseStatus;
  categoryId?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface LessonSummaryRecord {
  id: string;
  lessonId: string;
  summary: string;
  generatedBy?: string | null;
  createdAt: string;
}

export interface InstructorLesson {
  id: string;
  moduleId: string;
  title: string;
  content?: string | null;
  videoUrl?: string | null;
  duration?: number | null;
  orderIndex: number;
  isPublished: boolean;
  isPreview?: boolean;
  createdAt?: string;
  updatedAt?: string;
  summary?: LessonSummaryRecord | null;
}

export interface InstructorModule {
  id: string;
  courseId: string;
  title: string;
  description?: string | null;
  orderIndex: number;
  createdAt?: string;
  lessons: InstructorLesson[];
}

export interface CreateModulePayload {
  title: string;
  description?: string;
  orderIndex?: number;
}

export interface UpdateModulePayload {
  title?: string;
  description?: string | null;
  orderIndex?: number;
}

export interface CreateLessonPayload {
  title: string;
  content?: string;
  videoUrl?: string;
  duration?: number;
  orderIndex?: number;
  isPublished?: boolean;
  isPreview?: boolean;
}

export interface UpdateLessonPayload {
  title?: string;
  content?: string | null;
  videoUrl?: string | null;
  duration?: number | null;
  isPublished?: boolean;
  isPreview?: boolean;
}

export interface ReorderItem {
  id: string;
  orderIndex: number;
}

export type MutableEnrollmentStatus = "ACTIVE" | "COMPLETED" | "CANCELLED";

export interface CourseEnrollmentRecord {
  id: string;
  status: EnrollmentStatus;
  enrolledAt: string;
  completedAt?: string | null;
  student: {
    id: string;
    name: string;
    email: string;
    image?: string | null;
  };
  progress: EnrollmentProgress;
}

export interface CourseEnrollmentsQueryParams {
  status?: EnrollmentStatus;
  search?: string;
  page?: number;
  limit?: number;
}
