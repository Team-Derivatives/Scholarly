import { beforeEach, describe, expect, it, vi } from "vitest";

const mockPrisma = {
	enrollment: { findMany: vi.fn() },
	lessonProgress: { findMany: vi.fn() },
	quizAttempt: { findMany: vi.fn(), count: vi.fn() },
	learningGap: { findMany: vi.fn() },
	assignment: { findMany: vi.fn() },
	course: { findMany: vi.fn(), groupBy: vi.fn() },
	orderItem: { findMany: vi.fn() },
	assignmentSubmission: { count: vi.fn() },
	attendanceSession: { findMany: vi.fn() },
	order: { findMany: vi.fn(), aggregate: vi.fn() },
	refund: { findMany: vi.fn(), aggregate: vi.fn() },
	user: { findMany: vi.fn(), count: vi.fn() },
	aIEvaluation: { count: vi.fn() },
};

vi.mock("../src/lib/prisma.js", () => ({ prisma: mockPrisma }));

const { AnalyticsService } = await import(
	"../src/modules/analytics/analytics.service.js"
);

describe("Phase 8 AnalyticsService contracts", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("returns exact student analytics contract and sorts weak topics ascending", async () => {
		mockPrisma.enrollment.findMany.mockResolvedValue([
			{
				courseId: "c1",
				status: "ACTIVE",
				course: {
					id: "c1",
					title: "TypeScript Foundations",
					slug: "typescript-foundations",
					modules: [{ lessons: [{ id: "l1" }, { id: "l2" }] }],
				},
			},
			{
				courseId: "c2",
				status: "COMPLETED",
				course: {
					id: "c2",
					title: "Node Basics",
					slug: "node-basics",
					modules: [{ lessons: [] }],
				},
			},
		]);
		mockPrisma.lessonProgress.findMany.mockResolvedValue([{ lessonId: "l1" }]);
		mockPrisma.quizAttempt.findMany.mockResolvedValue([
			{
				id: "a2",
				startedAt: new Date("2026-12-12T10:00:00Z"),
				submittedAt: new Date("2026-12-12T10:15:00Z"),
				quiz: { title: "Quiz B", totalMarks: 20 },
				grades: [{ marksObtained: 18, updatedAt: new Date("2026-12-12T11:00:00Z") }],
			},
			{
				id: "a1",
				startedAt: new Date("2026-12-10T10:00:00Z"),
				submittedAt: new Date("2026-12-10T10:15:00Z"),
				quiz: { title: "Quiz A", totalMarks: 20 },
				grades: [{ marksObtained: 10, updatedAt: new Date("2026-12-10T11:00:00Z") }],
			},
		]);
		mockPrisma.learningGap.findMany.mockResolvedValue([
			{
				id: "g2",
				courseId: "c1",
				lessonId: "l2",
				topic: "Infer",
				masteryScore: 65,
				detectedAt: new Date("2026-12-18T12:00:00Z"),
				course: { title: "TypeScript Foundations" },
				lesson: { title: "Conditional Types" },
			},
			{
				id: "g1",
				courseId: "c1",
				lessonId: "l1",
				topic: null,
				masteryScore: 40,
				detectedAt: new Date("2026-12-17T12:00:00Z"),
				course: { title: "TypeScript Foundations" },
				lesson: { title: "Generics" },
			},
		]);
		mockPrisma.assignment.findMany.mockResolvedValue([
			{
				id: "as1",
				title: "Build Client",
				deadline: new Date("2026-12-30T23:59:59Z"),
				totalMarks: 50,
				lesson: {
					id: "l2",
					module: { course: { id: "c1", title: "TypeScript Foundations" } },
				},
				submissions: [{ id: "sub1" }],
			},
		]);

		const data = await AnalyticsService.getStudentAnalytics("stu-1");

		expect(data.enrolledCoursesCount).toBe(2);
		expect(data.completedCoursesCount).toBe(1);
		expect(data.avgCompletionPercentage).toBe(75);
		expect(data.avgQuizScore).toBe(70);
		expect(data.courseProgress[0]).toEqual({
			courseId: "c1",
			title: "TypeScript Foundations",
			slug: "typescript-foundations",
			completedLessons: 1,
			totalLessons: 2,
			progressPercentage: 50,
			status: "ACTIVE",
		});
		expect(data.quizScoreTrend.map((q) => [q.label, q.quizTitle, q.scorePercentage])).toEqual([
			["Quiz 1", "Quiz A", 50],
			["Quiz 2", "Quiz B", 90],
		]);
		expect(data.weakTopics.map((t) => [t.topic, t.masteryScore])).toEqual([
			["Generics", 40],
			["Infer", 65],
		]);
		expect(data.weakTopics[0].detectedAt).toBe("2026-12-17T12:00:00.000Z");
		expect(data.upcomingDeadlines[0]).toMatchObject({
			assignmentId: "as1",
			courseId: "c1",
			courseTitle: "TypeScript Foundations",
			lessonId: "l2",
			totalMarks: 50,
			isSubmitted: true,
		});
	});

	it("returns exact instructor analytics contract with zeroed attendance when empty", async () => {
		mockPrisma.course.findMany.mockResolvedValue([{ id: "c1", title: "TS" }]);
		mockPrisma.orderItem.findMany.mockResolvedValue([
			{
				price: 1500,
				order: {
					createdAt: new Date("2026-11-05T00:00:00Z"),
					payments: [{ paidAt: new Date("2026-11-06T00:00:00Z"), createdAt: new Date("2026-11-05T00:00:00Z") }],
				},
			},
		]);
		mockPrisma.enrollment.findMany.mockResolvedValue([
			{ status: "ACTIVE", enrolledAt: new Date("2026-11-06T00:00:00Z") },
			{ status: "COMPLETED", enrolledAt: new Date("2026-12-01T00:00:00Z") },
		]);
		mockPrisma.assignmentSubmission.count.mockResolvedValue(4);
		mockPrisma.quizAttempt.count.mockResolvedValue(2);
		mockPrisma.attendanceSession.findMany.mockResolvedValue([]);

		const data = await AnalyticsService.getInstructorAnalytics("inst-1", {});

		expect(data.totalRevenue).toBe(1500);
		expect(data.activeStudents).toBe(1);
		expect(data.pendingSubmissionsCount).toBe(4);
		expect(data.pendingQuizAttemptsCount).toBe(2);
		expect(data.pendingGradingCount).toBe(6);
		expect(data.avgAttendanceRate).toBe(0);
		expect(data.revenueTrend.length).toBeGreaterThan(0);
		expect(data.enrollmentTrend.length).toBeGreaterThan(0);
		expect(data.courseAttendance).toEqual([
			{
				courseId: "c1",
				courseTitle: "TS",
				sessionsCount: 0,
				attendanceRate: 0,
				presentCount: 0,
				lateCount: 0,
				absentCount: 0,
			},
		]);
	});

	it("returns 404 when instructor filters by an unowned courseId", async () => {
		mockPrisma.course.findMany.mockResolvedValue([]);
		await expect(
			AnalyticsService.getInstructorAnalytics("inst-1", { courseId: "bad" }),
		).rejects.toThrow("Course not found or not owned by you");
	});

	it("returns exact admin analytics contract with lowercase totalGmv and trends", async () => {
		mockPrisma.order.findMany
			.mockResolvedValueOnce([
				{ totalAmount: 10000, createdAt: new Date("2026-12-05T00:00:00Z") },
			])
			.mockResolvedValueOnce([
				{
					id: "o1",
					totalAmount: 10000,
					createdAt: new Date("2026-12-05T00:00:00Z"),
					student: { name: "Alice" },
				},
			]);
		mockPrisma.refund.findMany
			.mockResolvedValueOnce([
				{ amount: 1000, refundedAt: new Date("2026-12-10T00:00:00Z") },
			])
			.mockResolvedValueOnce([
				{
					id: "r1",
					amount: 1000,
					status: "SUCCESS",
					refundedAt: new Date("2026-12-10T00:00:00Z"),
				},
			]);
		mockPrisma.refund.aggregate
			.mockResolvedValueOnce({ _count: { id: 2 }, _sum: { amount: 2500 } })
			.mockResolvedValueOnce({ _sum: { amount: 500 } })
			.mockResolvedValueOnce({ _sum: { amount: 1000 } });
		mockPrisma.order.aggregate
			.mockResolvedValueOnce({ _sum: { totalAmount: 5000 } })
			.mockResolvedValueOnce({ _sum: { totalAmount: 10000 } });
		mockPrisma.user.findMany
			.mockResolvedValueOnce([
				{ isActive: true, createdAt: new Date("2026-11-15T00:00:00Z") },
				{ isActive: true, createdAt: new Date("2026-12-02T00:00:00Z") },
			])
			.mockResolvedValueOnce([
				{
					id: "u1",
					name: "Bob",
					role: "STUDENT",
					createdAt: new Date("2026-12-02T00:00:00Z"),
				},
			]);
		mockPrisma.user.count.mockResolvedValue(1);
		mockPrisma.course.groupBy.mockResolvedValue([
			{ status: "PUBLISHED", _count: { id: 3 } },
			{ status: "DRAFT", _count: { id: 1 } },
			{ status: "ARCHIVED", _count: { id: 1 } },
		]);
		mockPrisma.aIEvaluation.count.mockResolvedValue(7);
		mockPrisma.course.findMany.mockResolvedValue([
			{ id: "c1", title: "TS", updatedAt: new Date("2026-12-12T00:00:00Z") },
		]);

		const data = await AnalyticsService.getAdminAnalytics({});

		expect(data.totalGmv).toBe(10000);
		expect(data.totalRefunds).toBe(1000);
		expect(data.netRevenue).toBe(9000);
		expect(data.pendingRefundsCount).toBe(2);
		expect(data.pendingRefundsAmount).toBe(2500);
		expect(data.refundRate).toBe(10);
		expect(data.gmvChangePercent).toBe(100);
		expect(data.netRevenueChangePercent).toBe(100);
		expect(data.activeUsers).toBe(2);
		expect(data.newUsersThisMonth).toBe(1);
		expect(data.publishedCourses).toBe(3);
		expect(data.draftCourses).toBe(1);
		expect(data.archivedCourses).toBe(1);
		expect(data.totalCourses).toBe(5);
		expect(data.pendingAiEvaluations).toBe(7);
		expect(data.monthlyTrend).toEqual([
			{ month: "Dec", netRevenue: 9000, refunds: 1000, gmv: 10000 },
		]);
		expect(data.userGrowthTrend).toEqual([
			{ month: "Nov", activeUsers: 1, newUsers: 1 },
			{ month: "Dec", activeUsers: 2, newUsers: 1 },
		]);
		expect(data.recentActivity.length).toBe(4);
	});

	it("returns avgQuizScore: null when student has no graded quiz attempts", async () => {
		mockPrisma.enrollment.findMany.mockResolvedValue([]);
		mockPrisma.quizAttempt.findMany.mockResolvedValue([]);
		mockPrisma.learningGap.findMany.mockResolvedValue([]);

		const data = await AnalyticsService.getStudentAnalytics("stu-empty");
		expect(data.avgQuizScore).toBeNull();
		expect(data.enrolledCoursesCount).toBe(0);
		expect(data.completedCoursesCount).toBe(0);
		expect(data.avgCompletionPercentage).toBe(0);
		expect(data.upcomingDeadlines).toEqual([]);
	});
});
