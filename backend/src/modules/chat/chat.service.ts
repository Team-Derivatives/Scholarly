import { AIMessage, HumanMessage } from "@langchain/core/messages";
import { StringOutputParser } from "@langchain/core/output_parsers";
import {
  ChatPromptTemplate,
  MessagesPlaceholder,
} from "@langchain/core/prompts";
import httpStatus from "http-status";
import { chatModel } from "../../lib/llm";
import { prisma } from "../../lib/prisma";
import { redis } from "../../lib/redis";
import { vectorStore } from "../../lib/vectorStore";
import { AppError } from "../../utils/AppError";
import type {
  IChatResponse,
  ICreateChatSessionPayload,
  IListChatMessagesQuery,
  IListChatSessionsQuery,
  ISendChatMessagePayload,
} from "./chat.interface";
import { CHAT_SYSTEM_PROMPT, CONDENSE_QUESTION_PROMPT } from "./chat.prompt";

const TOP_K_LESSONS = 4;
const MAX_HISTORY_MESSAGE = 10;
const HISTORY_TTL_SECONDS = 60 * 60;

const SENDER = {
  STUDENT: "STUDENT",
  AI: "AI",
} as const;

type TStoreMessage = { role: "human" | "ai"; content: string };

const historyKey = (sessionId: string) => `chat:session:${sessionId}`;

const getHistory = async (sessionId: string): Promise<TStoreMessage[]> => {
  const raw = await redis.get(historyKey(sessionId));
  if (raw) {
    return JSON.parse(raw) as TStoreMessage[];
  }

  // Fallback to DB if Redis cache expired
  const dbMessages = await prisma.chatMessage.findMany({
    where: { chatSessionId: sessionId },
    orderBy: { createdAt: "desc" },
    take: MAX_HISTORY_MESSAGE,
    select: { sender: true, message: true },
  });

  return dbMessages.reverse().map((item) => ({
    role: item.sender === SENDER.STUDENT ? "human" : "ai",
    content: item.message,
  }));
};

const saveHistory = async (sessionId: string, history: TStoreMessage[]) => {
  await redis.set(
    historyKey(sessionId),
    JSON.stringify(history.slice(-MAX_HISTORY_MESSAGE)),
    "EX",
    HISTORY_TTL_SECONDS,
  );
};

const toLangChainMessages = (history: TStoreMessage[]) =>
  history.map((message) =>
    message.role === "human"
      ? new HumanMessage(message.content)
      : new AIMessage(message.content),
  );

const condenseQuestionChain = ChatPromptTemplate.fromMessages([
  ["system", CONDENSE_QUESTION_PROMPT],
  new MessagesPlaceholder("history"),
  ["human", "{question}"],
])
  .pipe(chatModel)
  .pipe(new StringOutputParser());

const answerChain = ChatPromptTemplate.fromMessages([
  ["system", CHAT_SYSTEM_PROMPT],
  new MessagesPlaceholder("history"),
  ["human", "{question}"],
])
  .pipe(chatModel)
  .pipe(new StringOutputParser());

const assertSessionOwnership = async (studentId: string, sessionId: string) => {
  const session = await prisma.chatSession.findUnique({
    where: { id: sessionId },
  });

  if (!session) {
    throw new AppError(httpStatus.NOT_FOUND, "Chat session not found");
  }

  if (session.studentId !== studentId) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You do not have permission to access this chat session",
    );
  }

  return session;
};

