import httpStatus from "http-status";
import { notification_type, user_role } from "../../../generated/prisma/enums.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { NotificationService } from "../notification/notification.service.js";
import type {
  IAuthUser,
  ICreateLearningGapPayload,
  IListLearningGapsQuery,
  IUpdateLearningGapPayload,
} from "./ai.interface.js";

const MASTERY_THRESHOLD = 70;

const learningGapInclude = {
  course: { select: { id: true, title: true, slug: true } },
  lesson: { select: { id: true, title: true } },
} as const;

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

  const gap = await prisma.learningGap.create({
    data: {
      studentId: payload.studentId,
      courseId: payload.courseId,
      lessonId: payload.lessonId ?? null,
      topic: payload.topic ?? null,
      description: payload.description ?? null,
      masteryScore: payload.masteryScore ?? null,
    },
    include: learningGapInclude,
  });

  void NotificationService.createNotification({
    userId: payload.studentId,
    title: "New Learning Gap Identified",
    message: payload.topic
      ? `Review suggested on topic: ${payload.topic}`
      : "A new area for review has been added to your learning profile.",
    type: notification_type.AI,
  }).catch((err) =>
    console.warn("LearningGap: notification emit skipped:", err instanceof Error ? err.message : err),
  );

  return gap;
};

const getLearningGaps = async (
  user: IAuthUser,
  query: IListLearningGapsQuery,
) => {
  const page = Math.max(1, query.page ?? 1);
  const limit = Math.min(50, Math.max(1, query.limit ?? 20));
  const skip = (page - 1) * limit;

  const where = {
    ...(query.studentId ? { studentId: query.studentId } : {}),
    ...(query.courseId ? { courseId: query.courseId } : {}),
    ...(query.lessonId ? { lessonId: query.lessonId } : {}),
    ...(user.role === user_role.INSTRUCTOR
      ? { course: { instructorId: user.id } }
      : {}),
  };

  const [data, total] = await Promise.all([
    prisma.learningGap.findMany({
      where,
      include: learningGapInclude,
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
    include: learningGapInclude,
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

// shortcut: rule-based mastery detection (<70% score), upgrade to LLM topic clustering if needed
const detectLearningGapsForStudent = async (
  studentId: string,
  courseId?: string,
) => {
  const [attempts, submissions] = await Promise.all([
    prisma.quizAttempt.findMany({
      where: {
        studentId,
        isGraded: true,
        score: { not: null },
        ...(courseId ? { quiz: { lesson: { module: { courseId } } } } : {}),
      },
      include: {
        quiz: {
          include: {
            lesson: {
              select: {
                id: true,
                title: true,
                module: { select: { courseId: true } },
              },
            },
          },
        },
      },
    }),
    prisma.assignmentSubmission.findMany({
      where: {
        studentId,
        status: "GRADED",
        ...(courseId
          ? { assignment: { lesson: { module: { courseId } } } }
          : {}),
      },
      include: {
        grades: { orderBy: { updatedAt: "desc" }, take: 1 },
        assignment: {
          include: {
            lesson: {
              select: {
                id: true,
                title: true,
                module: { select: { courseId: true } },
              },
            },
          },
        },
      },
    }),
  ]);

  const samples = new Map<
    string,
    { courseId: string; lessonId: string; title: string; scores: number[] }
  >();

  const recordSample = (
    cId: string,
    lessonId: string,
    title: string,
    score: number,
    totalMarks: number,
  ) => {
    if (!Number.isFinite(score) || !Number.isFinite(totalMarks) || totalMarks <= 0) {
      return;
    }
    const pct = Math.min(100, Math.max(0, (score / totalMarks) * 100));
    const current = samples.get(lessonId) ?? {
      courseId: cId,
      lessonId,
      title,
      scores: [],
    };
    current.scores.push(pct);
    samples.set(lessonId, current);
  };

  for (const attempt of attempts) {
    recordSample(
      attempt.quiz.lesson.module.courseId,
      attempt.quiz.lesson.id,
      attempt.quiz.lesson.title,
      Number(attempt.score),
      Number(attempt.quiz.totalMarks ?? 0),
    );
  }

  for (const submission of submissions) {
    const grade = submission.grades[0];
    if (!grade || grade.marksObtained === null) continue;
    recordSample(
      submission.assignment.lesson.module.courseId,
      submission.assignment.lesson.id,
      submission.assignment.lesson.title,
      Number(grade.marksObtained),
      Number(submission.assignment.totalMarks ?? 0),
    );
  }

  const detectedGaps = [];

  for (const sample of samples.values()) {
    const avgMastery = Number(
      (
        sample.scores.reduce((sum, s) => sum + s, 0) / sample.scores.length
      ).toFixed(2),
    );

    const existingGap = await prisma.learningGap.findFirst({
      where: {
        studentId,
        courseId: sample.courseId,
        lessonId: sample.lessonId,
      },
    });

    if (avgMastery < MASTERY_THRESHOLD) {
      const description = `Average mastery across graded assessments is ${avgMastery}%, below the ${MASTERY_THRESHOLD}% target.`;
      const gap = existingGap
        ? await prisma.learningGap.update({
            where: { id: existingGap.id },
            data: {
              masteryScore: avgMastery,
              description,
              detectedAt: new Date(),
            },
            include: learningGapInclude,
          })
        : await prisma.learningGap.create({
            data: {
              studentId,
              courseId: sample.courseId,
              lessonId: sample.lessonId,
              topic: sample.title,
              description,
              masteryScore: avgMastery,
            },
            include: learningGapInclude,
          });
      detectedGaps.push(gap);

      const existingRec = await prisma.recommendation.findFirst({
        where: {
          studentId,
          lessonId: sample.lessonId,
          isCompleted: false,
        },
      });
      if (!existingRec) {
        await prisma.recommendation.create({
          data: {
            studentId,
            courseId: sample.courseId,
            lessonId: sample.lessonId,
            title: `Review: ${sample.title}`,
            reason: description,
          },
        });
        void NotificationService.createNotification({
          userId: studentId,
          title: "New Study Recommendation",
          message: `Review recommended for "${sample.title}" (${avgMastery}% mastery).`,
          type: notification_type.AI,
        }).catch((err) =>
          console.warn("LearningGap: rec notification skipped:", err instanceof Error ? err.message : err),
        );
      }
    } else if (existingGap) {
      await prisma.learningGap.update({
        where: { id: existingGap.id },
        data: { masteryScore: avgMastery },
      });
    }
  }

  return detectedGaps;
};

export const LearningGapServices = {
  createLearningGap,
  getLearningGaps,
  updateLearningGap,
  deleteLearningGap,
  detectLearningGapsForStudent,
};
