import z from "zod";
import {
  ai_evaluation_status,
  ai_generation_type,
} from "../../../generated/prisma/enums.js";

export const AiUuidParamZodSchema = z.uuid("Id Must Be A Valid UUID");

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

// AIEvaluation
export const CreateAIEvaluationZodSchema = z.object({
  studentId: z.uuid("Student Id Must Be A Valid UUID").optional(),
  attemptId: z.uuid("Attempt Id Must Be A Valid UUID").optional(),
  submissionId: z.uuid("Submission Id Must Be A Valid UUID").optional(),
  questionText: z
    .string("Question Text Is Required")
    .trim()
    .min(1, "Question Text Cannot Be Empty")
    .max(4000, "Question Text Cannot Be Longer Than 4000 Characters"),
  studentAnswer: z
    .string("Student Answer Is Required")
    .trim()
    .min(1, "Student Answer Cannot Be Empty")
    .max(8000, "Student Answer Cannot Be Longer Than 8000 Characters"),
  rubric: z.string().trim().max(4000).optional(),
  maxScore: z.number().positive().max(10000).optional(),
});

export const ReviewAIEvaluationZodSchema = z.object({
  status: z.enum([
    ai_evaluation_status.APPROVED,
    ai_evaluation_status.REJECTED,
    ai_evaluation_status.OVERRIDDEN,
  ]),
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