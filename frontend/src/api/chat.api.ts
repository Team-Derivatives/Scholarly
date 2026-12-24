import apiClient, {
  getApiBaseUrl,
  tryRefreshAccessToken,
} from "@/lib/apiClient";
import { getClientAuthToken } from "@/lib/authUtils";
import type {
  ChatMessage,
  ChatReplyData,
  ChatSession,
  ChatSseEvent,
  CreateChatSessionPayload,
} from "@/types/chat.types";
import type { ApiResponse } from "@/types/common.types";

export const CHAT_MESSAGE_MAX_LENGTH = 1000;
const CHAT_SESSION_TITLE_MAX_LENGTH = 60;
const CHAT_MESSAGES_PAGE_LIMIT = 100;
const LESSON_PREFIX_REGEX = /^\[Lesson:\s*([^\]]+)\]\r?\n([\s\S]*)$/;

export function formatLessonPrefixedMessage(
  text: string,
  lessonTitle?: string | null,
): string {
  const cleanTitle = lessonTitle?.trim();
  if (!cleanTitle) return text;
  const safeTitle = cleanTitle.replace(/[\[\]\r\n]+/g, " ").replace(/\s+/g, " ").trim();
  return safeTitle ? `[Lesson: ${safeTitle}]\n${text}` : text;
}

export function parseLessonPrefixedMessage(raw: string): {
  lessonTitle: string | null;
  body: string;
} {
  const match = raw.match(LESSON_PREFIX_REGEX);
  if (!match) return { lessonTitle: null, body: raw };
  return {
    lessonTitle: match[1].trim() || null,
    body: match[2],
  };
}

export function deriveSessionTitle(prompt: string): string {
  const { body } = parseLessonPrefixedMessage(prompt);
  const collapsed = body.replace(/\s+/g, " ").trim();
  if (!collapsed) return "New Chat";
  if (collapsed.length <= CHAT_SESSION_TITLE_MAX_LENGTH) return collapsed;
  return `${collapsed.slice(0, CHAT_SESSION_TITLE_MAX_LENGTH - 1).trimEnd()}…`;
}

export function consumeSseChunk(
  buffer: string,
  chunk: string,
): { events: ChatSseEvent[]; rest: string } {
  const combined = buffer + chunk;
  const lines = combined.split("\n");
  const rest = lines.pop() ?? "";
  const events: ChatSseEvent[] = [];

  for (const rawLine of lines) {
    const line = rawLine.replace(/\r$/, "");
    if (!line.startsWith("data:")) continue;
    const payload = line.slice(5).trim();
    if (!payload) continue;
    try {
      const parsed = JSON.parse(payload) as Partial<ChatSseEvent>;
      if (parsed.type === "token" && typeof parsed.token === "string") {
        events.push({ type: "token", token: parsed.token });
      } else if (parsed.type === "done" && parsed.data) {
        events.push({ type: "done", data: parsed.data });
      } else if (parsed.type === "error") {
        events.push({
          type: "error",
          message:
            typeof parsed.message === "string"
              ? parsed.message
              : "Chat is temporarily unavailable. Please try again later.",
        });
      }
    } catch {
      // Ignore malformed SSE lines instead of crashing the stream reader.
    }
  }

  return { events, rest };
}

export const getChatSessions = async (params: {
  courseId?: string;
  page?: number;
  limit?: number;
}): Promise<ApiResponse<ChatSession[]>> => {
  const query = new URLSearchParams();
  if (params.courseId) query.set("courseId", params.courseId);
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  const qs = query.toString();

  return apiClient(`/ai/chat/sessions${qs ? `?${qs}` : ""}`, {
    method: "GET",
  });
};

export const createChatSession = async (
  payload: CreateChatSessionPayload,
): Promise<ApiResponse<ChatSession>> => {
  return apiClient("/ai/chat/sessions", {
    method: "POST",
    body: payload,
  });
};

export const deleteChatSession = async (
  sessionId: string,
): Promise<ApiResponse<null>> => {
  return apiClient(`/ai/chat/sessions/${encodeURIComponent(sessionId)}`, {
    method: "DELETE",
  });
};

export const getChatMessages = async (
  sessionId: string,
): Promise<ApiResponse<ChatMessage[]>> => {
  const encodedId = encodeURIComponent(sessionId);
  const first = await apiClient<ApiResponse<ChatMessage[]>>(
    `/ai/chat/sessions/${encodedId}/messages?page=1&limit=${CHAT_MESSAGES_PAGE_LIMIT}`,
    { method: "GET" },
  );

  const totalPages = first.meta?.totalPages ?? 1;
  if (totalPages <= 1) return first;

  // Backend orders messages ascending, so fetch remaining pages to include newest turns.
  const restResponses = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, i) =>
      apiClient<ApiResponse<ChatMessage[]>>(
        `/ai/chat/sessions/${encodedId}/messages?page=${i + 2}&limit=${CHAT_MESSAGES_PAGE_LIMIT}`,
        { method: "GET" },
      ),
    ),
  );

  return {
    ...first,
    data: [
      ...(first.data ?? []),
      ...restResponses.flatMap((res) => res.data ?? []),
    ],
  };
};

export async function streamChatMessage({
  sessionId,
  message,
  signal,
  onToken,
  onDone,
}: {
  sessionId: string;
  message: string;
  signal?: AbortSignal;
  onToken: (token: string) => void;
  onDone?: (data: ChatReplyData) => void;
}): Promise<ChatReplyData | null> {
  const url = `${getApiBaseUrl()}/ai/chat/sessions/${encodeURIComponent(sessionId)}/messages`;

  const doFetch = (token?: string | null) => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    return fetch(url, {
      method: "POST",
      credentials: "include",
      headers,
      body: JSON.stringify({ message }),
      signal,
    });
  };

  let response = await doFetch(getClientAuthToken());
  if (response.status === 401 && typeof window !== "undefined") {
    const refreshedToken = await tryRefreshAccessToken();
    if (refreshedToken) {
      response = await doFetch(refreshedToken);
    }
  }

  if (!response.ok) {
    let errorMessage = `Request failed (${response.status})`;
    try {
      const json = (await response.json()) as {
        message?: string;
        error?: { message?: string };
      };
      errorMessage =
        json?.error?.message || json?.message || errorMessage;
    } catch {
      if (response.statusText) errorMessage = response.statusText;
    }
    throw new Error(errorMessage);
  }

  if (!response.body) {
    throw new Error("Streaming response body is empty.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let doneData: ChatReplyData | null = null;

  const handleEvents = (events: ChatSseEvent[]) => {
    for (const event of events) {
      if (event.type === "token") {
        onToken(event.token);
      } else if (event.type === "done") {
        doneData = event.data;
        onDone?.(event.data);
      } else if (event.type === "error") {
        throw new Error(event.message);
      }
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    const parsed = consumeSseChunk(buffer, chunk);
    buffer = parsed.rest;
    handleEvents(parsed.events);
  }

  const tail = decoder.decode();
  if (buffer || tail) {
    const flushed = consumeSseChunk(buffer + tail, "\n");
    handleEvents(flushed.events);
  }

  return doneData;
}
