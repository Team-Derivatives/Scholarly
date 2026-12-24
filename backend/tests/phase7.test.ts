import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  prismaMock,
  redisMock,
  invokeChatWithMetaMock,
  streamChatWithFallbackMock,
  emitToUserMock,
} = vi.hoisted(() => {
  const store = new Map<string, string>();
  const prismaMock = {
    lesson: { findUnique: vi.fn(), findMany: vi.fn() },
    lessonSummary: { create: vi.fn() },
    aIGeneration: { create: vi.fn() },
    aIEvaluation: { findUnique: vi.fn(), update: vi.fn() },
    grade: { findFirst: vi.fn(), create: vi.fn(), update: vi.fn() },
    assignmentSubmission: { update: vi.fn(), findMany: vi.fn() },
    quizAttempt: { update: vi.fn(), findMany: vi.fn() },
    learningGap: { findFirst: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn() },
    recommendation: { findUnique: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), create: vi.fn(), delete: vi.fn() },
    notification: { create: vi.fn() },
    course: { findUnique: vi.fn() },
    enrollment: { findFirst: vi.fn(), findMany: vi.fn() },
    chatSession: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
    chatMessage: { create: vi.fn(), findMany: vi.fn() },
    lessonEmbedding: { findFirst: vi.fn() },
    $transaction: vi.fn(async (cb: (tx: unknown) => unknown) => cb(prismaMock)),
  };

  const redisMock = {
    __store: store,
    get: vi.fn(async (k: string) => store.get(k) ?? null),
    set: vi.fn(async (k: string, v: string) => {
      store.set(k, v);
      return "OK";
    }),
    del: vi.fn(async (k: string) => (store.delete(k) ? 1 : 0)),
    incr: vi.fn(async () => 1),
  };

  return {
    prismaMock,
    redisMock,
    invokeChatWithMetaMock: vi.fn(),
    streamChatWithFallbackMock: vi.fn(),
    emitToUserMock: vi.fn(),
  };
});

vi.mock("../src/lib/prisma.js", () => ({ prisma: prismaMock }));
vi.mock("../src/lib/redis.js", () => ({ redis: redisMock }));
vi.mock("../src/lib/socket.js", () => ({ emitToUser: emitToUserMock }));
vi.mock("../src/lib/vectorStore.js", () => ({
  vectorStore: { similaritySearchWithScore: vi.fn(async () => []) },
}));
vi.mock("../src/lib/llm.js", async () => {
  const { RunnableLambda } = await import("@langchain/core/runnables");
  return {
    chatModelName: "primary/model",
    openRouterChatModel: RunnableLambda.from(async () => ({ content: "unused" })),
    chatModel: RunnableLambda.from(async (input: unknown) => {
      const res = await invokeChatWithMetaMock(input);
      return res.message;
    }),
    invokeChatWithMeta: invokeChatWithMetaMock,
    streamChatWithFallback: streamChatWithFallbackMock,
  };
});

import { ai_evaluation_status, ai_generation_type, user_role } from "../generated/prisma/enums.js";
import { AIEvaluationServices } from "../src/modules/ai/aiEvaluation.service.js";
import { AIGenerationServices } from "../src/modules/ai/aiGeneration.service.js";
import { LearningGapServices } from "../src/modules/ai/learningGap.service.js";
import { RecommendationServices } from "../src/modules/ai/recommendation.service.js";
import { ChatServices } from "../src/modules/chat/chat.service.js";
import { NotificationService } from "../src/modules/notification/notification.service.js";

const instructor = { id: "inst-1", role: user_role.INSTRUCTOR };
const otherInstructor = { id: "inst-2", role: user_role.INSTRUCTOR };

