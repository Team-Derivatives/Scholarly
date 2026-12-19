import { Router } from "express";
import { checkAuth } from "../../app/middlewares/checkAuth.js";
import { authorize } from "../../middlewares/role.middleware.js";
import { CourseController } from "./course.controller.js";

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

// Public detail by UUID or slug
router.get("/:slugOrId", CourseController.getCourseBySlugOrIdController);

export const CourseRoutes = router;
export default router;
