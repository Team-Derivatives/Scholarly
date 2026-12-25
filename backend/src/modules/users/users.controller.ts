import type { Response } from "express";
import httpStatus from "http-status";

import { AppError } from "../../utils/AppError.js";
import { catchAsync } from "../../utils/catchAsync.js";

import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import type { UserQuery } from "./users.interface.js";

import {
  getMyProfile,
  updateMyProfile,
  getAllUsers,
  getUserById,
  updateUserRole,
  updateUserStatus,
  deleteUser,
} from "./users.service.js";

// 1. GET /users/me
export const getMyProfileController = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
      throw new AppError(
        httpStatus.UNAUTHORIZED,
        "Authentication required",
      );
    }

    const user = await getMyProfile(userId);

    if (!user) {
      throw new AppError(httpStatus.NOT_FOUND, "User not found");
    }

    return res.status(httpStatus.OK).json({
      success: true,
      message: "Profile retrieved successfully",
      data: user,
    });
  },
);

// 2. PATCH /users/me
export const updateMyProfileController = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
      throw new AppError(
        httpStatus.UNAUTHORIZED,
        "Authentication required",
      );
    }

    const user = await updateMyProfile(userId, req.body);

    return res.status(httpStatus.OK).json({
      success: true,
      message: "Profile updated successfully",
      data: user,
    });
  },
);

// 3. GET /users
export const getAllUsersController = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await getAllUsers(req.query as UserQuery);

    return res.status(httpStatus.OK).json({
      success: true,
      message: "Users retrieved successfully",
      meta: result.meta,
      data: result.data,
    });
  },
);

// 4. GET /users/:userId
export const getUserByIdController = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = Array.isArray(req.params.userId)
      ? req.params.userId[0]
      : req.params.userId;

    if (!userId) {
      throw new AppError(httpStatus.BAD_REQUEST, "User ID is required");
    }

    const user = await getUserById(userId);

    if (!user) {
      throw new AppError(httpStatus.NOT_FOUND, "User not found");
    }

    return res.status(httpStatus.OK).json({
      success: true,
      message: "User retrieved successfully",
      data: user,
    });
  },
);

// 5. PATCH /users/:userId/role
export const updateUserRoleController = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = Array.isArray(req.params.userId)
      ? req.params.userId[0]
      : req.params.userId;

    if (!userId) {
      throw new AppError(httpStatus.BAD_REQUEST, "User ID is required");
    }

    const user = await updateUserRole(userId, req.body);

    return res.status(httpStatus.OK).json({
      success: true,
      message: "User role updated successfully",
      data: user,
    });
  },
);

// 6. PATCH /users/:userId/status
export const updateUserStatusController = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = Array.isArray(req.params.userId)
      ? req.params.userId[0]
      : req.params.userId;

    if (!userId) {
      throw new AppError(httpStatus.BAD_REQUEST, "User ID is required");
    }

    const user = await updateUserStatus(userId, req.body);

    return res.status(httpStatus.OK).json({
      success: true,
      message: "User status updated successfully",
      data: user,
    });
  },
);

// 7. DELETE /users/:userId
export const deleteUserController = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = Array.isArray(req.params.userId)
      ? req.params.userId[0]
      : req.params.userId;

    if (!userId) {
      throw new AppError(httpStatus.BAD_REQUEST, "User ID is required");
    }

    if (userId === req.user?.id) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "You cannot delete your own account",
      );
    }

    const user = await deleteUser(userId);

    return res.status(httpStatus.OK).json({
      success: true,
      message: "User deactivated and sessions revoked successfully",
      data: user,
    });
  },
);