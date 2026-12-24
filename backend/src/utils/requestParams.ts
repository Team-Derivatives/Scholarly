import httpStatus from "http-status";
import z from "zod";
import { AppError } from "./AppError.js";

const UuidSchema = z.uuid("Id Must Be A Valid UUID");

export const parsePositiveInt = (value: unknown, fallback: number): number => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

export const parseUuidParam = (value: unknown, label: string): string => {
  const parsed = UuidSchema.safeParse(value);
  if (!parsed.success) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      `${label} must be a valid UUID`,
    );
  }
  return parsed.data;
};
