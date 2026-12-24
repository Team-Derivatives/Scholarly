import { Router } from "express";
import { user_role } from "../../../generated/prisma/enums";
import { checkAuth } from "../../middlewares/checkAuth";
import { validateRequest } from "../../middlewares/validateRequest";
import { ChatController } from "./chat.controller";
import {
  CreateChatSessionZodSchema,
  SendChatMessageZodSchema,
} from "./chat.validation";

const router = Router();

router.use(checkAuth(user_role.STUDENT));

router.post(
  "/sessions",
  validateRequest(CreateChatSessionZodSchema),
  ChatController.createSession,
);

router.get("/sessions", ChatController.getSessions);

router.delete("/sessions/:sessionId", ChatController.deleteSession);

router.get("/sessions/:sessionId/messages", ChatController.getMessages);

router.post(
  "/sessions/:sessionId/messages",
  validateRequest(SendChatMessageZodSchema),
  ChatController.sendMessage,
);

export const ChatRoutes = router;