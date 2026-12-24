import { createHash } from "node:crypto";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import httpStatus from "http-status";
import { ai_generation_type, user_role } from "../../../generated/prisma/enums.js";
import { invokeChatWithMeta } from "../../lib/llm.js";
import { prisma } from "../../lib/prisma.js";
import { redis } from "../../lib/redis.js";
import { AppError } from "../../utils/AppError.js";
import type {
  IAuthUser,
  ICreateAIGenerationPayload,
  IListAIGenerationsQuery,
} from "./ai.interface.js";
import {
  GeneratedQuestionsOutputZodSchema,
  GeneratedQuizOutputZodSchema,
} from "./ai.validation.js";

const GENERATION_CACHE_TTL_SECONDS = 60 * 60;

const SYSTEM_INSTRUCTION_BY_TYPE: Record<ai_generation_type, string> = {
  [ai_generation_type.SUMMARY]:
    "You are an educational assistant. Produce a clear, structured summary of the given lesson with key takeaways.",
  [ai_generation_type.QUIZ]: [
    "You are an educational assistant. Create a 5-question quiz based strictly on the given lesson.",
    "Return ONLY valid JSON with no extra prose in the exact shape:",
    '{{"questions": [{{"questionText": string, "questionType": "MCQ" | "TRUE_FALSE", "marks": number, "options": [{{"optionText": string, "isCorrect": boolean}}]}}]}}',
  ].join(" "),
  [ai_generation_type.QUESTION]: [
    "You are an educational assistant. Generate thoughtful practice/discussion questions with brief sample answers based strictly on the given lesson.",
    "Return ONLY valid JSON with no extra prose in the exact shape:",
    '{{"questions": [{{"questionText": string, "sampleAnswer": string}}]}}',
  ].join(" "),
};

const generationPrompt = ChatPromptTemplate.fromMessages([
  ["system", "{systemPrompt}"],
  [
    "human",
    "Lesson Title: {title}\nModule: {moduleTitle}\n\nContent:\n{content}\n\nExtra Instructions:\n{instructions}",
  ],
]);

const extractMessageText = (content: unknown): string => {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) =>
        typeof part === "string"
          ? part
          : typeof part === "object" && part !== null && "text" in part && typeof part.text === "string"
            ? part.text
            : "",
      )
      .join("");
  }
  return String(content ?? "");
};

const stripCodeFences = (raw: string): string =>
  raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

const parseAndValidateOutput = (
  type: ai_generation_type,
  raw: string,
): { serialized: string; parsedContent: unknown } => {
  if (type === ai_generation_type.SUMMARY) {
    return { serialized: raw, parsedContent: raw };
  }

  let json: unknown;
  try {
    json = JSON.parse(stripCodeFences(raw));
  } catch {
    throw new AppError(
      httpStatus.SERVICE_UNAVAILABLE,
      "AI returned invalid JSON for generated content. Please try again",
    );
  }

  const schema =
    type === ai_generation_type.QUIZ
      ? GeneratedQuizOutputZodSchema
      : GeneratedQuestionsOutputZodSchema;

  const validated = schema.safeParse(json);
  if (!validated.success) {
    throw new AppError(
      httpStatus.SERVICE_UNAVAILABLE,
      "AI generated content did not match the expected structure. Please try again",
    );
  }

  return {
    serialized: JSON.stringify(validated.data),
    parsedContent: validated.data,
  };
};

type CachedGeneration = {
  generatedContent: string;
  parsedContent: unknown;
  modelName: string | null;
};

const buildCacheKey = (
  lessonId: string,
  type: ai_generation_type,
  updatedAt: Date,
  prompt?: string,
) => {
  const promptHash = createHash("sha256")
    .update(prompt ?? "")
    .digest("hex")
    .slice(0, 16);
  return `ai:gen:${lessonId}:${type}:${updatedAt.toISOString()}:${promptHash}`;
};

const readCache = async (key: string): Promise<CachedGeneration | null> => {
  try {
    const raw = await redis.get(key);
    return raw ? (JSON.parse(raw) as CachedGeneration) : null;
  } catch (error) {
    console.warn(
      "AIGeneration: Redis read skipped:",
      error instanceof Error ? error.message : error,
    );
    return null;
  }
};

