// import httpStatus from "http-status";
// import { prisma } from "../../lib/prisma.js";
// import { AppError } from "../../utils/AppError.js";
// import type { AdminAnalyticsQuery, InstructorAnalyticsQuery } from "./analytics.validation.js";

// export class AnalyticsService {
//   /** GET /analytics/student — STUDENT only */
//   static async getStudentAnalytics(studentId: string) {
//     // 1. Enrolled courses count + completion
//     const enrollments = await prisma.enrollment.findMany({
//       where: { studentId, status: { in: ["ACTIVE", "COMPLETED"] } },
//       include: {
//         course: {
//           include: {
//             modules: {
//               include: {
//                 lessons: { select: { id: true } },
//               },
//             },
//           },
//         },
//       },
//     });

//     const enrolledCount = enrollments.length;

//     // Progress calculation
//     let totalCompletion = 0;
//     const courseProgress: Array<{
//       courseId: string;
//       title: string;
//       completionPercent: number;
//       status: string;
//     }> = [];

//     for (const enr of enrollments) {
//       const lessonIds = enr.course.modules.flatMap((m) => m.lessons.map((l) => l.id));
//       if (lessonIds.length === 0) {
//         courseProgress.push({
//           courseId: enr.courseId,
//           title: enr.course.title,
//           completionPercent: enr.status === "COMPLETED" ? 100 : 0,
//           status: enr.status,
//         });
//         continue;
//       }

//       const completed = await prisma.lessonProgress.count({
//         where: {
//           studentId,
//           lessonId: { in: lessonIds },
//           isCompleted: true,
//         },
//       });

//       const percent = Math.round((completed / lessonIds.length) * 100);
//       totalCompletion += percent;
//       courseProgress.push({
//         courseId: enr.courseId,
//         title: enr.course.title,
//         completionPercent: percent,
//         status: enr.status,
//       });
//     }

//     const avgCompletionPercent =
//       enrolledCount > 0 ? Math.round(totalCompletion / enrolledCount) : 0;

//     // 2. Quiz score trends (last 10 attempts)
//     const quizAttempts = await prisma.quizAttempt.findMany({
//       where: { studentId },
//       orderBy: { startedAt: "desc" },
//       take: 10,
//       include: {
//         quiz: { select: { title: true, totalMarks: true } },
//         grade: { select: { marksObtained: true, isPublished: true } },
//       },
//     });

//     const quizTrend = quizAttempts.map((a) => ({
//       attemptId: a.id,
//       quizTitle: a.quiz.title,
//       totalMarks: a.quiz.totalMarks ? Number(a.quiz.totalMarks) : null,
//       marksObtained: a.grade?.isPublished ? Number(a.grade.marksObtained) : null,
//       isGraded: a.isGraded,
//       startedAt: a.startedAt,
//     }));

//     // 3. Learning gaps summary
//     const learningGaps = await prisma.learningGap.findMany({
//       where: { studentId },
//       orderBy: { masteryScore: "asc" },
//       take: 10,
//       select: {
//         id: true,
//         topic: true,
//         masteryScore: true,
//         courseId: true,
//         createdAt: true,
//       },
//     });

//     return {
//       enrolledCount,
//       avgCompletionPercent,
//       courseProgress,
//       quizTrend,
//       learningGapsSummary: learningGaps,
//     };
//   }

//   /** GET /analytics/instructor — INSTRUCTOR (optional courseId) */
//   static async getInstructorAnalytics(
//     instructorId: string,
//     query: InstructorAnalyticsQuery,
//   ) {
//     const courseFilter = query.courseId
//       ? { id: query.courseId, instructorId }
//       : { instructorId };

//     const courses = await prisma.course.findMany({
//       where: courseFilter,
//       select: { id: true, title: true, price: true },
//     });

//     if (query.courseId && courses.length === 0) {
//       throw new AppError(httpStatus.NOT_FOUND, "Course not found or not owned by you");
//     }

//     const courseIds = courses.map((c) => c.id);

//     // Revenue (from PAID orders that contain these courses)
//     const orderItems = await prisma.orderItem.findMany({
//       where: {
//         courseId: { in: courseIds },
//         order: { status: "PAID" },
//       },
//       select: { price: true, courseId: true },
//     });