describe("Phase 7 fixes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    redisMock.__store.clear();
    prismaMock.notification.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      id: "notif-1",
      ...data,
    }));
    prismaMock.quizAttempt.findMany.mockResolvedValue([]);
    prismaMock.assignmentSubmission.findMany.mockResolvedValue([]);
  });

  it("AIGeneration: auto-saves lesson summary on SUMMARY and caches repeated calls", async () => {
    prismaMock.lesson.findUnique.mockResolvedValue({
      id: "lesson-1",
      title: "Intro",
      content: "Hello world",
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      module: { title: "M1", course: { instructorId: instructor.id } },
    });
    invokeChatWithMetaMock.mockResolvedValue({
      message: { content: "Lesson summary text" },
      modelName: "fallback/model",
    });
    prismaMock.aIGeneration.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      id: "gen-1",
      ...data,
    }));
    prismaMock.lessonSummary.create.mockResolvedValue({ id: "sum-1" });

    const first = await AIGenerationServices.createGeneration(instructor, {
      lessonId: "lesson-1",
      type: ai_generation_type.SUMMARY,
    });
    const second = await AIGenerationServices.createGeneration(instructor, {
      lessonId: "lesson-1",
      type: ai_generation_type.SUMMARY,
    });

    expect(first.modelName).toBe("fallback/model");
    expect(second.parsedContent).toBe("Lesson summary text");
    expect(invokeChatWithMetaMock).toHaveBeenCalledTimes(1);
    expect(prismaMock.lessonSummary.create).toHaveBeenCalledTimes(2);
  });

  it("AIGeneration: validates structured QUIZ output with Zod", async () => {
    prismaMock.lesson.findUnique.mockResolvedValue({
      id: "lesson-2",
      title: "Loops",
      content: "For and while loops",
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      module: { title: "M1", course: { instructorId: instructor.id } },
    });
    invokeChatWithMetaMock.mockResolvedValue({
      message: {
        content: JSON.stringify({
          questions: [
            {
              questionText: "Which loop checks before running?",
              questionType: "MCQ",
              marks: 2,
              options: [
                { optionText: "while", isCorrect: true },
                { optionText: "do-while", isCorrect: false },
              ],
            },
          ],
        }),
      },
      modelName: "primary/model",
    });
    prismaMock.aIGeneration.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      id: "gen-2",
      ...data,
    }));

    const result = await AIGenerationServices.createGeneration(instructor, {
      lessonId: "lesson-2",
      type: ai_generation_type.QUIZ,
    });

    expect(result.parsedContent).toMatchObject({
      questions: [{ questionText: "Which loop checks before running?", marks: 2 }],
    });
  });

  it("AIEvaluation: blocks other instructor, applies finalScore, syncs Grade, and emits grade:published", async () => {
    const evalRow = {
      id: "eval-1",
      studentId: "stu-1",
      submissionId: "sub-1",
      attemptId: null,
      suggestedScore: 6,
      feedback: "Good",
      submission: {
        id: "sub-1",
        assignment: {
          title: "HW1",
          totalMarks: 10,
          lesson: {
            module: { course: { id: "course-1", title: "C1", instructorId: instructor.id } },
          },
        },
      },
      attempt: null,
    };
    prismaMock.aIEvaluation.findUnique.mockResolvedValue(evalRow);
    prismaMock.aIEvaluation.update.mockResolvedValue({ ...evalRow, suggestedScore: 9, status: ai_evaluation_status.OVERRIDDEN });
    prismaMock.grade.findFirst.mockResolvedValue(null);
    prismaMock.grade.create.mockResolvedValue({ id: "grade-1" });
    prismaMock.assignmentSubmission.update.mockResolvedValue({ id: "sub-1", status: "GRADED" });

    await expect(
      AIEvaluationServices.reviewEvaluation(otherInstructor, "eval-1", {
        status: ai_evaluation_status.OVERRIDDEN,
        finalScore: 9,
      }),
    ).rejects.toMatchObject({ statusCode: 403 });

    const reviewed = await AIEvaluationServices.reviewEvaluation(instructor, "eval-1", {
      status: ai_evaluation_status.OVERRIDDEN,
      finalScore: 9,
    });
    await new Promise((r) => setImmediate(r));

    expect(reviewed.finalScore).toBe(9);
    expect(prismaMock.grade.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          studentId: "stu-1",
          submissionId: "sub-1",
          marksObtained: 9,
          isPublished: true,
        }),
      }),
    );
    expect(prismaMock.assignmentSubmission.update).toHaveBeenCalledWith({
      where: { id: "sub-1" },
      data: { status: "GRADED" },
    });
    expect(emitToUserMock).toHaveBeenCalledWith(
      "stu-1",
      "grade:published",
      expect.objectContaining({ marksObtained: 9 }),
    );
  });

  it("Recommendation: blocks cross-instructor deletion", async () => {
    prismaMock.recommendation.findUnique.mockResolvedValue({
      id: "rec-1",
      studentId: "stu-1",
      course: { id: "course-1", title: "C1", slug: "c1", instructorId: instructor.id },
      lesson: null,
    });

    await expect(
      RecommendationServices.deleteRecommendation(otherInstructor, "rec-1"),
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it("LearningGap: detects <70% mastery and creates gap + recommendation", async () => {
    prismaMock.quizAttempt.findMany.mockResolvedValue([
      {
        score: 4,
        quiz: {
          totalMarks: 10,
          lesson: { id: "lesson-1", title: "Recursion", module: { courseId: "course-1" } },
        },
      },
    ]);
    prismaMock.learningGap.findFirst.mockResolvedValue(null);
    prismaMock.learningGap.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      id: "gap-1",
      ...data,
    }));
    prismaMock.recommendation.findFirst.mockResolvedValue(null);
    prismaMock.recommendation.create.mockResolvedValue({ id: "rec-new" });

    const gaps = await LearningGapServices.detectLearningGapsForStudent("stu-1");
    expect(gaps).toHaveLength(1);
    expect(prismaMock.learningGap.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ topic: "Recursion", masteryScore: 40 }),
      }),
    );
    expect(prismaMock.recommendation.create).toHaveBeenCalled();
  });

  it("Chat: blocks unenrolled student from creating course session and streams ai:chat:chunk", async () => {
    prismaMock.course.findUnique.mockResolvedValue({ id: "course-paid" });
    prismaMock.enrollment.findFirst.mockResolvedValue(null);

    await expect(
      ChatServices.createSession("stu-1", { courseId: "course-paid" }),
    ).rejects.toMatchObject({ statusCode: 403 });

    prismaMock.chatSession.findUnique.mockResolvedValue({
      id: "sess-1",
      studentId: "stu-1",
      courseId: "course-paid",
      title: "New Chat",
    });
    prismaMock.enrollment.findFirst.mockResolvedValue({ id: "enr-1" });
    prismaMock.lessonEmbedding.findFirst.mockResolvedValue(null);
    prismaMock.lesson.findMany.mockResolvedValue([]);
    prismaMock.learningGap.findMany.mockResolvedValue([]);
    prismaMock.recommendation.findMany.mockResolvedValue([]);
    prismaMock.chatMessage.findMany.mockResolvedValue([]);
    prismaMock.chatMessage.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      id: "msg",
      ...data,
    }));
    prismaMock.chatSession.update.mockResolvedValue({});
    streamChatWithFallbackMock.mockImplementation(async function* () {
      yield "Hello ";
      yield "world";
    });

    const tokens: string[] = [];
    const reply = await ChatServices.sendMessageStream(
      "stu-1",
      "sess-1",
      { message: "Explain this" },
      (t) => tokens.push(t),
    );

    expect(tokens.join("")).toBe("Hello world");
    expect(reply.aiMessage.message).toBe("Hello world");
    expect(emitToUserMock).toHaveBeenCalledWith("stu-1", "ai:chat:chunk", {
      sessionId: "sess-1",
      token: "Hello ",
    });
  });

  it("NotificationService: emits notification:new and custom socketEvent", async () => {
    await NotificationService.createNotification({
      userId: "user-1",
      title: "New Submission",
      socketEvent: "submission:new",
      socketData: { submissionId: "sub-9" },
    });

    expect(emitToUserMock).toHaveBeenCalledWith(
      "user-1",
      "notification:new",
      expect.objectContaining({ id: "notif-1" }),
    );
    expect(emitToUserMock).toHaveBeenCalledWith(
      "user-1",
      "submission:new",
      expect.objectContaining({ submissionId: "sub-9" }),
    );
  });
});
