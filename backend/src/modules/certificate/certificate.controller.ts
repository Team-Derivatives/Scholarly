
import type { Request, Response } from "express";
import httpStatus from "http-status";
import { AppError } from "../../utils/AppError.js";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { CertificateService } from "./certificate.service.js";

const getStudentId = (req: Request) => {
	const user = (req as AuthenticatedRequest).user;

	if (!user?.id || !user?.role) {
		throw new AppError(httpStatus.UNAUTHORIZED, "Unauthorized");
	}

	return user.id;
};

const generateCertificateController = catchAsync(
	async (req: Request, res: Response) => {
		const studentId = getStudentId(req);
		const courseId = String(req.params.courseId);

		const result = await CertificateService.generateCertificate(
			studentId,
			courseId,
		);

		sendResponse(res, {
			statusCode: httpStatus.CREATED,
			message: "Certificate generated successfully",
			data: result,
		});
	},
);

const getMyCertificatesController = catchAsync(
	async (req: Request, res: Response) => {
		const studentId = getStudentId(req);

		const result =
			await CertificateService.getMyCertificates(studentId);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Your certificates retrieved successfully",
			data: result,
		});
	},
);

const verifyCertificateController = catchAsync(
	async (req: Request, res: Response) => {
		const verificationCode = String(req.params.verificationCode);

		const result =
			await CertificateService.verifyCertificate(verificationCode);

		sendResponse(res, {
			statusCode: httpStatus.OK,
			message: "Certificate verified successfully",
			data: result,
		});
	},
);

export const CertificateController = {
	generateCertificateController,
	getMyCertificatesController,
	verifyCertificateController,
};
