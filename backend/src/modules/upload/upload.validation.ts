import { z } from "zod";

export const ALLOWED_UPLOAD_FOLDERS = [
	"course-thumbnails",
	"lesson-videos",
	"lesson-files",
	"avatars",
	"assignment-submissions",
] as const;

export const ALLOWED_RESOURCE_TYPES = ["image", "video", "raw"] as const;

export const signUploadSchema = z.object({
	folder: z.enum(ALLOWED_UPLOAD_FOLDERS, {
		message:
			"folder must be one of: course-thumbnails, lesson-videos, lesson-files, avatars, assignment-submissions",
	}),
	resourceType: z.enum(ALLOWED_RESOURCE_TYPES, {
		message: "resourceType must be one of: image, video, raw",
	}),
});

export type SignUploadInput = z.infer<typeof signUploadSchema>;
