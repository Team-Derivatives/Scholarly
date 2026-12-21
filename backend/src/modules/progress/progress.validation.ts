import { z } from "zod";

export const courseIdParamSchema = z.object({
	courseId: z.uuid("Invalid course ID"),
});

export const lessonIdParamSchema = z.object({
	lessonId: z.uuid("Invalid lesson ID"),
});

export const updateLessonProgressSchema = z.object({
	progressPercentage: z
		.number({ message: "progressPercentage must be a number" })
		.finite("progressPercentage must be a finite number")
		.min(0, "progressPercentage must be at least 0")
		.max(100, "progressPercentage cannot exceed 100"),
	isCompleted: z.boolean().optional(),
});

export type UpdateLessonProgressInput = z.infer<
	typeof updateLessonProgressSchema
>;