//     const totalRevenue = orderItems.reduce((sum, item) => sum + Number(item.price), 0);

//     // Active students (ACTIVE enrollments)
//     const activeStudents = await prisma.enrollment.count({
//       where: {
//         courseId: { in: courseIds },
//         status: "ACTIVE",
//       },
//     });

//     // Pending grading queue
//     // Quiz attempts not graded + assignment submissions not graded
//     const pendingQuizAttempts = await prisma.quizAttempt.count({
//       where: {
//         isGraded: false,
//         quiz: { lesson: { module: { courseId: { in: courseIds } } } },
//       },
//     });

//     const pendingSubmissions = await prisma.assignmentSubmission.count({
//       where: {
//         status: { in: ["SUBMITTED", "LATE"] },
//         assignment: { lesson: { module: { courseId: { in: courseIds } } } },
//       },
//     });

//     const pendingGradingCount = pendingQuizAttempts + pendingSubmissions;

//     // Attendance rate
//     const attendanceSessions = await prisma.attendanceSession.findMany({
//       where: { courseId: { in: courseIds } },
//       include: {
//         records: { select: { status: true } },
//       },
//     });

//     let totalRecords = 0;
//     let presentOrLate = 0;
//     for (const session of attendanceSessions) {
//       for (const rec of session.records) {
//         totalRecords++;
//         if (rec.status === "PRESENT" || rec.status === "LATE") {
//           presentOrLate++;
//         }
//       }
//     }

//     const attendanceRate =
//       totalRecords > 0 ? Math.round((presentOrLate / totalRecords) * 100) : null;

//     // Per-course breakdown (useful for dashboard)
//     const courseBreakdown = await Promise.all(
//       courses.map(async (course) => {
//         const enrollments = await prisma.enrollment.count({
//           where: { courseId: course.id, status: { in: ["ACTIVE", "COMPLETED"] } },
//         });
//         const revenue = orderItems
//           .filter((i) => i.courseId === course.id)
//           .reduce((s, i) => s + Number(i.price), 0);
//         return {
//           courseId: course.id,
//           title: course.title,
//           enrollments,
//           revenue,
//         };
//       }),
//     );

//     return {
//       totalRevenue,
//       activeStudents,
//       pendingGradingCount,
//       attendanceRate,
//       courseCount: courses.length,
//       courseBreakdown,
//     };
//   }

//   /** GET /analytics/admin — ADMIN only */
//   static async getAdminAnalytics(query: AdminAnalyticsQuery) {
//     const dateFilter: { gte?: Date; lte?: Date } = {};
//     if (query.from) dateFilter.gte = new Date(query.from);
//     if (query.to) {
//       const toDate = new Date(query.to);
//       // include the whole day if only date given
//       if (query.to.length === 10) toDate.setHours(23, 59, 59, 999);
//       dateFilter.lte = toDate;
//     }

//     const createdAtFilter =
//       Object.keys(dateFilter).length > 0 ? { createdAt: dateFilter } : {};

//     // Total GMV (all PAID order amounts in range)
//     const paidOrders = await prisma.order.findMany({
//       where: { status: "PAID", ...createdAtFilter },
//       select: { totalAmount: true },
//     });
//     const totalGMV = paidOrders.reduce((s, o) => s + Number(o.totalAmount), 0);

//     // Refunds
//     const refunds = await prisma.refund.findMany({
//       where: query.from || query.to
//         ? {
//             refundedAt: {
//               ...(query.from ? { gte: new Date(query.from) } : {}),
//               ...(query.to ? { lte: new Date(query.to) } : {}),
//             },
//           }
//         : {},
//       select: { amount: true },
//     });
//     const totalRefunds = refunds.reduce((s, r) => s + Number(r.amount), 0);

//     const netRevenue = totalGMV - totalRefunds;

//     // Active users (users who have at least one ACTIVE enrollment or recent login — simplified: isActive users)
//     const activeUsers = await prisma.user.count({
//       where: { isActive: true },
//     });

//     // Published courses
//     const publishedCourses = await prisma.course.count({
//       where: { status: "PUBLISHED" },
//     });

