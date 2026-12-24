import { betterAuth } from "better-auth";
import { emailOTP } from "better-auth/plugins";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { hash, compare } from "bcryptjs";

import { prisma } from "./prisma.js";

import {
  sendOtpEmail,
  sendPasswordResetEmail,
} from "./mailer.js";

const secret = process.env.BETTER_AUTH_SECRET;
const baseURL = process.env.BETTER_AUTH_URL;

if (!secret) {
  throw new Error("BETTER_AUTH_SECRET is missing");
}

if (!baseURL) {
  throw new Error("BETTER_AUTH_URL is missing");
}

export const auth = betterAuth({
  appName: "Scholarly",
  baseURL,
  basePath: "/auth",
  secret,

  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),

  trustedOrigins: [
    process.env.FRONTEND_URL || "http://localhost:5000",
  ],

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    requireEmailVerification: true,

    password: {
      hash: async (password) => hash(password, 12),
      verify: async ({ password, hash: hashedPassword }) =>
        compare(password, hashedPassword),
    },
  },

  // Google OAuth
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    },
  },

  emailVerification: {
    sendOnSignUp: true,
  },

  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: 300,
      sendVerificationOnSignUp: true,

      async sendVerificationOTP({ email, otp, type }) {
        if (type === "forget-password") {
          await sendPasswordResetEmail(email, otp);
          return;
        }

        if (type === "email-verification") {
          await sendOtpEmail(email, otp);
        }
      },
    }),
  ],

  advanced: {
    database: {
      generateId: "uuid",
    },
  },
});
