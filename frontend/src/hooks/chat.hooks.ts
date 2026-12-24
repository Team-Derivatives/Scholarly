import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  CHAT_MESSAGE_MAX_LENGTH,
  createChatSession,
  deleteChatSession,
  deriveSessionTitle,
  formatLessonPrefixedMessage,
  getChatMessages,
  getChatSessions,
  streamChatMessage,
} from "@/api/chat.api";
import { getAdminApiError } from "@/hooks/admin.hooks";
import type {
  ChatLessonSource,
  ChatMessage,
  CreateChatSessionPayload,
} from "@/types/chat.types";
import type { ApiResponse } from "@/types/common.types";

export const chatKeys = {
  sessions: (courseId: string) =>
    ["student", "chat", "sessions", courseId] as const,
  messages: (sessionId: string | null) =>
    ["student", "chat", "messages", sessionId] as const,
};

export const useChatSessions = (courseId: string, limit = 12) => {
  return useInfiniteQuery({
    queryKey: chatKeys.sessions(courseId),
    queryFn: ({ pageParam }) =>
      getChatSessions({ courseId, page: pageParam, limit }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const meta = lastPage.meta;
      if (!meta) return undefined;
      return meta.page < meta.totalPages ? meta.page + 1 : undefined;
    },
    enabled: Boolean(courseId),
    retry: false,
  });
};

export const useChatMessages = (sessionId: string | null) => {
  return useQuery({
    queryKey: chatKeys.messages(sessionId),
    queryFn: () => getChatMessages(sessionId as string),
    enabled: Boolean(sessionId),
    retry: false,
  });
};

export const useCreateChatSession = (courseId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateChatSessionPayload) =>
      createChatSession(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: chatKeys.sessions(courseId) });
    },
    onError: (error) => {
      toast.error("Could not start chat", {
        description: getAdminApiError(error, "Please try again."),
      });
    },
  });
};

export const useDeleteChatSession = (courseId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (sessionId: string) => deleteChatSession(sessionId),
    onSuccess: (_, sessionId) => {
      queryClient.removeQueries({ queryKey: chatKeys.messages(sessionId) });
      queryClient.invalidateQueries({ queryKey: chatKeys.sessions(courseId) });
      toast.success("Chat deleted");
    },
    onError: (error) => {
      toast.error("Could not delete chat", {
        description: getAdminApiError(error, "Please try again."),
      });
    },
  });
};

export interface StreamErrorState {
  message: string;
  retryRawText: string;
  retryFormattedMessage: string;
  sessionId: string | null;
}

export interface InterruptedMessageState {
  sessionId: string;
  userMessage: string;
  partialText: string;
}

