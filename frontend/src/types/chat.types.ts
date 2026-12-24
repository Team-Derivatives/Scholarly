export type ChatSender = "STUDENT" | "AI";

export interface ChatSession {
  id: string;
  studentId: string;
  courseId: string | null;
  title: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  chatSessionId: string;
  sender: ChatSender;
  message: string;
  createdAt: string;
}

export interface ChatLessonSource {
  id: string;
  title: string;
  moduleId: string;
  courseId: string;
}

export interface ChatReplyData {
  sessionId: string;
  userMessage: ChatMessage;
  aiMessage: ChatMessage;
  sources: ChatLessonSource[];
}

export interface CreateChatSessionPayload {
  courseId?: string;
  title?: string;
}

export type ChatSseEvent =
  | { type: "token"; token: string }
  | { type: "done"; data: ChatReplyData }
  | { type: "error"; message: string };
