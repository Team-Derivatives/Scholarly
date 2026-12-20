import { Router } from "express";
import { checkAuth } from "../../app/middlewares/checkAuth.js";
import { validateRequest } from "../../app/middlewares/validateRequest.js";
import { authorize } from "../../middlewares/role.middleware.js";
import { CurriculumController } from "./curriculum.controller.js";
import { optionalAuth } from "./curriculum.middleware.js";
import {
	createLessonSchema,
	createModuleSchema,
	reorderLessonsSchema,
	reorderModulesSchema,
	updateLessonSchema,
	updateModuleSchema,
} from "./curriculum.validation.js";

const router = Router();

// Module endpoints
router.post(
	"/courses/:courseId/modules",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	validateRequest(createModuleSchema),
	CurriculumController.createModuleController,
);

router.get(
	"/courses/:courseId/modules",
	optionalAuth,
	CurriculumController.listCourseModulesController,
);

router.patch(
	"/courses/:courseId/modules/reorder",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	validateRequest(reorderModulesSchema),
	CurriculumController.reorderModulesController,
);

router.patch(
	"/modules/:moduleId",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	validateRequest(updateModuleSchema),
	CurriculumController.updateModuleController,
);

router.delete(
	"/modules/:moduleId",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	CurriculumController.deleteModuleController,
);

// Lesson & Summary endpoints
router.post(
	"/modules/:moduleId/lessons",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	validateRequest(createLessonSchema),
	CurriculumController.createLessonController,
);

router.patch(
	"/modules/:moduleId/lessons/reorder",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	validateRequest(reorderLessonsSchema),
	CurriculumController.reorderLessonsController,
);

router.get(
	"/lessons/:lessonId",
	checkAuth(),
	CurriculumController.getLessonByIdController,
);

router.patch(
	"/lessons/:lessonId",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	validateRequest(updateLessonSchema),
	CurriculumController.updateLessonController,
);

router.delete(
	"/lessons/:lessonId",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	CurriculumController.deleteLessonController,
);

router.get(
	"/lessons/:lessonId/summary",
	checkAuth(),
	CurriculumController.getLessonSummaryController,
);

export const CurriculumRoutes = router;
export default router;
