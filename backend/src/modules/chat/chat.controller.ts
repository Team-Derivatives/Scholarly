import type { Response } from "express";
import httpStatus from "http-status";
import { AppError } from "../../utils/AppError";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import type { AuthenticatedRequest } from "../auth/auth.middleware";
import { ChatServices } from "./chat.service";

const parsePositiveInt = (value: unknown, fallback: number): number => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

const getAuthenticatedUserId = (req: AuthenticatedRequest): string => {
  if (!req.user?.id) {
    throw new AppError(httpStatus.UNAUTHORIZED, "Authentication required");
  }
  return req.user.id;
};

const createSession = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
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
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    const { courseId, page, limit } = req.query;

    const result = await ChatServices.getSessions(userId, {
      courseId: typeof courseId === "string" ? courseId : undefined,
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
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    const sessionId = req.params.sessionId as string;
    await ChatServices.deleteSession(userId, sessionId);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      message: "Chat session deleted successfully",
      data: null,
    });
  },
);

const getMessages = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    const sessionId = req.params.sessionId as string;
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
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    const sessionId = req.params.sessionId as string;
    const wantsStream = req.headers.accept?.includes("text/event-stream");

    if (wantsStream) {
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");
      res.flushHeaders?.();

      try {
        const result = await ChatServices.sendMessageStream(
          userId,
          sessionId,
          req.body,
          (token) => {
            if (!res.writableEnded) {
              res.write(`data: ${JSON.stringify({ type: "token", token })}\n\n`);
            }
          },
        );

        if (!res.writableEnded) {
          res.write(
            `data: ${JSON.stringify({ type: "done", data: result })}\n\n`,
          );
        }
      } catch (error) {
        if (!res.writableEnded) {
          const message =
            error instanceof Error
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