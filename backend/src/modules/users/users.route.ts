import { Router } from "express";

import {
  getMyProfileController,
  updateMyProfileController,
  getAllUsersController,
  getUserByIdController,
  updateUserRoleController,
  updateUserStatusController,
  deleteUserController,
} from "./users.controller.js";

import {
  requireAuth,
  requireRole,
} from "../auth/auth.middleware.js";

const router = Router();

// My Profile
router.get("/me", requireAuth, getMyProfileController);
router.patch("/me", requireAuth, updateMyProfileController);

// Admin: User Management
router.get(
  "/",
  requireAuth,
  requireRole("ADMIN"),
  getAllUsersController,
);

router.get(
  "/:userId",
  requireAuth,
  requireRole("ADMIN"),
  getUserByIdController,
);

router.patch(
  "/:userId/role",
  requireAuth,
  requireRole("ADMIN"),
  updateUserRoleController,
);

router.patch(
  "/:userId/status",
  requireAuth,
  requireRole("ADMIN"),
  updateUserStatusController,
);

router.delete(
  "/:userId",
  requireAuth,
  requireRole("ADMIN"),
  deleteUserController,
);

export default router;