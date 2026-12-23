import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import app from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";

describe("Auth API", () => {
  const uniqueEmail = `test-${Date.now()}@example.com`;
  const testPassword = "Password123!";
  const testName = "Auth Test User";

  let accessToken = "";
  let refreshToken = "";
  let rotatedRefreshToken = "";

  // Clean up test user after all tests finish
  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: uniqueEmail },
    });
    await prisma.$disconnect();
  });

  // 1. Register (Sign Up)
  it("should register a new user", async () => {
    const res = await request(app)
      .post("/api/v1/auth/sign-up/email")
      .send({
        name: testName,
        email: uniqueEmail,
        password: testPassword,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
  });

  // 2. Login should fail before email verification
  it("should reject login before email is verified", async () => {
    const res = await request(app)
      .post("/api/v1/auth/sign-in/email")
      .send({
        email: uniqueEmail,
        password: testPassword,
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  // 3. Login after verifying email in DB
  it("should login successfully and return token pair", async () => {
    await prisma.user.update({
      where: { email: uniqueEmail },
      data: { emailVerified: true },
    });

    const res = await request(app)
      .post("/api/v1/auth/sign-in/email")
      .send({
        email: uniqueEmail,
        password: testPassword,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.refreshToken).toBeTruthy();
    expect(res.body.data.tokenType).toBe("Bearer");
    expect(res.body.data.expiresIn).toBe(900);
    expect(res.body.data.user.email).toBe(uniqueEmail);

    accessToken = res.body.data.accessToken;
    refreshToken = res.body.data.refreshToken;
  });

  // 4. Wrong password should fail
  it("should reject login with wrong password", async () => {
    const res = await request(app)
      .post("/api/v1/auth/sign-in/email")
      .send({
        email: uniqueEmail,
        password: "WrongPassword!",
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  // 5. Refresh Token Rotation
  it("should refresh tokens and return a new token pair", async () => {
    const res = await request(app)
      .post("/api/v1/auth/refresh-token")
      .send({ refreshToken });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.refreshToken).toBeTruthy();
    expect(res.body.data.refreshToken).not.toBe(refreshToken);

    accessToken = res.body.data.accessToken;
    rotatedRefreshToken = res.body.data.refreshToken;
  });

  // 6. Missing refresh token should return 400
  it("should return 400 when refreshToken is missing", async () => {
    const res = await request(app)
      .post("/api/v1/auth/refresh-token")
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  // 7. Reusing old refresh token should fail (token family revocation)
  it("should reject reused refresh token", async () => {
    const res = await request(app)
      .post("/api/v1/auth/refresh-token")
      .send({ refreshToken });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  // 8. Logout (protected route)
  it("should logout successfully", async () => {
    const res = await request(app)
      .post("/api/v1/auth/sign-out")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ refreshToken: rotatedRefreshToken });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});