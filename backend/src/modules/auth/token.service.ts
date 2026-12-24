
import { SignJWT } from "jose";
import {
  createHash,
  randomBytes,
  randomUUID,
} from "node:crypto";

import { prisma } from "../../lib/prisma.js";
import { Prisma } from "../../../generated/prisma/client.js";

const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET;

if (!ACCESS_TOKEN_SECRET || ACCESS_TOKEN_SECRET.length < 32) {
  throw new Error(
    "ACCESS_TOKEN_SECRET must be at least 32 characters long",
  );
}

const jwtSecret = new TextEncoder().encode(ACCESS_TOKEN_SECRET);

const ACCESS_TOKEN_EXPIRES_IN = "15m";
const ACCESS_TOKEN_EXPIRES_SECONDS = 900;

const REFRESH_TOKEN_DAYS = 30;
const REFRESH_TOKEN_TTL =
  REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000;

const JWT_ISSUER = "scholarly-api";
const JWT_AUDIENCE = "scholarly-client";

type TokenUser = {
  id: string;
  role: string;
  isActive: boolean;
};

const hashRefreshToken = (token: string): string => {
  return createHash("sha256").update(token).digest("hex");
};

const generateRefreshToken = (): string => {
  return randomBytes(64).toString("base64url");
};

const generateAccessToken = async (user: TokenUser) => {
  return new SignJWT({
    role: user.role,
    tokenType: "access",
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(user.id)
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(ACCESS_TOKEN_EXPIRES_IN)
    .sign(jwtSecret);
};

export const issueTokenPair = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      role: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive) {
    throw new Error("USER_NOT_FOUND_OR_INACTIVE");
  }

  const refreshToken = generateRefreshToken();
  const familyId = randomUUID();

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hashRefreshToken(refreshToken),
      familyId,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL),
    },
  });

  const accessToken = await generateAccessToken(user);

  return {
    accessToken,
    refreshToken,
    tokenType: "Bearer",
    expiresIn: ACCESS_TOKEN_EXPIRES_SECONDS,
  };
};

export const rotateRefreshToken = async (
  oldRefreshToken: string,
) => {
  const oldTokenHash = hashRefreshToken(oldRefreshToken);

const result = await prisma.$transaction(
  async (tx: Prisma.TransactionClient) => {
    const storedToken = await tx.refreshToken.findUnique({
      where: { tokenHash: oldTokenHash },
    });

    if (!storedToken) {
      return { error: "INVALID_REFRESH_TOKEN" as const };
    }

    const now = new Date();

    if (storedToken.revokedAt) {
      await tx.refreshToken.updateMany({
        where: {
          familyId: storedToken.familyId,
          revokedAt: null,
        },
        data: { revokedAt: now },
      });

      return { error: "REFRESH_TOKEN_REUSED" as const };
    }

    if (storedToken.expiresAt <= now) {
      await tx.refreshToken.updateMany({
        where: {
          id: storedToken.id,
          revokedAt: null,
        },
        data: { revokedAt: now },
      });

      return { error: "REFRESH_TOKEN_EXPIRED" as const };
    }

    const revoked = await tx.refreshToken.updateMany({
      where: {
        id: storedToken.id,
        revokedAt: null,
        expiresAt: { gt: now },
      },
      data: { revokedAt: now },
    });

    if (revoked.count !== 1) {
      await tx.refreshToken.updateMany({
        where: {
          familyId: storedToken.familyId,
          revokedAt: null,
        },
        data: { revokedAt: now },
      });

      return { error: "REFRESH_TOKEN_REUSED" as const };
    }

    const user = await tx.user.findUnique({
      where: { id: storedToken.userId },
      select: {
        id: true,
        role: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      await tx.refreshToken.updateMany({
        where: {
          familyId: storedToken.familyId,
          revokedAt: null,
        },
        data: { revokedAt: now },
      });

      return { error: "USER_INACTIVE" as const };
    }

    const newRefreshToken = generateRefreshToken();

    await tx.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashRefreshToken(newRefreshToken),
        familyId: storedToken.familyId,
        expiresAt: new Date(now.getTime() + REFRESH_TOKEN_TTL),
      },
    });

    return {
      user,
      refreshToken: newRefreshToken,
    };
  });

  if ("error" in result) {
    throw new Error(result.error);
  }

  const accessToken = await generateAccessToken(result.user);

  return {
    accessToken,
    refreshToken: result.refreshToken,
    tokenType: "Bearer",
    expiresIn: ACCESS_TOKEN_EXPIRES_SECONDS,
  };
};

export const revokeRefreshToken = async (
  refreshToken: string,
) => {
  const tokenHash = hashRefreshToken(refreshToken);

  const storedToken = await prisma.refreshToken.findUnique({
    where: { tokenHash },
  });

  if (!storedToken) {
    return { success: true };
  }

  await prisma.refreshToken.updateMany({
    where: {
      familyId: storedToken.familyId,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });

  return { success: true };
};
