import type {
  AiEvaluation,
  AiEvaluationStatus,
  ReviewAiEvaluationPayload,
} from "./admin.types";

export type { AiEvaluation, AiEvaluationStatus, ReviewAiEvaluationPayload };

export type AiGenerationType = "SUMMARY" | "QUIZ" | "QUESTION";

export interface GeneratedQuizOption {
  optionText: string;
  isCorrect: boolean;
}

export interface GeneratedQuizQuestion {
  questionText: string;
  questionType: "MCQ" | "TRUE_FALSE";
  marks: number;
  options: GeneratedQuizOption[];
}

export interface GeneratedQuizOutput {
  questions: GeneratedQuizQuestion[];
}

export interface GeneratedPracticeQuestion {
  questionText: string;
  sampleAnswer: string;
}

export interface GeneratedQuestionsOutput {
  questions: GeneratedPracticeQuestion[];
}

export interface AiGenerationRecord {
  id: string;
  userId: string;
  lessonId?: string | null;
  type: AiGenerationType;
  prompt?: string | null;
  generatedContent?: string | null;
  parsedContent?: unknown;
  modelName?: string | null;
  createdAt: string;
}

export interface CreateAiGenerationPayload {
  lessonId: string;
  type: AiGenerationType;
  prompt?: string;
  saveToLessonSummary?: boolean;
}

export interface ListAiGenerationsParams {
  lessonId?: string;
  type?: AiGenerationType;
  page?: number;
  limit?: number;
}

export interface CreateAiEvaluationPayload {
  studentId?: string;
  attemptId?: string;
  submissionId?: string;
  questionText?: string;
  studentAnswer?: string;
  rubric?: string;
  maxScore?: number;
}

export interface ListAiEvaluationsParams {
  studentId?: string;
  status?: AiEvaluationStatus;
  attemptId?: string;
  submissionId?: string;
  page?: number;
  limit?: number;
}

// ── Learning Gaps & Recommendations (SCH-58) ─────────────────────────────────

export interface AiCourseRef {
  id: string;
  title: string;
  slug: string;
}

export interface AiLessonRef {
  id: string;
  title: string;
}

export interface LearningGapRecord {
  id: string;
  studentId: string;
  courseId: string;
  lessonId?: string | null;
  topic?: string | null;
  description?: string | null;
  masteryScore?: number | string | null;
  detectedAt: string;
  course?: AiCourseRef | null;
  lesson?: AiLessonRef | null;
}

export interface RecommendationRecord {
  id: string;
  studentId: string;
  courseId?: string | null;
  lessonId?: string | null;
  title?: string | null;
  reason?: string | null;
  isCompleted: boolean;
  createdAt: string;
  course?: AiCourseRef | null;
  lesson?: AiLessonRef | null;
}

export interface ListMyLearningGapsParams {
  courseId?: string;
  lessonId?: string;
  page?: number;
  limit?: number;
}

export interface ListMyRecommendationsParams {
  courseId?: string;
  isCompleted?: boolean;
  page?: number;
  limit?: number;
}
