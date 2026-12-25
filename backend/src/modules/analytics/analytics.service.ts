import httpStatus from "http-status";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import type {
	AdminAnalyticsQuery,
	InstructorAnalyticsQuery,
} from "./analytics.validation.js";

const round1 = (value: number) => Math.round(value * 10) / 10;

const monthKey = (date: Date) =>
	`${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;

const monthLabel = (key: string) => {
	const [year, month] = key.split("-").map(Number);
	return new Date(Date.UTC(year, month - 1, 1)).toLocaleString("en-US", {
		month: "short",
		timeZone: "UTC",
	});
};

const pctChange = (current: number, previous: number) => {
	if (previous === 0) return current > 0 ? 100 : 0;
	return round1(((current - previous) / previous) * 100);
};

const buildMonthKeys = (dates: Date[], end = new Date()): string[] => {
	if (dates.length === 0) return [];
	const earliest = new Date(Math.min(...dates.map((d) => d.getTime())));
	const start = new Date(
		Date.UTC(earliest.getUTCFullYear(), earliest.getUTCMonth(), 1),
	);
	const endMonth = new Date(
		Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 1),
	);
	const keys: string[] = [];
	const cursor = new Date(start);
	while (cursor <= endMonth) {
		keys.push(monthKey(cursor));
		cursor.setUTCMonth(cursor.getUTCMonth() + 1);
	}
	return keys.slice(-12);
};

export class AnalyticsService {
	/** GET /analytics/student — STUDENT only */
	static async getStudentAnalytics(studentId: string) {
		const enrollments = await prisma.enrollment.findMany({
			where: { studentId, status: { in: ["ACTIVE", "COMPLETED"] } },
			include: {
				course: {
					select: {
						id: true,
						title: true,
						slug: true,
						modules: {
							select: {
								lessons: {
									where: { isPublished: true },
									select: { id: true },
								},
							},
						},
					},
				},
			},
		});

		const courseIds = enrollments.map((e) => e.courseId);
		const allLessonIds = enrollments.flatMap((e) =>
			e.course.modules.flatMap((m) => m.lessons.map((l) => l.id)),
		);

		const [completedRows, quizAttempts, learningGaps, assignments] =
			await Promise.all([
				allLessonIds.length > 0
					? prisma.lessonProgress.findMany({
							where: {
								studentId,
								lessonId: { in: allLessonIds },
								isCompleted: true,
							},
							select: { lessonId: true },
						})
					: Promise.resolve([]),
				prisma.quizAttempt.findMany({
					where: {
						studentId,
						grades: { some: { isPublished: true } },
					},
					orderBy: { startedAt: "desc" },
					take: 20,
					include: {
						quiz: { select: { title: true, totalMarks: true } },
						grades: {
							where: { isPublished: true },
							orderBy: { updatedAt: "desc" },
							take: 1,
							select: { marksObtained: true, updatedAt: true },
						},
					},
				}),
				prisma.learningGap.findMany({
					where: { studentId },
					orderBy: { masteryScore: "asc" },
					take: 10,
					include: {
						course: { select: { title: true } },
						lesson: { select: { title: true } },
					},
				}),
				courseIds.length > 0
					? prisma.assignment.findMany({
							where: {
								deadline: { gte: new Date() },
								lesson: { module: { courseId: { in: courseIds } } },
							},
							orderBy: { deadline: "asc" },
							take: 10,
							include: {
								lesson: {
									select: {
										id: true,
										module: {
											select: {
												course: { select: { id: true, title: true } },
											},
										},
									},
								},
								submissions: {
									where: { studentId },
									select: { id: true },
									take: 1,
								},
							},
						})
					: Promise.resolve([]),
			]);

		const completedSet = new Set(completedRows.map((r) => r.lessonId));

		const courseProgress = enrollments.map((enr) => {
			const lessonIds = enr.course.modules.flatMap((m) =>
				m.lessons.map((l) => l.id),
			);
			const totalLessons = lessonIds.length;
			const completedLessons = lessonIds.filter((id) =>
				completedSet.has(id),
			).length;
			const progressPercentage =
				totalLessons === 0
					? enr.status === "COMPLETED"
						? 100
						: 0
					: round1((completedLessons / totalLessons) * 100);

			return {
				courseId: enr.courseId,
				title: enr.course.title,
				slug: enr.course.slug,
				completedLessons,
				totalLessons,
				progressPercentage,
				status: enr.status,
			};
		});

		const enrolledCoursesCount = enrollments.length;
		const completedCoursesCount = enrollments.filter(
			(e) => e.status === "COMPLETED",
		).length;
		const avgCompletionPercentage =
			enrolledCoursesCount > 0
				? round1(
						courseProgress.reduce((sum, c) => sum + c.progressPercentage, 0) /
							enrolledCoursesCount,
					)
				: 0;

		const quizScoreTrend = [...quizAttempts].reverse().map((attempt, idx) => {
			const grade = attempt.grades[0];
			const marksObtained = Number(grade?.marksObtained ?? 0);
			const totalMarks =
				attempt.quiz.totalMarks != null
					? Number(attempt.quiz.totalMarks)
					: undefined;
			const scorePercentage =
				totalMarks && totalMarks > 0
					? round1((marksObtained / totalMarks) * 100)
					: 0;
			const date =
				attempt.submittedAt ?? attempt.startedAt ?? grade?.updatedAt ?? new Date();

			return {
				label: `Quiz ${idx + 1}`,
				quizTitle: attempt.quiz.title,
				date: date.toISOString(),
				scorePercentage,
				marksObtained,
				totalMarks,
			};
		});

		const avgQuizScore =
			quizScoreTrend.length > 0
				? round1(
						quizScoreTrend.reduce((sum, q) => sum + q.scorePercentage, 0) /
							quizScoreTrend.length,
					)
				: null;

		const weakTopics = learningGaps
			.map((gap) => ({
				id: gap.id,
				courseId: gap.courseId,
				lessonId: gap.lessonId,
				courseTitle: gap.course.title,
				lessonTitle: gap.lesson?.title ?? null,
				topic: gap.topic || gap.lesson?.title || "Topic Review",
				masteryScore: Number(gap.masteryScore ?? 0),
				detectedAt: gap.detectedAt.toISOString(),
			}))
			.sort((a, b) => a.masteryScore - b.masteryScore);

		const upcomingDeadlines = assignments.map((a) => ({
			assignmentId: a.id,
			title: a.title,
			courseId: a.lesson.module.course.id,
			courseTitle: a.lesson.module.course.title,
			lessonId: a.lesson.id,
			deadline: a.deadline!.toISOString(),
			totalMarks: a.totalMarks != null ? Number(a.totalMarks) : null,
			isSubmitted: a.submissions.length > 0,
		}));

		return {
			enrolledCoursesCount,
			completedCoursesCount,
			avgCompletionPercentage,
			avgQuizScore,
			courseProgress,
			quizScoreTrend,
			weakTopics,
			upcomingDeadlines,
		};
	}

	/** GET /analytics/instructor — INSTRUCTOR (optional courseId) */
	static async getInstructorAnalytics(
		instructorId: string,
		query: InstructorAnalyticsQuery,
	) {
		const courses = await prisma.course.findMany({
			where: query.courseId
				? { id: query.courseId, instructorId }
				: { instructorId },
			select: { id: true, title: true },
		});

		if (query.courseId && courses.length === 0) {
			throw new AppError(
				httpStatus.NOT_FOUND,
				"Course not found or not owned by you",
			);
		}

		const courseIds = courses.map((c) => c.id);
		if (courseIds.length === 0) {
			return {
				totalRevenue: 0,
				activeStudents: 0,
				pendingGradingCount: 0,
				pendingSubmissionsCount: 0,
				pendingQuizAttemptsCount: 0,
				avgAttendanceRate: 0,
				revenueTrend: [],
				enrollmentTrend: [],
				courseAttendance: [],
			};
		}

		const [
			orderItems,
			enrollments,
			pendingSubmissionsCount,
			pendingQuizAttemptsCount,
			attendanceSessions,
		] = await Promise.all([
			prisma.orderItem.findMany({
				where: {
					courseId: { in: courseIds },
					order: { payments: { some: { status: "SUCCESS" } } },
				},
				select: {
					price: true,
					order: {
						select: {
							createdAt: true,
							payments: {
								where: { status: "SUCCESS" },
								orderBy: { paidAt: "asc" },
								take: 1,
								select: { paidAt: true, createdAt: true },
							},
						},
					},
				},
			}),
			prisma.enrollment.findMany({
				where: {
					courseId: { in: courseIds },
					status: { in: ["ACTIVE", "COMPLETED"] },
				},
				select: { status: true, enrolledAt: true },
			}),
			prisma.assignmentSubmission.count({
				where: {
					status: { in: ["SUBMITTED", "LATE"] },
					assignment: { lesson: { module: { courseId: { in: courseIds } } } },
				},
			}),
			prisma.quizAttempt.count({
				where: {
					isGraded: false,
					submittedAt: { not: null },
					quiz: { lesson: { module: { courseId: { in: courseIds } } } },
				},
			}),
			prisma.attendanceSession.findMany({
				where: { courseId: { in: courseIds } },
				select: {
					courseId: true,
					records: { select: { status: true } },
				},
			}),
		]);

		const revenueByMonth = new Map<string, number>();
		const revenueDates: Date[] = [];
		let totalRevenue = 0;

		for (const item of orderItems) {
			const price = Number(item.price);
			totalRevenue += price;
			const payment = item.order.payments[0];
			const date = payment?.paidAt ?? payment?.createdAt ?? item.order.createdAt;
			revenueDates.push(date);
			const key = monthKey(date);
			revenueByMonth.set(key, (revenueByMonth.get(key) ?? 0) + price);
		}

		const revenueTrend = buildMonthKeys(revenueDates).map((key) => ({
			month: monthLabel(key),
			revenue: Math.round((revenueByMonth.get(key) ?? 0) * 100) / 100,
		}));

		const enrollmentsByMonth = new Map<string, number>();
		const enrollmentDates: Date[] = [];
		let activeStudents = 0;

		for (const enr of enrollments) {
			if (enr.status === "ACTIVE") activeStudents++;
			enrollmentDates.push(enr.enrolledAt);
			const key = monthKey(enr.enrolledAt);
			enrollmentsByMonth.set(key, (enrollmentsByMonth.get(key) ?? 0) + 1);
		}

		const enrollmentTrend = buildMonthKeys(enrollmentDates).map((key) => ({
			month: monthLabel(key),
			enrollments: enrollmentsByMonth.get(key) ?? 0,
		}));

		const attendanceByCourse = new Map<
			string,
			{ sessionsCount: number; present: number; late: number; absent: number }
		>();
		let totalPresentOrLate = 0;
		let totalRecords = 0;

		for (const session of attendanceSessions) {
			const bucket = attendanceByCourse.get(session.courseId) ?? {
				sessionsCount: 0,
				present: 0,
				late: 0,
				absent: 0,
			};
			bucket.sessionsCount++;
			for (const rec of session.records) {
				totalRecords++;
				if (rec.status === "PRESENT") {
					bucket.present++;
					totalPresentOrLate++;
				} else if (rec.status === "LATE") {
					bucket.late++;
					totalPresentOrLate++;
				} else {
					bucket.absent++;
				}
			}
			attendanceByCourse.set(session.courseId, bucket);
		}

		const courseAttendance = courses.map((course) => {
			const bucket = attendanceByCourse.get(course.id) ?? {
				sessionsCount: 0,
				present: 0,
				late: 0,
				absent: 0,
			};
			const total = bucket.present + bucket.late + bucket.absent;
			return {
				courseId: course.id,
				courseTitle: course.title,
				sessionsCount: bucket.sessionsCount,
				attendanceRate:
					total > 0 ? round1(((bucket.present + bucket.late) / total) * 100) : 0,
				presentCount: bucket.present,
				lateCount: bucket.late,
				absentCount: bucket.absent,
			};
		});

		const avgAttendanceRate =
			totalRecords > 0 ? round1((totalPresentOrLate / totalRecords) * 100) : 0;

		return {
			totalRevenue: Math.round(totalRevenue * 100) / 100,
			activeStudents,
			pendingGradingCount: pendingSubmissionsCount + pendingQuizAttemptsCount,
			pendingSubmissionsCount,
			pendingQuizAttemptsCount,
			avgAttendanceRate,
			revenueTrend,
			enrollmentTrend,
			courseAttendance,
		};
	}

	/** GET /analytics/admin — ADMIN only */
	static async getAdminAnalytics(query: AdminAnalyticsQuery) {
		const now = new Date();
		const fromDate = query.from ? new Date(query.from) : undefined;
		const toDate = query.to ? new Date(query.to) : undefined;
		if (toDate && query.to?.length === 10) {
			toDate.setUTCHours(23, 59, 59, 999);
		}

		const rangeFilter =
			fromDate || toDate
				? {
						...(fromDate ? { gte: fromDate } : {}),
						...(toDate ? { lte: toDate } : {}),
					}
				: undefined;

		// Previous comparison window: equal span before `from`, or previous UTC calendar month.
		let prevStart: Date;
		let prevEnd: Date;
		let currStart: Date;
		let currEnd: Date;
		if (fromDate && toDate) {
			currStart = fromDate;
			currEnd = toDate;
			const span = Math.max(toDate.getTime() - fromDate.getTime(), 86_400_000);
			prevEnd = new Date(fromDate.getTime() - 1);
			prevStart = new Date(fromDate.getTime() - span);
		} else {
			currStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
			currEnd = now;
			prevStart = new Date(
				Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1),
			);
			prevEnd = new Date(currStart.getTime() - 1);
		}

		const monthStart = new Date(
			Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
		);

		const [
			paidOrders,
			successRefunds,
			pendingRefundAgg,
			prevPaidOrders,
			prevRefunds,
			currPaidOrders,
			currRefunds,
			allUsers,
			newUsersThisMonth,
			courseGroups,
			pendingAiEvaluations,
			recentCourses,
			recentRefunds,
			recentUsers,
			recentOrders,
		] = await Promise.all([
			prisma.order.findMany({
				where: {
					status: "PAID",
					...(rangeFilter ? { createdAt: rangeFilter } : {}),
				},
				select: { totalAmount: true, createdAt: true },
			}),
			prisma.refund.findMany({
				where: {
					status: "SUCCESS",
					...(rangeFilter ? { refundedAt: rangeFilter } : {}),
				},
				select: { amount: true, refundedAt: true },
			}),
			prisma.refund.aggregate({
				where: { status: "PENDING" },
				_count: { id: true },
				_sum: { amount: true },
			}),
			prisma.order.aggregate({
				where: { status: "PAID", createdAt: { gte: prevStart, lte: prevEnd } },
				_sum: { totalAmount: true },
			}),
			prisma.refund.aggregate({
				where: {
					status: "SUCCESS",
					refundedAt: { gte: prevStart, lte: prevEnd },
				},
				_sum: { amount: true },
			}),
			fromDate && toDate
				? Promise.resolve(null)
				: prisma.order.aggregate({
						where: {
							status: "PAID",
							createdAt: { gte: currStart, lte: currEnd },
						},
						_sum: { totalAmount: true },
					}),
			fromDate && toDate
				? Promise.resolve(null)
				: prisma.refund.aggregate({
						where: {
							status: "SUCCESS",
							refundedAt: { gte: currStart, lte: currEnd },
						},
						_sum: { amount: true },
					}),
			prisma.user.findMany({
				select: { isActive: true, createdAt: true },
			}),
			prisma.user.count({
				where: { createdAt: { gte: monthStart } },
			}),
			prisma.course.groupBy({
				by: ["status"],
				_count: { id: true },
			}),
			prisma.aIEvaluation.count({
				where: { status: "PENDING" },
			}),
			prisma.course.findMany({
				where: { status: "PUBLISHED" },
				orderBy: { updatedAt: "desc" },
				take: 4,
				select: { id: true, title: true, updatedAt: true },
			}),
			prisma.refund.findMany({
				where: { refundedAt: { not: null } },
				orderBy: { refundedAt: "desc" },
				take: 4,
				select: { id: true, amount: true, status: true, refundedAt: true },
			}),
			prisma.user.findMany({
				orderBy: { createdAt: "desc" },
				take: 4,
				select: { id: true, name: true, role: true, createdAt: true },
			}),
			prisma.order.findMany({
				where: { status: "PAID" },
				orderBy: { createdAt: "desc" },
				take: 4,
				select: {
					id: true,
					totalAmount: true,
					createdAt: true,
					student: { select: { name: true } },
				},
			}),
		]);

		const totalGmv = paidOrders.reduce(
			(sum, o) => sum + Number(o.totalAmount),
			0,
		);
		const totalRefunds = successRefunds.reduce(
			(sum, r) => sum + Number(r.amount),
			0,
		);
		const netRevenue = totalGmv - totalRefunds;
		const refundRate =
			totalGmv > 0 ? round1((totalRefunds / totalGmv) * 100) : 0;

		const prevGmv = Number(prevPaidOrders._sum.totalAmount ?? 0);
		const prevRef = Number(prevRefunds._sum.amount ?? 0);
		const currGmv =
			currPaidOrders !== null
				? Number(currPaidOrders._sum.totalAmount ?? 0)
				: totalGmv;
		const currRef =
			currRefunds !== null
				? Number(currRefunds._sum.amount ?? 0)
				: totalRefunds;

		const gmvChangePercent = pctChange(currGmv, prevGmv);
		const netRevenueChangePercent = pctChange(
			currGmv - currRef,
			prevGmv - prevRef,
		);

		const activeUsers = allUsers.filter((u) => u.isActive).length;

		let publishedCourses = 0;
		let draftCourses = 0;
		let archivedCourses = 0;
		for (const group of courseGroups) {
			if (group.status === "PUBLISHED") publishedCourses = group._count.id;
			else if (group.status === "DRAFT") draftCourses = group._count.id;
			else if (group.status === "ARCHIVED") archivedCourses = group._count.id;
		}
		const totalCourses = publishedCourses + draftCourses + archivedCourses;

		const gmvByMonth = new Map<string, number>();
		const refundsByMonth = new Map<string, number>();
		const trendDates: Date[] = [];

		for (const order of paidOrders) {
			trendDates.push(order.createdAt);
			const key = monthKey(order.createdAt);
			gmvByMonth.set(key, (gmvByMonth.get(key) ?? 0) + Number(order.totalAmount));
		}
		for (const refund of successRefunds) {
			if (!refund.refundedAt) continue;
			trendDates.push(refund.refundedAt);
			const key = monthKey(refund.refundedAt);
			refundsByMonth.set(
				key,
				(refundsByMonth.get(key) ?? 0) + Number(refund.amount),
			);
		}

		const monthlyTrend = buildMonthKeys(trendDates, toDate ?? now).map((key) => {
			const gmv = Math.round((gmvByMonth.get(key) ?? 0) * 100) / 100;
			const refunds = Math.round((refundsByMonth.get(key) ?? 0) * 100) / 100;
			return {
				month: monthLabel(key),
				netRevenue: Math.round((gmv - refunds) * 100) / 100,
				refunds,
				gmv,
			};
		});

		const userGrowthTrend = buildMonthKeys(
			allUsers.map((u) => u.createdAt),
			toDate ?? now,
		).map((key) => {
			const [year, month] = key.split("-").map(Number);
			const cutoff = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));
			const newUsers = allUsers.filter(
				(u) => monthKey(u.createdAt) === key,
			).length;
			const activeAsOf = allUsers.filter(
				(u) => u.isActive && u.createdAt <= cutoff,
			).length;
			return {
				month: monthLabel(key),
				activeUsers: activeAsOf,
				newUsers,
			};
		});

		const recentActivity = [
			...recentCourses.map((c) => ({
				id: `course-${c.id}`,
				title: "Course Published",
				description: `${c.title} is live`,
				endpoint: "PATCH /courses/:id/status",
				type: "COURSE",
				createdAt: c.updatedAt.toISOString(),
			})),
			...recentRefunds.map((r) => ({
				id: `refund-${r.id}`,
				title: "Refund Processed",
				description: `৳${Number(r.amount).toLocaleString()} · ${r.status ?? "UPDATED"}`,
				endpoint: "POST /payments/:id/refunds",
				type: "PAYMENT",
				createdAt: r.refundedAt!.toISOString(),
			})),
			...recentUsers.map((u) => ({
				id: `user-${u.id}`,
				title: "New User Registered",
				description: `${u.name} joined as ${u.role}`,
				endpoint: "POST /auth/sign-up/email",
				type: "USER",
				createdAt: u.createdAt.toISOString(),
			})),
			...recentOrders.map((o) => ({
				id: `order-${o.id}`,
				title: "Order Paid",
				description: `${o.student.name} · ৳${Number(o.totalAmount).toLocaleString()}`,
				endpoint: "POST /orders",
				type: "PAYMENT",
				createdAt: o.createdAt.toISOString(),
			})),
		]
			.sort(
				(a, b) =>
					new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
			)
			.slice(0, 8);

		return {
			totalGmv: Math.round(totalGmv * 100) / 100,
			netRevenue: Math.round(netRevenue * 100) / 100,
			totalRefunds: Math.round(totalRefunds * 100) / 100,
			pendingRefundsCount: pendingRefundAgg._count.id,
			pendingRefundsAmount: Number(pendingRefundAgg._sum.amount ?? 0),
			refundRate,
			gmvChangePercent,
			netRevenueChangePercent,
			activeUsers,
			newUsersThisMonth,
			publishedCourses,
			draftCourses,
			archivedCourses,
			totalCourses,
			pendingAiEvaluations,
			monthlyTrend,
			userGrowthTrend,
			recentActivity,
		};
	}
}