//     // Extra useful metrics
//     const totalStudents = await prisma.user.count({ where: { role: "STUDENT" } });
//     const totalInstructors = await prisma.user.count({ where: { role: "INSTRUCTOR" } });
//     const totalOrders = await prisma.order.count({
//       where: { ...createdAtFilter },
//     });

//     return {
//       totalGMV,
//       totalRefunds,
//       netRevenue,
//       activeUsers,
//       publishedCourses,
//       totalStudents,
//       totalInstructors,
//       totalOrders,
//       dateRange: {
//         from: query.from ?? null,
//         to: query.to ?? null,
//       },
//     };
//   }
// }

import httpStatus from "http-status";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import type { AdminAnalyticsQuery, InstructorAnalyticsQuery } from "./analytics.validation.js";

export class AnalyticsService {
  /** GET /analytics/student — STUDENT only */
  static async getStudentAnalytics(studentId: string) {
    const enrollments = await prisma.enrollment.findMany({
      where: { studentId, status: { in: ["ACTIVE", "COMPLETED"] } },
      include: {
        course: {
          include: {
            modules: {
              include: {
                lessons: { select: { id: true } },
              },
            },
          },
        },
      },
    });

    const enrolledCount = enrollments.length;

    let totalCompletion = 0;
    const courseProgress: Array<{
      courseId: string;
      title: string;
      completionPercent: number;
      status: string;
    }> = [];

    for (const enr of enrollments) {
      const lessonIds = enr.course.modules.flatMap((m) => m.lessons.map((l) => l.id));
      if (lessonIds.length === 0) {
        courseProgress.push({
          courseId: enr.courseId,
          title: enr.course.title,
          completionPercent: enr.status === "COMPLETED" ? 100 : 0,
          status: enr.status,
        });
        continue;
      }

      const completed = await prisma.lessonProgress.count({
        where: {
          studentId,
          lessonId: { in: lessonIds },
          isCompleted: true,
        },
      });

      const percent = Math.round((completed / lessonIds.length) * 100);
      totalCompletion += percent;
      courseProgress.push({
        courseId: enr.courseId,
        title: enr.course.title,
        completionPercent: percent,
        status: enr.status,
      });
    }

    const avgCompletionPercent =
      enrolledCount > 0 ? Math.round(totalCompletion / enrolledCount) : 0;

    // QuizAttempt → grades (plural), not grade
    const quizAttempts = await prisma.quizAttempt.findMany({
      where: { studentId },
      orderBy: { startedAt: "desc" },
      take: 10,
      include: {
        quiz: { select: { title: true, totalMarks: true } },
        grades: { select: { marksObtained: true, isPublished: true } },
      },
    });

    const quizTrend = quizAttempts.map((a) => {
      const publishedGrade = a.grades.find((g) => g.isPublished);
      return {
        attemptId: a.id,
        quizTitle: a.quiz.title,
        totalMarks: a.quiz.totalMarks ? Number(a.quiz.totalMarks) : null,
        marksObtained: publishedGrade ? Number(publishedGrade.marksObtained) : null,
        isGraded: a.isGraded,
        startedAt: a.startedAt,
      };
    });

    const learningGaps = await prisma.learningGap.findMany({
      where: { studentId },
      orderBy: { masteryScore: "asc" },
      take: 10,
      select: {
        id: true,
        topic: true,
        masteryScore: true,
        courseId: true,
        createdAt: true,
      },
    });

    return {
      enrolledCount,
      avgCompletionPercent,
      courseProgress,
      quizTrend,
      learningGapsSummary: learningGaps,
    };
  }