export function useChatStream(courseId: string) {
  const queryClient = useQueryClient();
  const abortRef = useRef<AbortController | null>(null);
  const streamTextRef = useRef("");

  const [streamingSessionId, setStreamingSessionId] = useState<string | null>(
    null,
  );
  const [pendingUserMessage, setPendingUserMessage] = useState<string | null>(
    null,
  );
  const [streamingText, setStreamingText] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [interruptedMessage, setInterruptedMessage] =
    useState<InterruptedMessageState | null>(null);
  const [streamError, setStreamError] = useState<StreamErrorState | null>(null);
  const [sourcesByMessageId, setSourcesByMessageId] = useState<
    Record<string, ChatLessonSource[]>
  >({});

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const clearTransientState = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    streamTextRef.current = "";
    setStreamingSessionId(null);
    setPendingUserMessage(null);
    setStreamingText("");
    setIsStreaming(false);
    setInterruptedMessage(null);
    setStreamError(null);
  }, []);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const sendMessage = useCallback(
    async ({
      sessionId,
      rawText,
      lessonTitle,
      includeLessonContext,
      formattedOverride,
      onSessionCreated,
    }: {
      sessionId: string | null;
      rawText: string;
      lessonTitle?: string | null;
      includeLessonContext?: boolean;
      formattedOverride?: string;
      onSessionCreated?: (newSessionId: string) => void;
    }): Promise<boolean> => {
      const trimmedRaw = rawText.trim();
      if (!trimmedRaw || isStreaming) return false;

      const formatted =
        formattedOverride ??
        formatLessonPrefixedMessage(
          trimmedRaw,
          includeLessonContext ? lessonTitle : null,
        );

      if (formatted.length > CHAT_MESSAGE_MAX_LENGTH) {
        setStreamError({
          message: `Message exceeds the ${CHAT_MESSAGE_MAX_LENGTH}-character limit.`,
          retryRawText: trimmedRaw,
          retryFormattedMessage: formatted,
          sessionId,
        });
        return false;
      }

      setStreamError(null);
      setInterruptedMessage(null);
      setPendingUserMessage(formatted);
      setStreamingText("");
      streamTextRef.current = "";
      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      let activeId = sessionId;

      try {
        if (!activeId) {
          const created = await createChatSession({
            courseId,
            title: deriveSessionTitle(trimmedRaw),
          });
          activeId = created.data.id;
          // Seed empty message cache so lazy creation never flashes a loading state.
          queryClient.setQueryData<ApiResponse<ChatMessage[]>>(
            chatKeys.messages(activeId),
            {
              success: true,
              message: "",
              data: [],
            },
          );
          queryClient.invalidateQueries({
            queryKey: chatKeys.sessions(courseId),
          });
          onSessionCreated?.(activeId);
        }

        if (controller.signal.aborted) {
          throw new DOMException("Aborted", "AbortError");
        }

        setStreamingSessionId(activeId);

        const doneData = await streamChatMessage({
          sessionId: activeId,
          message: formatted,
          signal: controller.signal,
          onToken: (token) => {
            streamTextRef.current += token;
            setStreamingText(streamTextRef.current);
          },
        });

        if (doneData) {
          if (doneData.sources?.length) {
            setSourcesByMessageId((prev) => ({
              ...prev,
              [doneData.aiMessage.id]: doneData.sources,
            }));
          }

          queryClient.setQueryData<ApiResponse<ChatMessage[]>>(
            chatKeys.messages(activeId),
            (old) => {
              const existing = old?.data ?? [];
              const nextIds = new Set(existing.map((m) => m.id));
              const appended: ChatMessage[] = [];
              if (!nextIds.has(doneData.userMessage.id)) {
                appended.push(doneData.userMessage);
              }
              if (!nextIds.has(doneData.aiMessage.id)) {
                appended.push(doneData.aiMessage);
              }
              return {
                success: old?.success ?? true,
                message: old?.message ?? "",
                meta: old?.meta,
                data: [...existing, ...appended],
              };
            },
          );
        } else {
          queryClient.invalidateQueries({
            queryKey: chatKeys.messages(activeId),
          });
        }

        queryClient.invalidateQueries({
          queryKey: chatKeys.sessions(courseId),
        });

        setPendingUserMessage(null);
        setStreamingText("");
        streamTextRef.current = "";
        setStreamingSessionId(null);
        setIsStreaming(false);
        return true;
      } catch (error) {
        const isAbort =
          controller.signal.aborted ||
          (error instanceof DOMException && error.name === "AbortError") ||
          (error instanceof Error && error.name === "AbortError");

        if (isAbort) {
          const partial = streamTextRef.current;
          if (activeId) {
            setInterruptedMessage({
              sessionId: activeId,
              userMessage: formatted,
              partialText: partial,
            });
            // Backend persists userMessage before streaming starts.
            queryClient.invalidateQueries({
              queryKey: chatKeys.messages(activeId),
            });
          }
          setPendingUserMessage(null);
          setStreamingText("");
          streamTextRef.current = "";
          setIsStreaming(false);
          return false;
        }

        setPendingUserMessage(null);
        setStreamingText("");
        streamTextRef.current = "";
        setIsStreaming(false);
        setStreamError({
          message: getAdminApiError(
            error,
            "Chat is temporarily unavailable. Please try again later.",
          ),
          retryRawText: trimmedRaw,
          retryFormattedMessage: formatted,
          sessionId: activeId,
        });
        return false;
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    },
    [courseId, isStreaming, queryClient],
  );

  return {
    streamingSessionId,
    pendingUserMessage,
    streamingText,
    isStreaming,
    interruptedMessage,
    streamError,
    sourcesByMessageId,
    sendMessage,
    stopStreaming,
    clearTransientState,
  };
}
