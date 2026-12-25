import { z } from "zod";

export const instructorAnalyticsQuerySchema = z.object({
  courseId: z.string().uuid().optional(),
});

export const adminAnalyticsQuerySchema = z.object({
  from: z
    .string()
    .datetime({ offset: true })
    .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/))
    .optional(),
  to: z
    .string()
    .datetime({ offset: true })
    .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/))
    .optional(),
});

export type InstructorAnalyticsQuery = z.infer<typeof instructorAnalyticsQuerySchema>;
export type AdminAnalyticsQuery = z.infer<typeof adminAnalyticsQuerySchema>;