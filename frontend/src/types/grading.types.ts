import type { SubmissionStatus } from "./assignment.types";
import type { DecimalValue, QuestionType } from "./quiz.types";

export interface GradingQueueQuery {
  page?: number;
  limit?: number;
}

export interface PendingSubmissionItem {
  id: string;
  assignmentId: string;
  studentId: string;
  submissionText?: string | null;
  fileUrl?: string | null;
  status: SubmissionStatus;
  submittedAt?: string | null;
  updatedAt?: string | null;
  student: {
    id: string;
    name: string;
    email: string;
  };
  assignment: {
    id: string;
    title: string;
    totalMarks?: DecimalValue | null;
    deadline?: string | null;
  };
}

export interface PendingQuizAnswerItem {
  id: string;
  attemptId: string;
  questionId: string;
  answerText?: string | null;
  marksAwarded?: DecimalValue | null;
  isCorrect?: boolean | null;
  question: {
    id: string;
    questionText: string;
    questionType: QuestionType;
    marks: DecimalValue;
    orderIndex?: number | null;
  };
}

export interface PendingQuizAttemptItem {
  id: string;
  quizId: string;
  studentId: string;
  score?: DecimalValue | null;
  startedAt?: string | null;
  submittedAt?: string | null;
  isGraded: boolean;
  student: {
    id: string;
    name: string;
    email: string;
  };
  quiz: {
    id: string;
    title: string;
    totalMarks?: DecimalValue | null;
  };
  answers: PendingQuizAnswerItem[];
}

export interface GradeRecord {
  id: string;
  studentId: string;
  quizAttemptId?: string | null;
  submissionId?: string | null;
  marksObtained?: DecimalValue | null;
  feedback?: string | null;
  gradedBy?: string | null;
  isPublished: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface StudentGradeItem extends GradeRecord {
  quizAttempt?: {
    id: string;
    score?: DecimalValue | null;
    submittedAt?: string | null;
    quiz: {
      id: string;
      title: string;
      totalMarks?: DecimalValue | null;
      passingMarks?: DecimalValue | null;
    };
  } | null;
  submission?: {
    id: string;
    submissionText?: string | null;
    fileUrl?: string | null;
    status: SubmissionStatus;
    submittedAt?: string | null;
    assignment: {
      id: string;
      title: string;
      totalMarks?: DecimalValue | null;
      deadline?: string | null;
    };
  } | null;
  grader?: {
    id: string;
    name: string;
  } | null;
}

export interface GradeSubmissionPayload {
  marksObtained: number;
  feedback?: string;
}

export interface GradeQuizAnswerPayload {
  marksAwarded: number;
  feedback?: string;
}

export type GradeQuizAnswerResponse =
  | GradeRecord
  | { message: string; marksAwarded: number };

export function isGradeRecord(
  val: GradeQuizAnswerResponse | null | undefined,
): val is GradeRecord {
  return typeof val === "object" && val !== null && "id" in val;
}

export interface PublishGradePayload {
  isPublished: boolean;
}
