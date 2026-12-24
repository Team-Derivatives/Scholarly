import httpStatus from "http-status";
import { notification_type, user_role } from "../../../generated/prisma/enums.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import type {
  IAuthUser,
  ICreateRecommendationPayload,
  IListRecommendationsQuery,
} from "./ai.interface.js";

const assertRecommendationAccess = async (user: IAuthUser, id: string) => {
  const item = await prisma.recommendation.findUnique({ where: { id } });
  if (!item) {
    throw new AppError(httpStatus.NOT_FOUND, "Recommendation not found");
  }
  if (user.role === user_role.STUDENT && item.studentId !== user.id) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You do not have permission to access this recommendation",
    );
  }
  return item;
};

const createRecommendation = async (
  actor: IAuthUser,
  payload: ICreateRecommendationPayload,
) => {
  if (payload.courseId) {
    const course = await prisma.course.findUnique({
      where: { id: payload.courseId },
      select: { id: true, instructorId: true },
    });
    if (!course) {
      throw new AppError(httpStatus.NOT_FOUND, "Course not found");
    }
    if (
      actor.role === user_role.INSTRUCTOR &&
      course.instructorId !== actor.id
    ) {
      throw new AppError(
        httpStatus.FORBIDDEN,
        "You can only create recommendations for your own courses",
      );
    }
  }

  if (payload.lessonId) {
    const lesson = await prisma.lesson.findUnique({
      where: { id: payload.lessonId },
      select: {
        id: true,
        module: { select: { courseId: true, course: { select: { instructorId: true } } } },
      },
    });
    if (!lesson) {
      throw new AppError(httpStatus.NOT_FOUND, "Lesson not found");
    }
    if (
      actor.role === user_role.INSTRUCTOR &&
      lesson.module.course.instructorId !== actor.id
    ) {
      throw new AppError(
        httpStatus.FORBIDDEN,
        "You can only recommend lessons from your own courses",
      );
    }
    if (payload.courseId && lesson.module.courseId !== payload.courseId) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "Lesson does not belong to the specified course",
      );
    }
  }

  return prisma.$transaction(async (tx) => {
    const recommendation = await tx.recommendation.create({
      data: {
        studentId: payload.studentId,
        courseId: payload.courseId ?? null,
        lessonId: payload.lessonId ?? null,
        title: payload.title,
        reason: payload.reason ?? null,
      },
    });

    await tx.notification.create({
      data: {
        userId: payload.studentId,
        title: "New Study Recommendation",
        message: payload.title,
        type: notification_type.AI,
      },
    });

    return recommendation;
  });
};

const getRecommendations = async (query: IListRecommendationsQuery) => {
  const page = Math.max(1, query.page ?? 1);
  const limit = Math.min(50, Math.max(1, query.limit ?? 20));
  const skip = (page - 1) * limit;

  const where = {
    ...(query.studentId ? { studentId: query.studentId } : {}),
    ...(query.courseId ? { courseId: query.courseId } : {}),
    ...(query.isCompleted !== undefined
      ? { isCompleted: query.isCompleted }
      : {}),
  };

  const [data, total] = await Promise.all([
    prisma.recommendation.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.recommendation.count({ where }),
  ]);

  return {
    data,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const updateRecommendationStatus = async (
  user: IAuthUser,
  id: string,
  isCompleted: boolean,
) => {
  await assertRecommendationAccess(user, id);

  return prisma.recommendation.update({
    where: { id },
    data: { isCompleted },
  });
};

const deleteRecommendation = async (user: IAuthUser, id: string) => {
  await assertRecommendationAccess(user, id);
  await prisma.recommendation.delete({ where: { id } });
};

export const RecommendationServices = {
  createRecommendation,
  getRecommendations,
  updateRecommendationStatus,
  deleteRecommendation,
};