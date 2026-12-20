import { createHash } from "node:crypto";
import httpStatus from "http-status";
import { AppError } from "../../app/utils/AppError.js";
import type { SignUploadInput } from "./upload.validation.js";

const INSTRUCTOR_ONLY_FOLDERS = new Set([
	"course-thumbnails",
	"lesson-videos",
	"lesson-files",
]);

const signUpload = (userRole: string, payload: SignUploadInput) => {
	if (
		INSTRUCTOR_ONLY_FOLDERS.has(payload.folder) &&
		userRole !== "INSTRUCTOR" &&
		userRole !== "ADMIN"
	) {
		throw new AppError(
			httpStatus.FORBIDDEN,
			"You do not have permission to upload to this folder",
		);
	}

	const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
	const apiKey = process.env.CLOUDINARY_API_KEY;
	const apiSecret = process.env.CLOUDINARY_API_SECRET;

	if (!cloudName || !apiKey || !apiSecret) {
		throw new AppError(
			httpStatus.INTERNAL_SERVER_ERROR,
			"Upload service is not configured",
		);
	}

	const folder = `scholarly/${payload.folder}`;
	const timestamp = Math.floor(Date.now() / 1000);

	// Parameters sorted alphabetically: folder, timestamp
	const paramsToSign = `folder=${folder}&timestamp=${timestamp}`;
	const signature = createHash("sha1")
		.update(`${paramsToSign}${apiSecret}`)
		.digest("hex");

	const uploadUrl = `https://api.cloudinary.com/v1_1/${cloudName}/${payload.resourceType}/upload`;

	return {
		cloudName,
		apiKey,
		timestamp,
		signature,
		folder,
		resourceType: payload.resourceType,
		uploadUrl,
	};
};

export const UploadService = {
	signUpload,
};
