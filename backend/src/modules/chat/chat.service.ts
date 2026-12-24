import { AIMessage, HumanMessage } from "@langchain/core/messages";
import { StringOutputParser } from "@langchain/core/output_parsers";
import {
  ChatPromptTemplate,
  MessagesPlaceholder,
} from "@langchain/core/prompts";
import httpStatus from "http-status";
import { chatModel, streamChatWithFallback } from "../../lib/llm.js";
import { prisma } from "../../lib/prisma.js";
import { redis } from "../../lib/redis.js";
import { emitToUser } from "../../lib/socket.js";
import { vectorStore } from "../../lib/vectorStore.js";
import { AppError } from "../../utils/AppError.js";
import type {
  IChatResponse,
  ICreateChatSessionPayload,
  IListChatMessagesQuery,
  IListChatSessionsQuery,
  ISendChatMessagePayload,
} from "./chat.interface.js";
import { CHAT_SYSTEM_PROMPT, CONDENSE_QUESTION_PROMPT } from "./chat.prompt.js";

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
  try {
    const raw = await redis.get(historyKey(sessionId));
    if (raw) {
      return JSON.parse(raw) as TStoreMessage[];
    }
  } catch (error) {
    console.warn(
      "Chat: Redis read failed, falling back to DB:",
      error instanceof Error ? error.message : error,
    );
  }

  const dbMessages = await prisma.chatMessage.findMany({
    where: { chatSessionId: sessionId },
    orderBy: { createdAt: "desc" },
    take: MAX_HISTORY_MESSAGE,
    select: { sender: true, message: true },
  });

  const history: TStoreMessage[] = dbMessages.reverse().map((item) => ({
    role: item.sender === SENDER.STUDENT ? "human" : "ai",
    content: item.message,
  }));

  if (history.length) {
    await saveHistory(sessionId, history);
  }

  return history;
};

const saveHistory = async (sessionId: string, history: TStoreMessage[]) => {
  try {
    await redis.set(
      historyKey(sessionId),
      JSON.stringify(history.slice(-MAX_HISTORY_MESSAGE)),
      "EX",
      HISTORY_TTL_SECONDS,
    );
  } catch (error) {
    console.warn(
      "Chat: Redis write failed:",
      error instanceof Error ? error.message : error,
    );
  }
};

const deleteHistory = async (sessionId: string) => {
  try {
    await redis.del(historyKey(sessionId));
  } catch (error) {
    console.warn(
      "Chat: Redis delete failed:",
      error instanceof Error ? error.message : error,
    );
  }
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

const answerPrompt = ChatPromptTemplate.fromMessages([
  ["system", CHAT_SYSTEM_PROMPT],
  new MessagesPlaceholder("history"),
  ["human", "{question}"],
]);

const answerChain = answerPrompt
  .pipe(chatModel)
  .pipe(new StringOutputParser());

const assertStudentEnrolled = async (studentId: string, courseId: string) => {
  const enrollment = await prisma.enrollment.findFirst({
    where: {
      studentId,
      courseId,
      status: { in: ["ACTIVE", "COMPLETED"] },
    },
    select: { id: true },
  });

  if (!enrollment) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You must be enrolled in this course to use AI chat for it",
    );
  }
};

