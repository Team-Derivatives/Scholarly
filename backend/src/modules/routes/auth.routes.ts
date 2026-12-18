
import { Router } from "express";
import { forgotPasswordController, loginController, logoutController, refreshTokenController, registerController, resendOTPController, resetPasswordController, verifyOTPController } from "../auth/auth.controller.js";
import { authenticate } from "../auth/auth.middleware.js";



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

export default router;
