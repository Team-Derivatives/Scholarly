import { Router } from "express";
import { checkAuth } from "../../app/middlewares/checkAuth.js";
import { validateRequest } from "../../app/middlewares/validateRequest.js";
import { authorize } from "../../middlewares/role.middleware.js";
import { ProgressController } from "./progress.controller.js";
import { updateLessonProgressSchema } from "./progress.validation.js";

const router = Router();

router.get(
	"/courses/:courseId/learn",
	checkAuth(),
	ProgressController.getCoursePlayerController,
);

router.put(
	"/lessons/:lessonId/progress",
	checkAuth(),
	authorize("STUDENT"),
	validateRequest(updateLessonProgressSchema),
	ProgressController.updateLessonProgressController,
);

export const ProgressRoutes = router;
export default router;
