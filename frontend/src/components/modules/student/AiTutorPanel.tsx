"use client";

import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import {
  CHAT_MESSAGE_MAX_LENGTH,
  formatLessonPrefixedMessage,
  parseLessonPrefixedMessage,
} from "@/api/chat.api";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  useChatMessages,
  useChatSessions,
  useChatStream,
  useDeleteChatSession,
} from "@/hooks/chat.hooks";
import { formatRelativeTime } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type { ChatLessonSource } from "@/types/chat.types";
import { ChatMarkdown } from "./ChatMarkdown";

interface AiTutorPanelProps {
  courseId: string;
  courseTitle: string;
  activeLessonId: string | null;
  activeLessonTitle: string | null;
  onSelectLesson: (lessonId: string) => void;
  onClose?: () => void;
}

const NEAR_BOTTOM_PX = 80;

function CopyReplyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard may be unavailable in restricted contexts.
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label="Copy response"
      className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      {copied ? (
        <>
          <Check className="size-3 text-success" />
          <span className="text-success">Copied</span>
        </>
      ) : (
        <>
          <Copy className="size-3" />
          <span>Copy</span>
        </>
      )}
    </button>
  );
}

function UserMessageBubble({ raw }: { raw: string }) {
  const { lessonTitle, body } = parseLessonPrefixedMessage(raw);
  return (
    <div className="flex flex-col items-end gap-1">
      {lessonTitle ? (
        <span className="inline-flex max-w-[85%] items-center gap-1 truncate rounded-full border border-primary/20 bg-primary/8 px-2 py-0.5 text-[10.5px] font-medium text-primary">
          <BookOpen className="size-2.5 shrink-0" />
          <span className="truncate">{lessonTitle}</span>
        </span>
      ) : null}
      <div className="max-w-[88%] whitespace-pre-wrap break-words rounded-[12px] rounded-tr-[4px] bg-primary px-3.5 py-2.5 text-[13px] leading-[1.5] text-primary-foreground">
        {body}
      </div>
    </div>
  );
}

function SourceChips({
  sources,
  onSelectLesson,
}: {
  sources: ChatLessonSource[];
  onSelectLesson: (lessonId: string) => void;
}) {
  if (!sources.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5 pt-2">
      {sources.map((source) => (
        <button
          key={source.id}
          type="button"
          onClick={() => onSelectLesson(source.id)}
          className="inline-flex max-w-full cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
        >
          <BookOpen className="size-2.5 shrink-0" />
          <span className="truncate">{source.title}</span>
        </button>
      ))}
    </div>
  );
}

