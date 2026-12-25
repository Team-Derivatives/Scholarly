export interface StudentCourseProgressItem {
  courseId: string;
  title: string;
  slug?: string;
  completedLessons: number;
  totalLessons: number;
  progressPercentage: number;
  status: string;
}

export interface StudentQuizTrendPoint {
  label: string;
  quizTitle?: string;
  date: string;
  scorePercentage: number;
  marksObtained?: number;
  totalMarks?: number;
}

export interface StudentWeakTopicItem {
  id: string;
  courseId: string;
  lessonId?: string | null;
  courseTitle?: string | null;
  lessonTitle?: string | null;
  topic: string;
  masteryScore: number;
  detectedAt?: string | null;
}

export interface StudentUpcomingDeadline {
  assignmentId: string;
  title: string;
  courseId: string;
  courseTitle?: string | null;
  lessonId?: string | null;
  deadline: string;
  totalMarks?: number | null;
  isSubmitted?: boolean;
}

export interface StudentAnalyticsData {
  enrolledCoursesCount: number;
  completedCoursesCount: number;
  avgCompletionPercentage: number;
  avgQuizScore: number | null;
  courseProgress: StudentCourseProgressItem[];
  quizScoreTrend: StudentQuizTrendPoint[];
  weakTopics: StudentWeakTopicItem[];
  upcomingDeadlines: StudentUpcomingDeadline[];
}

export interface InstructorRevenuePoint {
  month: string;
  revenue: number;
}

export interface InstructorEnrollmentPoint {
  month: string;
  enrollments: number;
}

export interface InstructorCourseAttendance {
  courseId: string;
  courseTitle: string;
  sessionsCount: number;
  attendanceRate: number;
  presentCount?: number;
  lateCount?: number;
  absentCount?: number;
}

export interface InstructorAnalyticsData {
  totalRevenue: number;
  activeStudents: number;
  pendingGradingCount: number;
  pendingSubmissionsCount?: number;
  pendingQuizAttemptsCount?: number;
  avgAttendanceRate: number;
  revenueTrend: InstructorRevenuePoint[];
  enrollmentTrend: InstructorEnrollmentPoint[];
  courseAttendance: InstructorCourseAttendance[];
}
