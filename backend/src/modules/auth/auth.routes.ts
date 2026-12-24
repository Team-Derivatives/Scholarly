
import { Router } from "express";
import { forgotPasswordController, getUserSessionsController, loginController, logoutController, refreshTokenController, registerController, resendOTPController, resetPasswordController, revokeUserSessionController, verifyOTPController } from "./auth.controller.js";
import { authenticate, requireAuth } from "./auth.middleware.js";



const router = Router();

// Registration
router.post("/sign-up/email", registerController);

// Email verification
router.post("/verify-otp", verifyOTPController);
router.post("/resend-otp", resendOTPController
);

// Login
router.post("/sign-in/email", loginController);

// Token refresh
router.post("/refresh-token", refreshTokenController);

// Password management
router.post("/forgot-password", forgotPasswordController);
router.post("/reset-password", resetPasswordController);

// Logout
router.post("/sign-out", authenticate, logoutController);
router.get("/sessions", requireAuth, getUserSessionsController);

router.delete(
  "/sessions/:sessionId",
  requireAuth,
  revokeUserSessionController,
);

export default router;
