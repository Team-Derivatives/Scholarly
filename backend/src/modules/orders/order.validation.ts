import { z } from "zod";

export const PaymentGatewayEnum = z.enum([
  "SSLCOMMERZ",
  "STRIPE",
  "BKASH",
  "NAGAD",
]);

export const createOrderSchema = z.object({
  body: z.object({
    courseIds: z
      .array(z.string().uuid("Invalid course ID format"))
      .min(1, "At least one course is required")
      .max(20, "Cannot checkout more than 20 courses at once"),
    idempotencyKey: z
      .string()
      .trim()
      .min(8, "Idempotency key must be at least 8 characters")
      .max(255, "Idempotency key is too long"),
    gateway: PaymentGatewayEnum,
  }),
});