const getEnrolledCourseIds = async (studentId: string): Promise<string[]> => {
  const enrollments = await prisma.enrollment.findMany({
    where: {
      studentId,
      status: { in: ["ACTIVE", "COMPLETED"] },
    },
    select: { courseId: true },
  });
  return enrollments.map((e) => e.courseId);
};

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
  enrolledCourseIds?: string[],
) => {
  const allowedCourseIds = courseId ? [courseId] : enrolledCourseIds;
  const hasCourseScope = Boolean(allowedCourseIds && allowedCourseIds.length > 0);

  // Skip vector search + external embedding call if table is empty or no course scope
  if (hasCourseScope) {
    try {
      const hasEmbeddings = await prisma.lessonEmbedding.findFirst({
        select: { id: true },
      });
      if (hasEmbeddings) {
        const filter = courseId ? { courseId } : undefined;
        const results = await vectorStore.similaritySearchWithScore(
          searchQuery,
          TOP_K_LESSONS,
          filter,
        );

        const ids = results
          .filter(([document]) => {
            const docCourseId = document.metadata.courseId as string | undefined;
            return !allowedCourseIds || (docCourseId ? allowedCourseIds.includes(docCourseId) : false);
          })
          .map(([document]) => document.metadata.lessonId as string | undefined)
          .filter((id): id is string => Boolean(id));

        if (ids.length) {
          return [...new Set(ids)];
        }
      }
    } catch (error) {
      console.warn(
        "Chat: vector search failed, falling back to keyword search:",
        error instanceof Error ? error.message : error,
      );
    }
  }

  const keywords = searchQuery
    .split(/\s+/)
    .map((word) => word.replace(/[^a-zA-Z0-9]/g, "").trim())
    .filter((word) => word.length >= 3)
    .slice(0, 5);

  const fallbackLessons = await prisma.lesson.findMany({
    where: {
      isPublished: true,
      ...(courseId
        ? { module: { courseId } }
        : hasCourseScope
          ? { module: { courseId: { in: allowedCourseIds } } }
          : { isPreview: true }),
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

const getPublishedLessonsByIds = async (
  lessonIds: string[],
  courseId?: string | null,
  enrolledCourseIds?: string[],
) => {
  const uniqueIds = [...new Set(lessonIds)];
  if (!uniqueIds.length) {
    return [];
  }

  const hasCourseScope = Boolean(enrolledCourseIds && enrolledCourseIds.length > 0);
  const lessons = await prisma.lesson.findMany({
    where: {
      id: { in: uniqueIds },
      isPublished: true,
      ...(courseId
        ? { module: { courseId } }
        : hasCourseScope
          ? { module: { courseId: { in: enrolledCourseIds } } }
          : { isPreview: true }),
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

  return uniqueIds
    .map((id) => lessons.find((lesson) => lesson.id === id))
    .filter((lesson): lesson is (typeof lessons)[number] => Boolean(lesson));
};

type TChatLesson = Awaited<ReturnType<typeof getPublishedLessonsByIds>>[number];

const buildLessonContext = (lessons: TChatLesson[]) => {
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

const getStudentLearningContext = async (
  studentId: string,
  courseId?: string | null,
) => {
  const [gaps, recommendations] = await Promise.all([
    prisma.learningGap.findMany({
      where: {
        studentId,
        ...(courseId ? { courseId } : {}),
      },
      orderBy: { detectedAt: "desc" },
      take: 5,
      select: { topic: true, description: true, masteryScore: true },
    }),
    prisma.recommendation.findMany({
      where: {
        studentId,
        isCompleted: false,
        ...(courseId ? { courseId } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 3,
      select: { title: true, reason: true },
    }),
  ]);

  const gapText = gaps.length
    ? gaps
        .map(
          (g) =>
            `- ${g.topic ?? "General"} (mastery: ${g.masteryScore !== null ? g.masteryScore.toString() : "N/A"}): ${g.description ?? ""}`,
        )
        .join("\n")
    : "None detected.";

  const recText = recommendations.length
    ? recommendations
        .map((r) => `- ${r.title ?? "Study item"}: ${r.reason ?? ""}`)
        .join("\n")
    : "None pending.";

  return `Student Learning Gaps:\n${gapText}\n\nPending Recommendations:\n${recText}`;
};

const prepareChatTurn = async (
  studentId: string,
  session: { id: string; courseId: string | null },
  history: TStoreMessage[],
  message: string,
) => {
  let enrolledCourseIds: string[] | undefined;
  if (session.courseId) {
    await assertStudentEnrolled(studentId, session.courseId);
  } else {
    enrolledCourseIds = await getEnrolledCourseIds(studentId);
  }

  const historyMessages = toLangChainMessages(history);
  const searchQuery = history.length
    ? await condenseQuestionChain.invoke({
        history: historyMessages,
        question: message,
      })
    : message;

  const lessonIds = await retrieveLessonIds(
    searchQuery,
    session.courseId,
    enrolledCourseIds,
  );
  const [lessons, studentContext] = await Promise.all([
    getPublishedLessonsByIds(lessonIds, session.courseId, enrolledCourseIds),
    getStudentLearningContext(studentId, session.courseId),
  ]);

  return {
    historyMessages,
    lessons,
    context: `${buildLessonContext(lessons)}\n\n${studentContext}`,
  };
};

const persistChatTurn = async (params: {
  session: { id: string; title: string | null };
  history: TStoreMessage[];
  question: string;
  answer: string;
  lessons: TChatLesson[];
}): Promise<IChatResponse> => {
  const { session, history, question, answer, lessons } = params;

  const nextTitle =
    history.length === 0 && (!session.title || session.title === "New Chat")
      ? question.slice(0, 80)
      : undefined;

  const userCreatedAt = new Date();
  const aiCreatedAt = new Date(userCreatedAt.getTime() + 1);

  const { userMessage, aiMessage } = await prisma.$transaction(async (tx) => {
    const createdUser = await tx.chatMessage.create({
      data: {
        chatSessionId: session.id,
        sender: SENDER.STUDENT,
        message: question,
        createdAt: userCreatedAt,
      },
    });

    const createdAi = await tx.chatMessage.create({
      data: {
        chatSessionId: session.id,
        sender: SENDER.AI,
        message: answer,
        createdAt: aiCreatedAt,
      },
    });

    await tx.chatSession.update({
      where: { id: session.id },
      data: {
        updatedAt: aiCreatedAt,
        ...(nextTitle ? { title: nextTitle } : {}),
      },
    });

    return { userMessage: createdUser, aiMessage: createdAi };
  });

  await saveHistory(session.id, [
    ...history,
    { role: "human", content: question },
    { role: "ai", content: answer },
  ]);

  return {
    sessionId: session.id,
    userMessage,
    aiMessage,
    sources: lessons.map((lesson) => ({
      id: lesson.id,
      title: lesson.title,
      moduleId: lesson.moduleId,
      courseId: lesson.module.courseId,
    })),
  };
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

    await assertStudentEnrolled(studentId, payload.courseId);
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

  await prisma.chatSession.delete({
    where: { id: sessionId },
  });

  await deleteHistory(sessionId);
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

  try {
    const { historyMessages, lessons, context } = await prepareChatTurn(
      studentId,
      session,
      history,
      payload.message,
    );

    const answer = await answerChain.invoke({
      context,
      history: historyMessages,
      question: payload.message,
    });

    return persistChatTurn({
      session,
      history,
      question: payload.message,
      answer,
      lessons,
    });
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

  try {
    const { historyMessages, lessons, context } = await prepareChatTurn(
      studentId,
      session,
      history,
      payload.message,
    );

    const formattedMessages = await answerPrompt.formatMessages({
      context,
      history: historyMessages,
      question: payload.message,
    });

    let fullAnswer = "";
    for await (const chunk of streamChatWithFallback(formattedMessages)) {
      fullAnswer += chunk;
      onToken(chunk);
      emitToUser(studentId, "ai:chat:chunk", { sessionId, token: chunk });
    }

    return persistChatTurn({
      session,
      history,
      question: payload.message,
      answer: fullAnswer,
      lessons,
    });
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