export type QuestionType =
  | "MCQ"
  | "TRUE_FALSE"
  | "SHORT_ANSWER"
  | "LONG_ANSWER";

export type DecimalValue = number | string;

export interface QuizQuestionOption {
  id: string;
  questionId: string;
  optionText: string;
  isCorrect?: boolean;
}

export interface QuizQuestion {
  id: string;
  quizId: string;
  questionText: string;
  questionType: QuestionType;
  marks: DecimalValue;
  orderIndex?: number | null;
  options: QuizQuestionOption[];
}

export interface QuizSummary {
  id: string;
  lessonId: string;
  title: string;
  description?: string | null;
  totalMarks?: DecimalValue | null;
  passingMarks?: DecimalValue | null;
  timeLimit?: number | null;
  createdAt: string;
  _count?: {
    questions: number;
    attempts: number;
  };
}

export interface QuizDetail extends QuizSummary {
  questions: QuizQuestion[];
}

export interface ListLessonQuizzesQuery {
  page?: number;
  limit?: number;
}

export interface CreateQuizPayload {
  lessonId: string;
  title: string;
  description?: string;
  totalMarks?: number;
  passingMarks?: number;
  timeLimit?: number;
}

export interface UpdateQuizPayload {
  title?: string;
  description?: string | null;
  totalMarks?: number | null;
  passingMarks?: number | null;
  timeLimit?: number | null;
}

export interface CreateQuestionOptionPayload {
  optionText: string;
  isCorrect: boolean;
}

export interface UpdateQuestionOptionPayload {
  optionText?: string;
  isCorrect?: boolean;
}

export interface CreateQuestionPayload {
  questionText: string;
  questionType: QuestionType;
  marks: number;
  orderIndex?: number;
  options?: CreateQuestionOptionPayload[];
}

export interface UpdateQuestionPayload {
  questionText?: string;
  marks?: number;
  orderIndex?: number | null;
}

export interface DraftQuestionOption {
  id?: string;
  clientId: string;
  optionText: string;
  isCorrect: boolean;
}

export interface SyncQuestionChangesPayload {
  question: QuizQuestion;
  questionText: string;
  marks: number;
  options: DraftQuestionOption[];
}

export interface QuizAttemptRecord {
  id: string;
  quizId: string;
  studentId: string;
  score?: DecimalValue | null;
  startedAt?: string | null;
  submittedAt?: string | null;
  isGraded: boolean;
}

export interface SubmitQuizAnswerInput {
  questionId: string;
  selectedOptionId?: string;
  answerText?: string;
}

export interface SubmitQuizAttemptPayload {
  answers: SubmitQuizAnswerInput[];
}

export interface SubmitQuizAttemptResult {
  attempt: QuizAttemptRecord;
  autoGraded: boolean;
  message: string;
}
