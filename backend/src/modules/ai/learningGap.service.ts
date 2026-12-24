import httpStatus from "http-status";
import { notification_type, user_role } from "../../../generated/prisma/enums.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import type {
  IAuthUser,
  ICreateLearningGapPayload,
  IListLearningGapsQuery,
  IUpdateLearningGapPayload,
} from "./ai.interface.js";

const assertCourseManageAccess = async (user: IAuthUser, courseId: string) => {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { id: true, instructorId: true },
  });

  if (!course) {
    throw new AppError(httpStatus.NOT_FOUND, "Course not found");
  }

  if (
    user.role === user_role.INSTRUCTOR &&
    course.instructorId !== user.id
  ) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You can only manage learning gaps for your own courses",
    );
  }

  return course;
};

const createLearningGap = async (
  actor: IAuthUser,
  payload: ICreateLearningGapPayload,
) => {
  await assertCourseManageAccess(actor, payload.courseId);

  if (payload.lessonId) {
    const lesson = await prisma.lesson.findUnique({
      where: { id: payload.lessonId },
      select: { id: true, module: { select: { courseId: true } } },
    });
    if (!lesson) {
      throw new AppError(httpStatus.NOT_FOUND, "Lesson not found");
    }
    if (lesson.module.courseId !== payload.courseId) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "Lesson does not belong to the specified course",
      );
    }
  }

  return prisma.$transaction(async (tx) => {
    const gap = await tx.learningGap.create({
      data: {
        studentId: payload.studentId,
        courseId: payload.courseId,
        lessonId: payload.lessonId ?? null,
        topic: payload.topic ?? null,
        description: payload.description ?? null,
        masteryScore: payload.masteryScore ?? null,
      },
    });

    await tx.notification.create({
      data: {
        userId: payload.studentId,
        title: "New Learning Gap Identified",
        message: payload.topic
          ? `Review suggested on topic: ${payload.topic}`
          : "A new area for review has been added to your learning profile.",
        type: notification_type.AI,
      },
    });

    return gap;
  });
};

const getLearningGaps = async (query: IListLearningGapsQuery) => {
  const page = Math.max(1, query.page ?? 1);
  const limit = Math.min(50, Math.max(1, query.limit ?? 20));
  const skip = (page - 1) * limit;

  const where = {
    ...(query.studentId ? { studentId: query.studentId } : {}),
    ...(query.courseId ? { courseId: query.courseId } : {}),
    ...(query.lessonId ? { lessonId: query.lessonId } : {}),
  };

  const [data, total] = await Promise.all([
    prisma.learningGap.findMany({
      where,
      orderBy: { detectedAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.learningGap.count({ where }),
  ]);

  return {
    data,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const updateLearningGap = async (
  actor: IAuthUser,
  id: string,
  payload: IUpdateLearningGapPayload,
) => {
  const existing = await prisma.learningGap.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(httpStatus.NOT_FOUND, "Learning gap not found");
  }

  await assertCourseManageAccess(actor, existing.courseId);

  return prisma.learningGap.update({
    where: { id },
    data: {
      ...(payload.topic !== undefined ? { topic: payload.topic } : {}),
      ...(payload.description !== undefined
        ? { description: payload.description }
        : {}),
      ...(payload.masteryScore !== undefined
        ? { masteryScore: payload.masteryScore }
        : {}),
    },
  });
};

const deleteLearningGap = async (actor: IAuthUser, id: string) => {
  const existing = await prisma.learningGap.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(httpStatus.NOT_FOUND, "Learning gap not found");
  }

  await assertCourseManageAccess(actor, existing.courseId);

  await prisma.learningGap.delete({ where: { id } });
};

export const LearningGapServices = {
  createLearningGap,
  getLearningGaps,
  updateLearningGap,
  deleteLearningGap,
};