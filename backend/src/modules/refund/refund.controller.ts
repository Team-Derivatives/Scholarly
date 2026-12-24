import type { NextFunction, Response } from "express";
import httpStatus from "http-status";
import { z } from "zod";
import { sendResponse } from "../../app/utils/sendResponse.js";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { createRefund, getRefunds } from "./refund.service.js";

const refundSchema = z.object({
  amount: z.number().positive().optional(),
  reason: z.string().trim().min(3).max(255),
});

const pageSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
});

export const createRefundController = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const paymentId = z.string().uuid().parse(req.params.paymentId);
    const { amount, reason } = refundSchema.parse(req.body);
    const data = await createRefund(paymentId, reason, amount);

    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      message: data.status === "PENDING" ? "Refund is processing" : "Refund completed",
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const getRefundsController = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { page, limit } = pageSchema.parse(req.query);
    const { data, meta } = await getRefunds(page, limit);

    sendResponse(res, { statusCode: httpStatus.OK, message: "Refunds retrieved", data, meta });
  } catch (error) {
    next(error);
  }
};