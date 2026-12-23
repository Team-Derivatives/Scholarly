import { Router } from "express";
import { checkAuth } from "../../middlewares/checkAuth.js";
import { validateRequest } from "../../middlewares/validateRequest.js";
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
