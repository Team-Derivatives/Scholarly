import type { Request, Response } from "express";
import httpStatus from "http-status";
import type { user_role } from "../../../generated/prisma/enums.js";
import { AppError } from "../../utils/AppError.js";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { ChatServices } from "./chat.service.js";
import { UuidParamZodSchema } from "./chat.validation.js";

type TAuthenticatedRequest = Request & {
  user?: {
    id: string;
    role: user_role;
  };
};

const parsePositiveInt = (value: unknown, fallback: number): number => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

const parseUuidParam = (value: unknown, label: string): string => {
  const parsed = UuidParamZodSchema.safeParse(value);
  if (!parsed.success) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      `${label} must be a valid UUID`,
    );
  }
  return parsed.data;
};

const getAuthenticatedUserId = (req: TAuthenticatedRequest): string => {
  if (!req.user?.id) {
    throw new AppError(httpStatus.UNAUTHORIZED, "Authentication required");
  }
  return req.user.id;
};

const createSession = catchAsync(
  async (req: TAuthenticatedRequest, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    const result = await ChatServices.createSession(userId, req.body);

    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      message: "Chat session created successfully",
      data: result,
    });
  },
);

const getSessions = catchAsync(
  async (req: TAuthenticatedRequest, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    const { courseId, page, limit } = req.query;

    const result = await ChatServices.getSessions(userId, {
      courseId:
        typeof courseId === "string"
          ? parseUuidParam(courseId, "Course Id")
          : undefined,
      page: parsePositiveInt(page, 1),
      limit: parsePositiveInt(limit, 12),
    });

    sendResponse(res, {
      statusCode: httpStatus.OK,
      message: "Chat sessions retrieved successfully",
      data: result.data,
      meta: result.meta,
    });
  },
);

const deleteSession = catchAsync(
  async (req: TAuthenticatedRequest, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    const sessionId = parseUuidParam(req.params.sessionId, "Session Id");
    await ChatServices.deleteSession(userId, sessionId);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      message: "Chat session deleted successfully",
      data: null,
    });
  },
);

const getMessages = catchAsync(
  async (req: TAuthenticatedRequest, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    const sessionId = parseUuidParam(req.params.sessionId, "Session Id");
    const { page, limit } = req.query;

    const result = await ChatServices.getMessages(userId, sessionId, {
      page: parsePositiveInt(page, 1),
      limit: parsePositiveInt(limit, 20),
    });

    sendResponse(res, {
      statusCode: httpStatus.OK,
      message: "Chat messages retrieved successfully",
      data: result.data,
      meta: result.meta,
    });
  },
);

const sendMessage = catchAsync(
  async (req: TAuthenticatedRequest, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    const sessionId = parseUuidParam(req.params.sessionId, "Session Id");
    const wantsStream = req.headers.accept?.includes("text/event-stream");

    if (wantsStream) {
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");
      res.flushHeaders?.();

      let clientDisconnected = false;
      req.on("close", () => {
        clientDisconnected = true;
      });

      try {
        const result = await ChatServices.sendMessageStream(
          userId,
          sessionId,
          req.body,
          (token) => {
            if (!clientDisconnected && !res.writableEnded) {
              res.write(`data: ${JSON.stringify({ type: "token", token })}\n\n`);
            }
          },
        );

        if (!clientDisconnected && !res.writableEnded) {
          res.write(
            `data: ${JSON.stringify({ type: "done", data: result })}\n\n`,
          );
        }
      } catch (error) {
        if (!clientDisconnected && !res.writableEnded) {
          const message =
            error instanceof AppError
              ? error.message
              : "Chat is temporarily unavailable. Please try again later";
          res.write(`data: ${JSON.stringify({ type: "error", message })}\n\n`);
        }
      } finally {
        if (!res.writableEnded) {
          res.end();
        }
      }
      return;
    }

    const result = await ChatServices.sendMessage(userId, sessionId, req.body);

    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      message: "Chat reply generated successfully",
      data: result,
    });
  },
);

export const ChatController = {
  createSession,
  getSessions,
  deleteSession,
  getMessages,
  sendMessage,
};