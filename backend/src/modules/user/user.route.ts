import { Router } from "express";
import httpStatus from "http-status";
import { prisma } from "../../app/lib/prisma.js";
import { checkAuth } from "../../app/middlewares/checkAuth.js";
import { AppError } from "../../app/utils/AppError.js";
import { catchAsync } from "../../app/utils/catchAsync.js";
import { sendResponse } from "../../app/utils/sendResponse.js";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";

const router = Router();

router.get(
	"/me",
	checkAuth(),
	catchAsync(async (req, res) => {
		const authReq = req as AuthenticatedRequest;
		if (!authReq.user?.id) {
			throw new AppError(httpStatus.UNAUTHORIZED, "Authentication required");
		}

		const user = await prisma.user.findUnique({
			where: { id: authReq.user.id },
			select: {
				id: true,
				name: true,
				email: true,
				role: true,
				image: true,
				headline: true,
				bio: true,
				emailVerified: true,
				isActive: true,
				createdAt: true,
				updatedAt: true,
			},
		});

		if (!user) {
			throw new AppError(httpStatus.NOT_FOUND, "User not found");
		}

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Profile retrieved successfully",
			data: user,
		});
	}),
);

export const UserRoutes = router;
export default router;