const retrieveLessonIds = async (
  searchQuery: string,
  courseId?: string | null,
) => {
  try {
    const filter = courseId ? { courseId } : undefined;
    const results = await vectorStore.similaritySearchWithScore(
      searchQuery,
      TOP_K_LESSONS,
      filter,
    );

    const ids = results
      .map(([document]) => document.metadata.lessonId as string | undefined)
      .filter((id): id is string => Boolean(id));

    if (ids.length) {
      return ids;
    }
  } catch (error) {
    console.warn(
      "Chat: vector search failed, falling back to keyword search:",
      error instanceof Error ? error.message : error,
    );
  }

  // Fallback: Prisma keyword search when embedding API is down/degraded
  const keywords = searchQuery
    .split(/\s+/)
    .map((word) => word.replace(/[^a-zA-Z0-9]/g, "").trim())
    .filter((word) => word.length >= 3)
    .slice(0, 5);

  const fallbackLessons = await prisma.lesson.findMany({
    where: {
      isPublished: true,
      ...(courseId ? { module: { courseId } } : {}),
      ...(keywords.length
        ? {
            OR: keywords.flatMap((word) => [
              { title: { contains: word, mode: "insensitive" as const } },
              { content: { contains: word, mode: "insensitive" as const } },
            ]),
          }
        : {}),
    },
    orderBy: { orderIndex: "asc" },
    take: TOP_K_LESSONS,
    select: { id: true },
  });

  return fallbackLessons.map((lesson) => lesson.id);
};

const getPublishedLessonsByIds = async (lessonIds: string[]) => {
  if (!lessonIds.length) {
    return [];
  }

  const lessons = await prisma.lesson.findMany({
    where: {
      id: { in: lessonIds },
      isPublished: true,
    },
    select: {
      id: true,
      title: true,
      content: true,
      moduleId: true,
      module: {
        select: {
          title: true,
          courseId: true,
        },
      },
    },
  });

  return lessonIds
    .map((id) => lessons.find((lesson) => lesson.id === id))
    .filter((lesson): lesson is (typeof lessons)[number] => Boolean(lesson));
};

type TChatLesson = Awaited<ReturnType<typeof getPublishedLessonsByIds>>[number];

const buildContext = (lessons: TChatLesson[]) => {
  if (!lessons.length) {
    return "No matching course lessons were found.";
  }

  return lessons
    .map((lesson, index) =>
      [
        `Lesson ${index + 1}: ${lesson.title}`,
        `- Module: ${lesson.module.title}`,
        lesson.content ? `- Content: ${lesson.content}` : "",
      ]
        .filter(Boolean)
        .join("\n"),
    )
    .join("\n\n");
};

const createSession = async (
  studentId: string,
  payload: ICreateChatSessionPayload,
) => {
  if (payload.courseId) {
    const course = await prisma.course.findUnique({
      where: { id: payload.courseId },
      select: { id: true },
    });

    if (!course) {
      throw new AppError(httpStatus.NOT_FOUND, "Course not found");
    }
  }

  return prisma.chatSession.create({
    data: {
      studentId,
      courseId: payload.courseId ?? null,
      title: payload.title ?? "New Chat",
    },
  });
};

