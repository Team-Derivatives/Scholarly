import { Document } from "@langchain/core/documents";
import { prisma } from "../../lib/prisma.js";
import { vectorStore } from "../../lib/vectorStore.js";

const INDEX_BATCH_SIZE = 20;

const indexableLessonSelect = {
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
} as const;

type TIndexableLesson = {
  id: string;
  title: string;
  content: string | null;
  moduleId: string;
  module: {
    title: string;
    courseId: string;
  };
};

export const buildLessonDocument = (lesson: TIndexableLesson) =>
  new Document({
    pageContent: [
      `Lesson: ${lesson.title}`,
      `Module: ${lesson.module.title}`,
      lesson.content ? `Content: ${lesson.content}` : "",
    ]
      .filter(Boolean)
      .join("\n"),
    metadata: {
      lessonId: lesson.id,
      moduleId: lesson.moduleId,
      courseId: lesson.module.courseId,
    },
  });

export const upsertLessonEmbedding = async (lessonId: string) => {
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    select: {
      ...indexableLessonSelect,
      isPublished: true,
    },
  });

  await vectorStore.delete({ ids: [lessonId] });

  if (!lesson || !lesson.isPublished) {
    return;
  }

  await vectorStore.addDocuments([buildLessonDocument(lesson)], {
    ids: [lesson.id],
  });
};

export const reindexAllLessons = async () => {
  const lessons = await prisma.lesson.findMany({
    where: {
      isPublished: true,
    },
    select: indexableLessonSelect,
  });

  const publishedIds = lessons.map((lesson) => lesson.id);

  await prisma.lessonEmbedding.deleteMany({
    where: publishedIds.length ? { id: { notIn: publishedIds } } : {},
  });

  for (let i = 0; i < lessons.length; i += INDEX_BATCH_SIZE) {
    const batch = lessons.slice(i, i + INDEX_BATCH_SIZE);
    const ids = batch.map((lesson) => lesson.id);

    await vectorStore.delete({ ids });
    await vectorStore.addDocuments(batch.map(buildLessonDocument), { ids });
  }

  return lessons.length;
};