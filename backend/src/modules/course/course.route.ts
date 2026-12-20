import { Router } from "express";
import { checkAuth } from "../../app/middlewares/checkAuth.js";
import { validateRequest } from "../../app/middlewares/validateRequest.js";
import { authorize } from "../../middlewares/role.middleware.js";
import { optionalAuth } from "../curriculum/curriculum.middleware.js";
import { CourseController } from "./course.controller.js";
import {
	createCourseSchema,
	updateCourseSchema,
	updateCourseStatusSchema,
} from "./course.validation.js";

const router = Router();

// Public list
router.get("/", CourseController.listPublicCoursesController);

// Instructor's own courses (registered before /:slugOrId so it is not captured)
router.get(
	"/instructor/my",
	checkAuth(),
	authorize("INSTRUCTOR"),
	CourseController.listInstructorCoursesController,
);

// Public detail by UUID or slug (owner/ADMIN can also view non-PUBLISHED)
router.get(
	"/:slugOrId",
	optionalAuth,
	CourseController.getCourseBySlugOrIdController,
);

// Write endpoints (INSTRUCTOR / ADMIN)
router.post(
	"/",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	validateRequest(createCourseSchema),
	CourseController.createCourseController,
);

router.patch(
	"/:courseId",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	validateRequest(updateCourseSchema),
	CourseController.updateCourseController,
);

router.patch(
	"/:courseId/status",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	validateRequest(updateCourseStatusSchema),
	CourseController.updateCourseStatusController,
);

router.delete(
	"/:courseId",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	CourseController.deleteCourseController,
);

export const CourseRoutes = router;
export default router;
