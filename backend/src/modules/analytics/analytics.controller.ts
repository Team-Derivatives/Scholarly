import type { Request, Response } from "express";
import httpStatus from "http-status";
import type { z } from "zod";
import { AppError } from "../../utils/AppError.js";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { AnalyticsService } from "./analytics.service.js";
import {
  adminAnalyticsQuerySchema,
  instructorAnalyticsQuerySchema,
} from "./analytics.validation.js";

const parseInput = async <T extends z.ZodType>(
  schema: T,
  data: unknown,
): Promise<z.infer<T>> => {
  const result = await schema.safeParseAsync(data ?? {});
  if (!result.success) {
    const formattedErrors = result.error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    }));
    throw new AppError(httpStatus.BAD_REQUEST, "Validation Error", formattedErrors);
  }
  return result.data;
};

const getActor = (req: Request) => {
  const authReq = req as AuthenticatedRequest;
  if (!authReq.user?.id || !authReq.user?.role) {
    throw new AppError(httpStatus.UNAUTHORIZED, "Authentication required");
  }
  return authReq.user;
};

const getStudentAnalytics = catchAsync(async (req: Request, res: Response) => {
  const actor = getActor(req);
  const data = await AnalyticsService.getStudentAnalytics(actor.id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    message: "Student analytics retrieved successfully",
    data,
  });
});

const getInstructorAnalytics = catchAsync(async (req: Request, res: Response) => {
  const actor = getActor(req);
  const query = await parseInput(instructorAnalyticsQuerySchema, req.query);
  const data = await AnalyticsService.getInstructorAnalytics(actor.id, query);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    message: "Instructor analytics retrieved successfully",
    data,
  });
});

const getAdminAnalytics = catchAsync(async (req: Request, res: Response) => {
  const query = await parseInput(adminAnalyticsQuerySchema, req.query);
  const data = await AnalyticsService.getAdminAnalytics(query);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    message: "Admin analytics retrieved successfully",
    data,
  });
});

export const AnalyticsController = {
  getStudentAnalytics,
  getInstructorAnalytics,
  getAdminAnalytics,
};