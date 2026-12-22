export type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE";

export interface AttendanceCounts {
  present: number;
  late: number;
  absent: number;
  total: number;
}

export interface AttendanceStudentRef {
  id: string;
  name: string;
  email?: string;
  image?: string | null;
}

export interface AttendanceRecordItem {
  id: string;
  status: AttendanceStatus;
  markedAt: string;
  student: AttendanceStudentRef;
}

export interface AttendanceSessionListItem {
  id: string;
  courseId: string;
  lessonId?: string | null;
  title?: string | null;
  sessionDate: string;
  createdAt: string;
  lesson?: {
    id: string;
    title: string;
  } | null;
  counts: AttendanceCounts;
}

export interface AttendanceSessionDetail {
  id: string;
  courseId: string;
  lessonId?: string | null;
  title?: string | null;
  sessionDate: string;
  createdAt: string;
  lesson?: {
    id: string;
    title: string;
  } | null;
  records: AttendanceRecordItem[];
}

export interface AttendanceStudentSummary {
  student: {
    id: string;
    name: string;
    image?: string | null;
  };
  present: number;
  late: number;
  absent: number;
  total: number;
  attendanceRate: number;
}

export interface CourseAttendanceSessionsResponse {
  sessions: AttendanceSessionListItem[];
  studentSummary: AttendanceStudentSummary[];
}

export interface AttendanceSessionsQueryParams {
  from?: string;
  to?: string;
  lessonId?: string;
  page?: number;
  limit?: number;
}

export interface CreateAttendanceSessionPayload {
  sessionDate: string;
  title?: string;
  lessonId?: string;
  records?: Array<{
    studentId: string;
    status: AttendanceStatus;
  }>;
}

export interface StudentAttendanceRecord {
  id: string;
  status: AttendanceStatus;
  markedAt: string;
  session: {
    id: string;
    title?: string | null;
    sessionDate: string;
    lesson?: {
      id: string;
      title: string;
    } | null;
  };
}

export interface StudentCourseAttendanceData {
  records: StudentAttendanceRecord[];
  summary: AttendanceCounts & {
    attendanceRate: number;
  };
}
