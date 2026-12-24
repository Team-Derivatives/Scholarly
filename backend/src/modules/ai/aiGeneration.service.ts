import { StringOutputParser } from "@langchain/core/output_parsers";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import httpStatus from "http-status";
import { ai_generation_type, user_role } from "../../../generated/prisma/enums.js";
import { chatModel, chatModelName } from "../../lib/llm.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import type {
  IAuthUser,
  ICreateAIGenerationPayload,
  IListAIGenerationsQuery,
} from "./ai.interface.js";

const SYSTEM_INSTRUCTION_BY_TYPE: Record<ai_generation_type, string> = {
  [ai_generation_type.SUMMARY]:
    "You are an educational assistant. Produce a clear, structured summary of the given lesson with key takeaways.",
  [ai_generation_type.QUIZ]:
    "You are an educational assistant. Create a short multiple-choice quiz (5 questions with options A-D and correct answers marked) based strictly on the given lesson.",
  [ai_generation_type.QUESTION]:
    "You are an educational assistant. Generate thoughtful practice/discussion questions with brief sample answers based strictly on the given lesson.",
};

const generationChain = ChatPromptTemplate.fromMessages([
  ["system", "{systemPrompt}"],
  [
    "human",
    "Lesson Title: {title}\nModule: {moduleTitle}\n\nContent:\n{content}\n\nExtra Instructions:\n{instructions}",
  ],
])
  .pipe(chatModel)
  .pipe(new StringOutputParser());

const modelNameValue = chatModelName ? chatModelName.slice(0, 100) : null;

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
      isPublished: true,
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

  if (user.role === user_role.STUDENT) {
    if (!lesson.isPublished) {
      throw new AppError(httpStatus.NOT_FOUND, "Published lesson not found");
    }
    if (payload.saveToLessonSummary) {
      throw new AppError(
        httpStatus.FORBIDDEN,
        "Only instructors or admins can save official lesson summaries",
      );
    }
  } else if (
    user.role === user_role.INSTRUCTOR &&
    lesson.module.course.instructorId !== user.id
  ) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You can only generate content for lessons in your own courses",
    );
  }

  const shouldSaveSummary =
    Boolean(payload.saveToLessonSummary) &&
    payload.type === ai_generation_type.SUMMARY &&
    user.role !== user_role.STUDENT;

  try {
    const generatedContent = await generationChain.invoke({
      systemPrompt: SYSTEM_INSTRUCTION_BY_TYPE[payload.type],
      title: lesson.title,
      moduleTitle: lesson.module.title,
      content: lesson.content ?? "No text content provided.",
      instructions: payload.prompt ?? "None.",
    });

    return prisma.$transaction(async (tx) => {
      const generation = await tx.aIGeneration.create({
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

      return generation;
    });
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