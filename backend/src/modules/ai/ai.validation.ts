import z from "zod";
import {
  ai_evaluation_status,
  ai_generation_type,
} from "../../../generated/prisma/enums.js";

// AIGeneration
export const CreateAIGenerationZodSchema = z.object({
  lessonId: z.uuid("Lesson Id Must Be A Valid UUID"),
  type: z.enum(ai_generation_type),
  prompt: z
    .string("Prompt Must Be A String")
    .trim()
    .min(1, "Prompt Cannot Be Empty")
    .max(2000, "Prompt Cannot Be Longer Than 2000 Characters")
    .optional(),
  saveToLessonSummary: z.boolean().optional(),
});

export const GeneratedQuizOutputZodSchema = z.object({
  questions: z
    .array(
      z.object({
        questionText: z.string().min(1),
        questionType: z.enum(["MCQ", "TRUE_FALSE"]).default("MCQ"),
        marks: z.number().positive().default(1),
        options: z
          .array(
            z.object({
              optionText: z.string().min(1),
              isCorrect: z.boolean(),
            }),
          )
          .min(2),
      }),
    )
    .min(1),
});

export const GeneratedQuestionsOutputZodSchema = z.object({
  questions: z
    .array(
      z.object({
        questionText: z.string().min(1),
        sampleAnswer: z.string().min(1),
      }),
    )
    .min(1),
});

// AIEvaluation
export const CreateAIEvaluationZodSchema = z
  .object({
    studentId: z.uuid("Student Id Must Be A Valid UUID").optional(),
    attemptId: z.uuid("Attempt Id Must Be A Valid UUID").optional(),
    submissionId: z.uuid("Submission Id Must Be A Valid UUID").optional(),
    questionText: z
      .string("Question Text Must Be A String")
      .trim()
      .min(1, "Question Text Cannot Be Empty")
      .max(4000, "Question Text Cannot Be Longer Than 4000 Characters")
      .optional(),
    studentAnswer: z
      .string("Student Answer Must Be A String")
      .trim()
      .min(1, "Student Answer Cannot Be Empty")
      .max(8000, "Student Answer Cannot Be Longer Than 8000 Characters")
      .optional(),
    rubric: z.string().trim().max(4000).optional(),
    maxScore: z.number().positive().max(10000).optional(),
  })
  .refine(
    (data) =>
      Boolean(data.attemptId || data.submissionId) ||
      Boolean(data.questionText && data.studentAnswer && data.studentId),
    {
      message:
        "Provide attemptId or submissionId, or provide studentId, questionText, and studentAnswer",
    },
  );

export const ReviewAIEvaluationZodSchema = z.object({
  status: z.enum([
    ai_evaluation_status.APPROVED,
    ai_evaluation_status.REJECTED,
    ai_evaluation_status.OVERRIDDEN,
  ]),
  finalScore: z.number().min(0).max(999999.99).optional(),
  suggestedScore: z.number().min(0).max(999999.99).optional(),
  feedback: z.string().trim().max(5000).optional(),
});

// LearningGap
export const CreateLearningGapZodSchema = z.object({
  studentId: z.uuid("Student Id Must Be A Valid UUID"),
  courseId: z.uuid("Course Id Must Be A Valid UUID"),
  lessonId: z.uuid("Lesson Id Must Be A Valid UUID").optional(),
  topic: z.string().trim().min(1).max(255).optional(),
  description: z.string().trim().max(4000).optional(),
  masteryScore: z.number().min(0).max(100).optional(),
});

export const UpdateLearningGapZodSchema = z.object({
  topic: z.string().trim().min(1).max(255).optional(),
  description: z.string().trim().max(4000).optional(),
  masteryScore: z.number().min(0).max(100).optional(),
});

export const DetectLearningGapsZodSchema = z.object({
  studentId: z.uuid("Student Id Must Be A Valid UUID").optional(),
  courseId: z.uuid("Course Id Must Be A Valid UUID").optional(),
});

// Recommendation
export const CreateRecommendationZodSchema = z.object({
  studentId: z.uuid("Student Id Must Be A Valid UUID"),
  courseId: z.uuid("Course Id Must Be A Valid UUID").optional(),
  lessonId: z.uuid("Lesson Id Must Be A Valid UUID").optional(),
  title: z
    .string("Title Is Required")
    .trim()
    .min(1, "Title Cannot Be Empty")
    .max(255, "Title Cannot Be Longer Than 255 Characters"),
  reason: z.string().trim().max(4000).optional(),
});

export const UpdateRecommendationStatusZodSchema = z.object({
  isCompleted: z.boolean("isCompleted Must Be A Boolean"),
});