const writeCache = async (key: string, value: CachedGeneration) => {
  try {
    await redis.set(key, JSON.stringify(value), "EX", GENERATION_CACHE_TTL_SECONDS);
  } catch (error) {
    console.warn(
      "AIGeneration: Redis write skipped:",
      error instanceof Error ? error.message : error,
    );
  }
};

const createGeneration = async (
  user: IAuthUser,
  payload: ICreateAIGenerationPayload,
) => {
  const lesson = await prisma.lesson.findUnique({
    where: { id: payload.lessonId },
    select: {
      id: true,
      title: true,
      content: true,
      updatedAt: true,
      module: {
        select: {
          title: true,
          course: { select: { instructorId: true } },
        },
      },
    },
  });

  if (!lesson) {
    throw new AppError(httpStatus.NOT_FOUND, "Lesson not found");
  }

  if (
    user.role === user_role.INSTRUCTOR &&
    lesson.module.course.instructorId !== user.id
  ) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You can only generate content for lessons in your own courses",
    );
  }

  const shouldSaveSummary =
    payload.type === ai_generation_type.SUMMARY &&
    payload.saveToLessonSummary !== false;

  const cacheKey = buildCacheKey(
    lesson.id,
    payload.type,
    lesson.updatedAt,
    payload.prompt,
  );

  try {
    let generatedContent: string;
    let parsedContent: unknown;
    let modelNameValue: string | null;

    const cached = await readCache(cacheKey);
    if (cached) {
      generatedContent = cached.generatedContent;
      parsedContent = cached.parsedContent;
      modelNameValue = cached.modelName;
    } else {
      const formattedMessages = await generationPrompt.formatMessages({
        systemPrompt: SYSTEM_INSTRUCTION_BY_TYPE[payload.type],
        title: lesson.title,
        moduleTitle: lesson.module.title,
        content: lesson.content ?? "No text content provided.",
        instructions: payload.prompt ?? "None.",
      });

      const { message, modelName } = await invokeChatWithMeta(formattedMessages);
      const rawOutput = extractMessageText(message.content);
      const validated = parseAndValidateOutput(payload.type, rawOutput);

      generatedContent = validated.serialized;
      parsedContent = validated.parsedContent;
      modelNameValue = modelName ? modelName.slice(0, 100) : null;

      await writeCache(cacheKey, {
        generatedContent,
        parsedContent,
        modelName: modelNameValue,
      });
    }

    const generation = await prisma.$transaction(async (tx) => {
      const created = await tx.aIGeneration.create({
        data: {
          userId: user.id,
          lessonId: lesson.id,
          type: payload.type,
          prompt: payload.prompt ?? null,
          generatedContent,
          modelName: modelNameValue,
        },
      });

      if (shouldSaveSummary) {
        await tx.lessonSummary.create({
          data: {
            lessonId: lesson.id,
            summary: generatedContent,
            generatedBy: modelNameValue ?? "AI",
          },
        });
      }

      return created;
    });

    return { ...generation, parsedContent };
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error("AIGeneration: failed to generate content", error);
    throw new AppError(
      httpStatus.SERVICE_UNAVAILABLE,
      "AI generation is temporarily unavailable. Please try again later",
    );
  }
};

const getGenerations = async (
  user: IAuthUser,
  query: IListAIGenerationsQuery,
) => {
  const page = Math.max(1, query.page ?? 1);
  const limit = Math.min(50, Math.max(1, query.limit ?? 12));
  const skip = (page - 1) * limit;

  const where = {
    ...(user.role === user_role.ADMIN ? {} : { userId: user.id }),
    ...(query.lessonId ? { lessonId: query.lessonId } : {}),
    ...(query.type ? { type: query.type } : {}),
  };

  const [data, total] = await Promise.all([
    prisma.aIGeneration.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.aIGeneration.count({ where }),
  ]);

  return {
    data,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const getGenerationById = async (user: IAuthUser, id: string) => {
  const item = await prisma.aIGeneration.findUnique({ where: { id } });

  if (!item) {
    throw new AppError(httpStatus.NOT_FOUND, "AI generation record not found");
  }
  if (user.role !== user_role.ADMIN && item.userId !== user.id) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You do not have permission to access this generation record",
    );
  }

  return item;
};

const deleteGeneration = async (user: IAuthUser, id: string) => {
  await getGenerationById(user, id);
  await prisma.aIGeneration.delete({ where: { id } });
};

export const AIGenerationServices = {
  createGeneration,
  getGenerations,
  getGenerationById,
  deleteGeneration,
};
