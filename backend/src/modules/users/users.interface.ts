import type { UserRole } from "../auth/auth.middleware.js";

export interface UpdateMyProfileInput {
  name?: string;
  image?: string | null;
  headline?: string | null;
  bio?: string | null;
}

export interface UserQuery {
  page?: string;
  limit?: string;
  search?: string;
  role?: UserRole;
  isActive?: string;
  sortBy?: "createdAt" | "name" | "email";
  sortOrder?: "asc" | "desc";
}

export interface UpdateUserRoleInput {
  role: UserRole;
}

export interface UpdateUserStatusInput {
  isActive: boolean;
}