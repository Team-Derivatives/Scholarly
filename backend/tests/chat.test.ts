import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import app from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";

describe("AI Chat API", () => {
  let accessToken: string;
  let sessionId: string;

  // 1. Login using seeded STUDENT account from .env
  beforeAll(async () => {
    const res = await request(app)
      .post("/api/v1/auth/sign-in/email")
      .send({
        email: process.env.SEED_STUDENT_EMAIL || "student@scholarly.dev",
        password: process.env.SEED_STUDENT_PASSWORD || "Student@12345",
      });

    expect(res.status).toBe(200);
    accessToken = res.body.data.accessToken;
    expect(accessToken).toBeTruthy();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  // 2. Create chat session
  it("should create a new chat session", async () => {
    const res = await request(app)
      .post("/api/v1/ai/chat/sessions")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ title: "Vitest AI chat" });

    expect(res.status).toBe(201);
    expect(res.body.data.id).toBeTruthy();
    sessionId = res.body.data.id;
  });

  // 3. Get all sessions
  it("should retrieve chat sessions", async () => {
    const res = await request(app)
      .get("/api/v1/ai/chat/sessions?page=1&limit=12")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  // 4. Send message (standard JSON)
  it("should send a message and receive an AI reply", async () => {
    const res = await request(app)
      .post(`/api/v1/ai/chat/sessions/${sessionId}/messages`)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ message: "What is covered in the first lesson?" });

    expect(res.status).toBe(201);
    expect(res.body.data.aiMessage).toBeDefined();
  });

  // 5. Get messages history
  it("should retrieve chat messages", async () => {
    const res = await request(app)
      .get(`/api/v1/ai/chat/sessions/${sessionId}/messages?page=1&limit=20`)
      .set("Authorization", `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  // 6. Delete session (cleanup)
  it("should delete the chat session", async () => {
    const res = await request(app)
      .delete(`/api/v1/ai/chat/sessions/${sessionId}`)
      .set("Authorization", `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
  });
});