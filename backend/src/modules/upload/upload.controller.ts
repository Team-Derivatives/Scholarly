import type { Request, Response } from "express";
import httpStatus from "http-status";
import { AppError } from "../../app/utils/AppError.js";
import { catchAsync } from "../../app/utils/catchAsync.js";
import { sendResponse } from "../../app/utils/sendResponse.js";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { UploadService } from "./upload.service.js";
import type { SignUploadInput } from "./upload.validation.js";

const signUploadController = catchAsync(async (req: Request, res: Response) => {
	const authReq = req as AuthenticatedRequest;
	if (!authReq.user?.id || !authReq.user?.role) {
		throw new AppError(httpStatus.UNAUTHORIZED, "Authentication required");
	}

	const result = UploadService.signUpload(
		authReq.user.role,
		req.body as SignUploadInput,
	);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		message: "Upload signature generated successfully",
		data: result,
	});
});

export const UploadController = {
	signUploadController,
};