  /** GET /analytics/instructor — INSTRUCTOR (optional courseId) */
  static async getInstructorAnalytics(
    instructorId: string,
    query: InstructorAnalyticsQuery,
  ) {
    const courseFilter = query.courseId
      ? { id: query.courseId, instructorId }
      : { instructorId };

    const courses = await prisma.course.findMany({
      where: courseFilter,
      select: { id: true, title: true, price: true },
    });

    if (query.courseId && courses.length === 0) {
      throw new AppError(httpStatus.NOT_FOUND, "Course not found or not owned by you");
    }

    const courseIds = courses.map((c) => c.id);

    const orderItems = await prisma.orderItem.findMany({
      where: {
        courseId: { in: courseIds },
        order: { status: "PAID" },
      },
      select: { price: true, courseId: true },
    });

    const totalRevenue = orderItems.reduce((sum, item) => sum + Number(item.price), 0);

    const activeStudents = await prisma.enrollment.count({
      where: {
        courseId: { in: courseIds },
        status: "ACTIVE",
      },
    });

    const pendingQuizAttempts = await prisma.quizAttempt.count({
      where: {
        isGraded: false,
        quiz: { lesson: { module: { courseId: { in: courseIds } } } },
      },
    });

    const pendingSubmissions = await prisma.assignmentSubmission.count({
      where: {
        status: { in: ["SUBMITTED", "LATE"] },
        assignment: { lesson: { module: { courseId: { in: courseIds } } } },
      },
    });

    const pendingGradingCount = pendingQuizAttempts + pendingSubmissions;

    const attendanceSessions = await prisma.attendanceSession.findMany({
      where: { courseId: { in: courseIds } },
      include: {
        records: { select: { status: true } },
      },
    });

    let totalRecords = 0;
    let presentOrLate = 0;
    for (const session of attendanceSessions) {
      for (const rec of session.records) {
        totalRecords++;
        if (rec.status === "PRESENT" || rec.status === "LATE") {
          presentOrLate++;
        }
      }
    }

    const attendanceRate =
      totalRecords > 0 ? Math.round((presentOrLate / totalRecords) * 100) : null;

    const courseBreakdown = await Promise.all(
      courses.map(async (course) => {
        const enrollments = await prisma.enrollment.count({
          where: { courseId: course.id, status: { in: ["ACTIVE", "COMPLETED"] } },
        });
        const revenue = orderItems
          .filter((i) => i.courseId === course.id)
          .reduce((s, i) => s + Number(i.price), 0);
        return {
          courseId: course.id,
          title: course.title,
          enrollments,
          revenue,
        };
      }),
    );

    return {
      totalRevenue,
      activeStudents,
      pendingGradingCount,
      attendanceRate,
      courseCount: courses.length,
      courseBreakdown,
    };
  }

  /** GET /analytics/admin — ADMIN only */
  static async getAdminAnalytics(query: AdminAnalyticsQuery) {
    const dateFilter: { gte?: Date; lte?: Date } = {};
    if (query.from) dateFilter.gte = new Date(query.from);
    if (query.to) {
      const toDate = new Date(query.to);
      if (query.to.length === 10) toDate.setHours(23, 59, 59, 999);
      dateFilter.lte = toDate;
    }

    const createdAtFilter =
      Object.keys(dateFilter).length > 0 ? { createdAt: dateFilter } : {};

    const paidOrders = await prisma.order.findMany({
      where: { status: "PAID", ...createdAtFilter },
      select: { totalAmount: true },
    });
    const totalGMV = paidOrders.reduce((s, o) => s + Number(o.totalAmount), 0);

    const refunds = await prisma.refund.findMany({
      where: query.from || query.to
        ? {
            refundedAt: {
              ...(query.from ? { gte: new Date(query.from) } : {}),
              ...(query.to ? { lte: new Date(query.to) } : {}),
            },
          }
        : {},
      select: { amount: true },
    });
    const totalRefunds = refunds.reduce((s, r) => s + Number(r.amount), 0);

    const netRevenue = totalGMV - totalRefunds;

    const activeUsers = await prisma.user.count({
      where: { isActive: true },
    });

    const publishedCourses = await prisma.course.count({
      where: { status: "PUBLISHED" },
    });

    const totalStudents = await prisma.user.count({ where: { role: "STUDENT" } });
    const totalInstructors = await prisma.user.count({ where: { role: "INSTRUCTOR" } });
    const totalOrders = await prisma.order.count({
      where: { ...createdAtFilter },
    });

    return {
      totalGMV,
      totalRefunds,
      netRevenue,
      activeUsers,
      publishedCourses,
      totalStudents,
      totalInstructors,
      totalOrders,
      dateRange: {
        from: query.from ?? null,
        to: query.to ?? null,
      },
    };
  }
}