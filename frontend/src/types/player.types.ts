export interface PlayerLessonProgress {
  isCompleted: boolean;
  progressPercentage: number;
  lastWatchedAt?: string | null;
  completedAt?: string | null;
}

export interface PlayerLessonSummaryItem {
  id: string;
  title: string;
  duration?: number | null;
  orderIndex: number;
  isPreview?: boolean;
  progress: PlayerLessonProgress | null;
}

export interface PlayerModule {
  id: string;
  title: string;
  description?: string | null;
  orderIndex: number;
  lessons: PlayerLessonSummaryItem[];
}

export interface CoursePlayerSummary {
  totalLessons: number;
  completedLessons: number;
  progressPercentage: number;
  resumeLessonId: string | null;
}

export interface CoursePlayerData {
  course: {
    id: string;
    title: string;
    slug: string;
  };
  modules: PlayerModule[];
  summary: CoursePlayerSummary;
}

export interface PlayerLessonDetail {
  id: string;
  moduleId: string;
  title: string;
  content?: string | null;
  videoUrl?: string | null;
  duration?: number | null;
  orderIndex: number;
  isPublished: boolean;
  isPreview?: boolean;
  summary?: {
    id: string;
    lessonId: string;
    summary: string;
    generatedBy?: string | null;
    createdAt: string;
  } | null;
}

export interface UpdateLessonProgressPayload {
  progressPercentage: number;
  isCompleted?: boolean;
}

export interface UpdateLessonProgressResponse {
  lessonId: string;
  isCompleted: boolean;
  progressPercentage: number;
  totalLessons: number;
  completedLessons: number;
  courseCompleted: boolean;
}
