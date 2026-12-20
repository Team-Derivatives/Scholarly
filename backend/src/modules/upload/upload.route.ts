import { Router } from "express";
import { checkAuth } from "../../app/middlewares/checkAuth.js";
import { validateRequest } from "../../app/middlewares/validateRequest.js";
import { UploadController } from "./upload.controller.js";
import { signUploadSchema } from "./upload.validation.js";

const router = Router();

router.post(
	"/sign",
	checkAuth(),
	validateRequest(signUploadSchema),
	UploadController.signUploadController,
);

export const UploadRoutes = router;
export default router;
