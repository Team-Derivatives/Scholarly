import { prisma } from "../../lib/prisma.js";
import type {
  UpdateMyProfileInput,
  UserQuery,
  UpdateUserRoleInput,
  UpdateUserStatusInput,
} from "./users.interface.js";

import type { Prisma } from "../../../generated/prisma/client.js";

// 1. Get My Profile
export const getMyProfile = async (userId: string) => {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      headline: true,
      bio: true,
      role: true,
      isActive: true,
      emailVerified: true,
      createdAt: true,
      updatedAt: true,
    },
  });
};

// 2. Update My Profile
export const updateMyProfile = async (
  userId: string,
  data: UpdateMyProfileInput,
) => {
  return prisma.user.update({
    where: { id: userId },
    data,
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      headline: true,
      bio: true,
      role: true,
      isActive: true,
      updatedAt: true,
    },
  });
};

// 3. Get All Users (Pagination + Filtering)
export const getAllUsers = async (query: UserQuery) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;

  const where: Prisma.UserWhereInput = {
    ...(query.role && { role: query.role }),
    ...(query.isActive !== undefined && {
      isActive: query.isActive === "true",
    }),
    ...(query.search && {
      OR: [
        { name: { contains: query.search, mode: "insensitive" } },
        { email: { contains: query.search, mode: "insensitive" } },
      ],
    }),
  };

  const sortBy = query.sortBy ?? "createdAt";
  const sortOrder = query.sortOrder ?? "desc";

  const [users, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        headline: true,
        role: true,
        isActive: true,
        emailVerified: true,
        createdAt: true,
      },
    }),
    prisma.user.count({ where }),
  ]);

  return {
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
    data: users,
  };
};

// 4. Get User By ID
export const getUserById = async (userId: string) => {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      headline: true,
      bio: true,
      role: true,
      isActive: true,
      emailVerified: true,
      createdAt: true,
      updatedAt: true,
    },
  });
};

// 5. Update User Role
export const updateUserRole = async (
  userId: string,
  data: UpdateUserRoleInput,
) => {
  return prisma.user.update({
    where: { id: userId },
    data: { role: data.role },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      updatedAt: true,
    },
  });
};

// 6. Update User Status
export const updateUserStatus = async (
  userId: string,
  data: UpdateUserStatusInput,
) => {
  return prisma.user.update({
    where: { id: userId },
    data: { isActive: data.isActive },
    select: {
      id: true,
      name: true,
      email: true,
      isActive: true,
      updatedAt: true,
    },
  });
};

// 7. Delete User (soft-deactivate + revoke all sessions & refresh tokens)
export const deleteUser = async (userId: string) => {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: userId },
      data: { isActive: false },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
      },
    });
    await tx.session.deleteMany({ where: { userId } });
    await tx.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return user;
  });
};