export function AiTutorPanel({
  courseId,
  courseTitle,
  activeLessonId,
  activeLessonTitle,
  onSelectLesson,
  onClose,
}: AiTutorPanelProps) {
  const sessionsQuery = useChatSessions(courseId);
  const deleteSessionMutation = useDeleteChatSession(courseId);
  const stream = useChatStream(courseId);

  const sessions =
    sessionsQuery.data?.pages.flatMap((page) => page.data ?? []) ?? [];

  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    null,
  );
  const [isDraftNewChat, setIsDraftNewChat] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [includeLessonContext, setIncludeLessonContext] = useState(true);
  const [showJumpToBottom, setShowJumpToBottom] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const isNearBottomRef = useRef(true);

  const activeSessionId = isDraftNewChat
    ? null
    : selectedSessionId && sessions.some((s) => s.id === selectedSessionId)
      ? selectedSessionId
      : (sessions[0]?.id ?? null);

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) ?? null;

  const messagesQuery = useChatMessages(activeSessionId);
  const messages = messagesQuery.data?.data ?? [];

  const effectiveIncludeLesson = Boolean(
    activeLessonTitle && includeLessonContext,
  );
  const formattedPreview = formatLessonPrefixedMessage(
    draft.trim(),
    effectiveIncludeLesson ? activeLessonTitle : null,
  );
  const charCount = draft.trim()
    ? formattedPreview.length
    : effectiveIncludeLesson && activeLessonTitle
      ? formatLessonPrefixedMessage("", activeLessonTitle).length
      : 0;
  const isOverLimit = charCount > CHAT_MESSAGE_MAX_LENGTH;

  const isStreamingThisSession =
    stream.isStreaming &&
    (stream.streamingSessionId === activeSessionId ||
      (stream.streamingSessionId === null && isDraftNewChat));

  const interruptedForThisSession =
    stream.interruptedMessage &&
    stream.interruptedMessage.sessionId === activeSessionId
      ? stream.interruptedMessage
      : null;

  const lastMessage = messages[messages.length - 1];
  const showInterruptedUserBubble =
    Boolean(interruptedForThisSession) &&
    !(
      lastMessage?.sender === "STUDENT" &&
      lastMessage.message === interruptedForThisSession?.userMessage
    );

  const scrollToBottom = (behavior: ScrollBehavior = "auto") => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
    isNearBottomRef.current = true;
    setShowJumpToBottom(false);
  };

  useEffect(() => {
    if (isNearBottomRef.current) {
      scrollToBottom("auto");
    }
  }, [
    messages.length,
    stream.streamingText,
    stream.pendingUserMessage,
    interruptedForThisSession?.partialText,
  ]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [draft]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distance < NEAR_BOTTOM_PX;
    isNearBottomRef.current = nearBottom;
    setShowJumpToBottom(!nearBottom);
  };

  const handleStartNewChat = () => {
    stream.clearTransientState();
    setIsDraftNewChat(true);
    setSelectedSessionId(null);
    setHistoryOpen(false);
    setConfirmDeleteId(null);
    textareaRef.current?.focus();
  };

  const handleSelectSession = (sessionId: string) => {
    if (sessionId === activeSessionId && !isDraftNewChat) {
      setHistoryOpen(false);
      return;
    }
    stream.clearTransientState();
    setIsDraftNewChat(false);
    setSelectedSessionId(sessionId);
    setHistoryOpen(false);
    setConfirmDeleteId(null);
    isNearBottomRef.current = true;
  };

  const handleDeleteSession = async (sessionId: string) => {
    const remaining = sessions.filter((s) => s.id !== sessionId);
    try {
      await deleteSessionMutation.mutateAsync(sessionId);
    } catch {
      return;
    }
    setConfirmDeleteId(null);
    if (activeSessionId === sessionId) {
      stream.clearTransientState();
      if (remaining.length > 0) {
        setSelectedSessionId(remaining[0].id);
        setIsDraftNewChat(false);
      } else {
        setSelectedSessionId(null);
        setIsDraftNewChat(true);
      }
    }
  };

  const submitPrompt = async (rawText: string, formattedOverride?: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || stream.isStreaming) return;

    const preview =
      formattedOverride ??
      formatLessonPrefixedMessage(
        trimmed,
        effectiveIncludeLesson ? activeLessonTitle : null,
      );
    if (preview.length > CHAT_MESSAGE_MAX_LENGTH) return;

    isNearBottomRef.current = true;
    setDraft("");

    const targetSessionId = activeSessionId;
    const ok = await stream.sendMessage({
      sessionId: targetSessionId,
      rawText: trimmed,
      lessonTitle: activeLessonTitle,
      includeLessonContext: effectiveIncludeLesson,
      formattedOverride,
      onSessionCreated: (newSessionId) => {
        setIsDraftNewChat(false);
        setSelectedSessionId(newSessionId);
      },
    });

    if (!ok && !stream.isStreaming) {
      // Errors render inline with Retry; keep draft empty unless user edits.
    }
  };

  const handleRetry = () => {
    const err = stream.streamError;
    if (!err) return;
    void submitPrompt(err.retryRawText, err.retryFormattedMessage);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isOverLimit && draft.trim() && !stream.isStreaming) {
        void submitPrompt(draft);
      }
    }
  };

  const starterPrompts = activeLessonTitle
    ? [
        "Explain the key concepts in this lesson",
        "Summarize the main takeaways",
        "Quiz me with 3 quick questions",
      ]
    : [
        `Give me an overview of ${courseTitle}`,
        "What should I focus on first?",
        "Quiz me on core concepts from this course",
      ];

  const isEmptyThread =
    !messagesQuery.isLoading &&
    messages.length === 0 &&
    !stream.pendingUserMessage &&
    !interruptedForThisSession &&
    !stream.streamError;

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-background">
      {/* Compact Session Header */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-card px-3 py-2.5">
        <Popover
          open={historyOpen}
          onOpenChange={(open) => {
            setHistoryOpen(open);
            if (!open) setConfirmDeleteId(null);
          }}
        >
          <PopoverTrigger
            disabled={sessionsQuery.isLoading}
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 rounded-[7px] px-2 py-1 text-left text-[12.5px] font-semibold text-foreground transition-colors hover:bg-muted disabled:opacity-60"
          >
            <Sparkles className="size-3.5 shrink-0 text-primary" />
            <span className="truncate">
              {activeSession?.title || "New Chat"}
            </span>
            <ChevronDown className="ml-auto size-3.5 shrink-0 text-muted-foreground" />
          </PopoverTrigger>

          <PopoverContent
            align="start"
            sideOffset={6}
            className="z-[60] w-[300px] gap-0 overflow-hidden rounded-[10px] border border-border bg-popover p-0 shadow-lg"
          >
            <div className="flex items-center justify-between border-b border-border px-3 py-2">
              <span className="font-heading text-[12px] font-semibold text-foreground">
                Chat History
              </span>
              <button
                type="button"
                onClick={handleStartNewChat}
                className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] px-2 py-0.5 text-[11px] font-semibold text-primary hover:bg-primary/10"
              >
                <Plus className="size-3" />
                New
              </button>
            </div>

            <div className="max-h-[280px] overflow-y-auto p-1.5">
              {sessionsQuery.isLoading ? (
                <div className="flex items-center justify-center py-6 text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" />
                </div>
              ) : sessions.length === 0 ? (
                <p className="px-2 py-6 text-center text-[12px] text-muted-foreground">
                  No chats for this course yet.
                </p>
              ) : (
                <ul className="space-y-0.5">
                  {sessions.map((session) => {
                    const isSelected = session.id === activeSessionId;
                    const confirming = confirmDeleteId === session.id;
                    return (
                      <li
                        key={session.id}
                        className={cn(
                          "group rounded-[7px] px-2 py-1.5 transition-colors",
                          isSelected ? "bg-primary/10" : "hover:bg-muted",
                        )}
                      >
                        {confirming ? (
                          <div className="flex items-center justify-between gap-2 py-0.5">
                            <span className="truncate text-[11.5px] font-medium text-foreground">
                              Delete this chat?
                            </span>
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                disabled={deleteSessionMutation.isPending}
                                onClick={() => handleDeleteSession(session.id)}
                                className="cursor-pointer rounded bg-destructive px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-destructive/90 disabled:opacity-60"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="cursor-pointer rounded border border-border px-2 py-0.5 text-[11px] font-medium text-muted-foreground hover:bg-card"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleSelectSession(session.id)}
                              className="min-w-0 flex-1 cursor-pointer text-left"
                            >
                              <p
                                className={cn(
                                  "truncate text-[12px]",
                                  isSelected
                                    ? "font-semibold text-primary"
                                    : "font-medium text-foreground",
                                )}
                              >
                                {session.title || "Untitled Chat"}
                              </p>
                              <p className="font-mono text-[10px] text-muted-foreground">
                                {formatRelativeTime(session.updatedAt)}
                              </p>
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${session.title || "chat"}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmDeleteId(session.id);
                              }}
                              className="cursor-pointer rounded p-1 text-muted-foreground opacity-70 transition-opacity hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100 sm:opacity-0"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}

              {sessionsQuery.hasNextPage ? (
                <button
                  type="button"
                  disabled={sessionsQuery.isFetchingNextPage}
                  onClick={() => sessionsQuery.fetchNextPage()}
                  className="mt-1 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[7px] border border-border bg-card py-1.5 text-[11.5px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-60"
                >
                  {sessionsQuery.isFetchingNextPage ? (
                    <Loader2 className="size-3 animate-spin" />
                  ) : null}
                  <span>Load more</span>
                </button>
              ) : null}
            </div>
          </PopoverContent>
        </Popover>

        <div className="flex shrink-0 items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleStartNewChat}
            className="h-7 rounded-[7px] px-2 text-[11.5px]"
          >
            <Plus className="size-3.5" />
            <span>New</span>
          </Button>
          {onClose ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onClose}
              aria-label="Close AI Tutor"
              className="size-7"
            >
              <X className="size-4" />
            </Button>
          ) : null}
        </div>
      </div>

      {/* Scrollable Message Thread */}
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 space-y-4 overflow-y-auto px-3.5 py-4"
        >
          {messagesQuery.isLoading && activeSessionId ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
            </div>
          ) : isEmptyThread ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 px-2 py-8 text-center">
              <div className="flex size-10 items-center justify-center rounded-[12px] bg-primary/10 text-primary">
                <Sparkles className="size-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-heading text-[14.5px] font-semibold text-foreground">
                  AI Course Tutor
                </h3>
                <p className="max-w-[280px] text-[12px] leading-[1.5] text-muted-foreground">
                  {activeLessonTitle
                    ? `Ask anything about "${activeLessonTitle}" or any topic in this course.`
                    : `Ask questions grounded in ${courseTitle}'s lessons.`}
                </p>
              </div>
              <div className="flex w-full max-w-[300px] flex-col gap-1.5">
                {starterPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={stream.isStreaming}
                    onClick={() => void submitPrompt(prompt)}
                    className="cursor-pointer rounded-[9px] border border-border bg-card px-3 py-2 text-left text-[12px] font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {messages.map((msg) =>
                msg.sender === "STUDENT" ? (
                  <UserMessageBubble key={msg.id} raw={msg.message} />
                ) : (
                  <div key={msg.id} className="flex flex-col items-start">
                    <div className="max-w-[95%] rounded-[12px] rounded-tl-[4px] border border-border bg-card px-3.5 py-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                      <ChatMarkdown content={msg.message} />
                      <SourceChips
                        sources={stream.sourcesByMessageId[msg.id] ?? []}
                        onSelectLesson={onSelectLesson}
                      />
                      <div className="mt-1.5 flex items-center justify-end">
                        <CopyReplyButton text={msg.message} />
                      </div>
                    </div>
                  </div>
                ),
              )}

              {showInterruptedUserBubble && interruptedForThisSession ? (
                <UserMessageBubble
                  raw={interruptedForThisSession.userMessage}
                />
              ) : null}

              {interruptedForThisSession ? (
                <div className="flex flex-col items-start">
                  <div className="max-w-[95%] rounded-[12px] rounded-tl-[4px] border border-warning/35 bg-card px-3.5 py-2.5">
                    {interruptedForThisSession.partialText ? (
                      <ChatMarkdown
                        content={interruptedForThisSession.partialText}
                      />
                    ) : null}
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <span className="rounded bg-warning/15 px-1.5 py-0.5 text-[10.5px] font-semibold text-warning">
                        Response stopped
                      </span>
                      {interruptedForThisSession.partialText ? (
                        <CopyReplyButton
                          text={interruptedForThisSession.partialText}
                        />
                      ) : null}
                    </div>
                  </div>
                </div>
              ) : null}

              {isStreamingThisSession && stream.pendingUserMessage ? (
                <>
                  <UserMessageBubble raw={stream.pendingUserMessage} />
                  <div className="flex flex-col items-start">
                    <div className="max-w-[95%] rounded-[12px] rounded-tl-[4px] border border-border bg-card px-3.5 py-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                      {stream.streamingText ? (
                        <ChatMarkdown
                          content={stream.streamingText}
                          isStreaming
                        />
                      ) : (
                        <div
                          aria-label="Thinking"
                          className="flex items-center gap-1 py-1"
                        >
                          <span className="size-1.5 animate-bounce rounded-full bg-primary/70 [animation-delay:-0.2s]" />
                          <span className="size-1.5 animate-bounce rounded-full bg-primary/70 [animation-delay:-0.1s]" />
                          <span className="size-1.5 animate-bounce rounded-full bg-primary/70" />
                        </div>
                      )}
                    </div>
                  </div>
                </>
              ) : null}

              {stream.streamError ? (
                <div className="rounded-[10px] border border-destructive/30 bg-destructive/8 p-3 text-[12px]">
                  <p className="font-medium text-destructive">
                    {stream.streamError.message}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleRetry}
                    className="mt-2 h-7 rounded-[7px] px-2.5 text-[11.5px]"
                  >
                    <RotateCcw className="size-3" />
                    <span>Retry</span>
                  </Button>
                </div>
              ) : null}
            </>
          )}
        </div>

        {showJumpToBottom ? (
          <button
            type="button"
            onClick={() => scrollToBottom("smooth")}
            className="absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-3 py-1 text-[11.5px] font-medium text-foreground shadow-md transition-colors hover:bg-muted"
          >
            <ArrowDown className="size-3" />
            <span>Jump to latest</span>
          </button>
        ) : null}
      </div>

      {/* Composer */}
      <div className="shrink-0 space-y-2 border-t border-border bg-card p-3">
        {activeLessonId && activeLessonTitle ? (
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              aria-pressed={includeLessonContext}
              onClick={() => setIncludeLessonContext((prev) => !prev)}
              className={cn(
                "inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors",
                includeLessonContext
                  ? "border-primary/35 bg-primary/10 text-primary"
                  : "border-border bg-muted/50 text-muted-foreground hover:text-foreground",
              )}
            >
              <BookOpen className="size-3 shrink-0" />
              <span className="truncate">{activeLessonTitle}</span>
              <span className="shrink-0 font-mono text-[10px] uppercase opacity-80">
                {includeLessonContext ? "on" : "off"}
              </span>
            </button>
          </div>
        ) : null}

        <div
          className={cn(
            "flex items-end gap-2 rounded-[10px] border bg-background px-3 py-2 transition-colors focus-within:border-primary/60",
            isOverLimit ? "border-destructive" : "border-border",
          )}
        >
          <textarea
            ref={textareaRef}
            rows={1}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question about this course..."
            aria-label="Message AI Tutor"
            className="max-h-[120px] min-h-[22px] flex-1 resize-none bg-transparent text-[13px] leading-[1.45] text-foreground placeholder:text-muted-foreground focus:outline-none"
          />

          {stream.isStreaming ? (
            <Button
              type="button"
              size="icon-sm"
              variant="outline"
              onClick={stream.stopStreaming}
              aria-label="Stop generating"
              className="size-7 shrink-0 rounded-[7px]"
            >
              <Square className="size-3 fill-current" />
            </Button>
          ) : (
            <Button
              type="button"
              size="icon-sm"
              disabled={!draft.trim() || isOverLimit}
              onClick={() => void submitPrompt(draft)}
              aria-label="Send message"
              className="size-7 shrink-0 rounded-[7px] bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40"
            >
              <ArrowUp className="size-3.5" />
            </Button>
          )}
        </div>

        <div className="flex items-center justify-between px-0.5 text-[10.5px] text-muted-foreground">
          <span>Enter to send · Shift+Enter for newline</span>
          <span
            className={cn(
              "font-mono tabular-nums",
              isOverLimit
                ? "font-semibold text-destructive"
                : charCount >= CHAT_MESSAGE_MAX_LENGTH - 100
                  ? "text-warning"
                  : "opacity-75",
            )}
          >
            {charCount}/{CHAT_MESSAGE_MAX_LENGTH}
          </span>
        </div>
      </div>
    </div>
  );
}
