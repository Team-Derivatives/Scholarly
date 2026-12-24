import type { NextFunction, Response } from "express";
import httpStatus from "http-status";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { createOrderSchema } from "./order.validation.js";
import { createOrderService } from "./order.service.js";

export const createOrderController = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.user?.id) {
      return res.status(httpStatus.UNAUTHORIZED).json({
        success: false,
        error: { code: "UNAUTHORIZED", message: "Authentication required" },
      });
    }

    const parsed = createOrderSchema.parse({ body: req.body });
    const result = await createOrderService(req.user.id, parsed.body);

    return res.status(httpStatus.CREATED).json({
      success: true,
      message: result.idempotentReplay
        ? "Existing order returned for idempotencyKey"
        : "Order created successfully",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};