const getSessions = async (
  studentId: string,
  query: IListChatSessionsQuery,
) => {
  const page = Math.max(1, query.page ?? 1);
  const limit = Math.min(50, Math.max(1, query.limit ?? 12));
  const skip = (page - 1) * limit;

  const where = {
    studentId,
    ...(query.courseId ? { courseId: query.courseId } : {}),
  };

  const [data, total] = await Promise.all([
    prisma.chatSession.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.chatSession.count({ where }),
  ]);

  return {
    data,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const deleteSession = async (studentId: string, sessionId: string) => {
  await assertSessionOwnership(studentId, sessionId);

  // Cascades chat_messages via onDelete: Cascade
  await prisma.chatSession.delete({
    where: { id: sessionId },
  });

  await redis.del(historyKey(sessionId));
};

const getMessages = async (
  studentId: string,
  sessionId: string,
  query: IListChatMessagesQuery,
) => {
  await assertSessionOwnership(studentId, sessionId);

  const page = Math.max(1, query.page ?? 1);
  const limit = Math.min(100, Math.max(1, query.limit ?? 20));
  const skip = (page - 1) * limit;

  const where = { chatSessionId: sessionId };

  const [data, total] = await Promise.all([
    prisma.chatMessage.findMany({
      where,
      orderBy: { createdAt: "asc" },
      skip,
      take: limit,
    }),
    prisma.chatMessage.count({ where }),
  ]);

  return {
    data,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const sendMessage = async (
  studentId: string,
  sessionId: string,
  payload: ISendChatMessagePayload,
): Promise<IChatResponse> => {
  const session = await assertSessionOwnership(studentId, sessionId);
  const history = await getHistory(sessionId);
  const historyMessages = toLangChainMessages(history);

  try {
    const searchQuery = history.length
      ? await condenseQuestionChain.invoke({
          history: historyMessages,
          question: payload.message,
        })
      : payload.message;

    const lessonIds = await retrieveLessonIds(searchQuery, session.courseId);
    const lessons = await getPublishedLessonsByIds(lessonIds);

    const userMessage = await prisma.chatMessage.create({
      data: {
        chatSessionId: sessionId,
        sender: SENDER.STUDENT,
        message: payload.message,
      },
    });

    const answer = await answerChain.invoke({
      context: buildContext(lessons),
      history: historyMessages,
      question: payload.message,
    });

    const aiMessage = await prisma.$transaction(async (tx) => {
      const created = await tx.chatMessage.create({
        data: {
          chatSessionId: sessionId,
          sender: SENDER.AI,
          message: answer,
        },
      });

      await tx.chatSession.update({
        where: { id: sessionId },
        data: { updatedAt: new Date() },
      });

      return created;
    });

    await saveHistory(sessionId, [
      ...history,
      { role: "human", content: payload.message },
      { role: "ai", content: answer },
    ]);

    return {
      sessionId,
      userMessage,
      aiMessage,
      sources: lessons.map((lesson) => ({
        id: lesson.id,
        title: lesson.title,
        moduleId: lesson.moduleId,
        courseId: lesson.module.courseId,
      })),
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error("Chat: failed to generate answer", error);
    throw new AppError(
      httpStatus.SERVICE_UNAVAILABLE,
      "Chat is temporarily unavailable. Please try again later",
    );
  }
};

const sendMessageStream = async (
  studentId: string,
  sessionId: string,
  payload: ISendChatMessagePayload,
  onToken: (token: string) => void,
): Promise<IChatResponse> => {
  const session = await assertSessionOwnership(studentId, sessionId);
  const history = await getHistory(sessionId);
  const historyMessages = toLangChainMessages(history);

  try {
    const searchQuery = history.length
      ? await condenseQuestionChain.invoke({
          history: historyMessages,
          question: payload.message,
        })
      : payload.message;

    const lessonIds = await retrieveLessonIds(searchQuery, session.courseId);
    const lessons = await getPublishedLessonsByIds(lessonIds);

    const userMessage = await prisma.chatMessage.create({
      data: {
        chatSessionId: sessionId,
        sender: SENDER.STUDENT,
        message: payload.message,
      },
    });

    const stream = await answerChain.stream({
      context: buildContext(lessons),
      history: historyMessages,
      question: payload.message,
    });

    let fullAnswer = "";
    for await (const chunk of stream) {
      fullAnswer += chunk;
      onToken(chunk);
    }

    const aiMessage = await prisma.$transaction(async (tx) => {
      const created = await tx.chatMessage.create({
        data: {
          chatSessionId: sessionId,
          sender: SENDER.AI,
          message: fullAnswer,
        },
      });

      await tx.chatSession.update({
        where: { id: sessionId },
        data: { updatedAt: new Date() },
      });

      return created;
    });

    await saveHistory(sessionId, [
      ...history,
      { role: "human", content: payload.message },
      { role: "ai", content: fullAnswer },
    ]);

    return {
      sessionId,
      userMessage,
      aiMessage,
      sources: lessons.map((lesson) => ({
        id: lesson.id,
        title: lesson.title,
        moduleId: lesson.moduleId,
        courseId: lesson.module.courseId,
      })),
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error("Chat stream: failed to generate answer", error);
    throw new AppError(
      httpStatus.SERVICE_UNAVAILABLE,
      "Chat is temporarily unavailable. Please try again later",
    );
  }
};

export const ChatServices = {
  createSession,
  getSessions,
  deleteSession,
  getMessages,
  sendMessage,
  sendMessageStream,
};