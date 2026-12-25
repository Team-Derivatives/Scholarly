import { z } from "zod";

export const inviteUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(150, "Full name must be 150 characters or fewer."),
  email: z.string().trim().email("Please enter a valid email address."),
  password: z
    .string()
    .min(8, "Temporary password must be at least 8 characters."),
  role: z.enum(["ADMIN", "INSTRUCTOR", "STUDENT"]),
});

export type InviteUserFormValues = z.infer<typeof inviteUserSchema>;

export const categoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters.")
    .max(150, "Category name must be 150 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(1000, "Description must be 1000 characters or fewer.")
    .optional(),
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;

export const courseFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Course title must be at least 3 characters.")
    .max(200, "Course title must be 200 characters or fewer."),
  categoryId: z
    .string()
    .trim()
    .refine(
      (val) => !val || z.string().uuid().safeParse(val).success,
      "Please select a valid category.",
    )
    .optional(),
  description: z.string().trim().max(5000).optional(),
  thumbnail: z
    .string()
    .trim()
    .max(500, "Thumbnail URL must be 500 characters or fewer.")
    .refine(
      (val) => !val || z.string().url().safeParse(val).success,
      "Thumbnail must be a valid URL.",
    )
    .optional(),
  price: z.coerce
    .number()
    .finite("Price must be a valid number.")
    .min(0, "Price cannot be negative.")
    .max(99999999.99, "Price exceeds maximum allowed value."),
});

export type CourseFormValues = z.infer<typeof courseFormSchema>;

export const refundFormSchema = z.object({
  amount: z.coerce
    .number()
    .finite("Amount must be a valid number.")
    .positive("Refund amount must be greater than zero."),
  reason: z
    .string()
    .trim()
    .min(3, "Please provide a brief reason (at least 3 characters).")
    .max(255, "Reason must be 255 characters or fewer."),
});

export type RefundFormValues = z.infer<typeof refundFormSchema>;

export const profileUpdateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(150, "Full name must be 150 characters or fewer."),
  bio: z
    .string()
    .trim()
    .max(500, "Bio must be 500 characters or fewer.")
    .optional(),
});

export type ProfileUpdateFormValues = z.infer<typeof profileUpdateSchema>;

export const aiReviewSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED", "OVERRIDDEN"]),
  finalScore: z.coerce
    .number()
    .finite()
    .min(0, "Score cannot be negative.")
    .optional(),
  feedback: z.string().trim().max(2000).optional(),
});

export type AiReviewFormValues = z.infer<typeof aiReviewSchema>;
