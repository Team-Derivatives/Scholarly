import { Router } from "express";
import { checkAuth } from "../../app/middlewares/checkAuth.js";
import { validateRequest } from "../../app/middlewares/validateRequest.js";
import { authorize } from "../../middlewares/role.middleware.js";
import { CurriculumController } from "./curriculum.controller.js";
import { optionalAuth } from "./curriculum.middleware.js";
import {
	createModuleSchema,
	reorderModulesSchema,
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

export const CurriculumRoutes = router;
export default router;
