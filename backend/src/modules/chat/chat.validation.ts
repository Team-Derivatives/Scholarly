import z from "zod";

export const UuidParamZodSchema = z.uuid("Id Must Be A Valid UUID");

export const CreateChatSessionZodSchema = z.object({
  courseId: z.uuid("Course Id Must Be A Valid UUID").optional(),
  title: z
    .string("Title Must Be A String")
    .trim()
    .min(1, "Title Cannot Be Empty")
    .max(255, "Title Cannot Be Longer Than 255 Characters")
    .optional(),
});

export const SendChatMessageZodSchema = z.object({
  message: z
    .string("Message Is Required")
    .trim()
    .min(1, "Message Cannot Be Empty")
    .max(1000, "Message Cannot Be Longer Than 1000 Characters"),
});