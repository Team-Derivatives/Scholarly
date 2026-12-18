import type { UserRole } from "@/types/auth.types";

export const AUTH_ROUTES = [
  "/login",
  "/register",
  "/account-verify",
  "/forgot-password",
  "/reset-password",
] as const;

export const ROLE_DASHBOARD_PATHS: Record<UserRole, string> = {
  ADMIN: "/admin",
  INSTRUCTOR: "/instructor",
  STUDENT: "/student",
};

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: "Administrator",
  INSTRUCTOR: "Instructor",
  STUDENT: "Student",
};
