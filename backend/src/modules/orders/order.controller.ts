import type { NextFunction, Response } from "express";
import httpStatus from "http-status";
import { z } from "zod";
import { sendResponse } from "../../app/utils/sendResponse.js";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { getMyOrders, getOrder } from "./order.history.js";
import { createOrderSchema } from "./order.validation.js";
import { createOrderService } from "./order.service.js";

const pageSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
});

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

export const getMyOrdersController = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { page, limit } = pageSchema.parse(req.query);
    const { data, meta } = await getMyOrders(req.user!.id, page, limit);

    sendResponse(res, { statusCode: httpStatus.OK, message: "Orders retrieved", data, meta });
  } catch (error) {
    next(error);
  }
};

export const getOrderController = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const orderId = z.string().uuid().parse(req.params.orderId);
    const data = await getOrder(orderId, req.user!.id, req.user!.role === "ADMIN");

    sendResponse(res, { statusCode: httpStatus.OK, message: "Order retrieved", data });
  } catch (error) {
    next(error);
  }
};