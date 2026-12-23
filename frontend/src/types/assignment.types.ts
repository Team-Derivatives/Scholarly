import type { DecimalValue } from "./quiz.types";

export type SubmissionStatus = "SUBMITTED" | "LATE" | "GRADED";

export interface AssignmentRecord {
  id: string;
  lessonId: string;
  title: string;
  description?: string | null;
  totalMarks?: DecimalValue | null;
  deadline?: string | null;
  createdAt: string;
  _count?: {
    submissions: number;
  };
}

export interface AssignmentSubmissionRecord {
  id: string;
  assignmentId: string;
  studentId: string;
  submissionText?: string | null;
  fileUrl?: string | null;
  status: SubmissionStatus;
  submittedAt?: string | null;
  updatedAt?: string | null;
  assignment?: {
    id: string;
    title: string;
    totalMarks?: DecimalValue | null;
    deadline?: string | null;
    lessonId: string;
  };
}

export interface ListAssignmentsQuery {
  page?: number;
  limit?: number;
}

export interface CreateAssignmentPayload {
  lessonId: string;
  title: string;
  description?: string;
  totalMarks?: number;
  deadline?: string;
}

export interface UpdateAssignmentPayload {
  title?: string;
  description?: string | null;
  totalMarks?: number | null;
  deadline?: string | null;
}

export interface CreateSubmissionPayload {
  submissionText?: string;
  fileUrl?: string;
}

export interface UpdateSubmissionPayload {
  submissionText?: string;
  fileUrl?: string;
}
