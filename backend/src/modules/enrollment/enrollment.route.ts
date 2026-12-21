import { Router } from "express";
import { checkAuth } from "../../app/middlewares/checkAuth.js";
import { validateRequest } from "../../app/middlewares/validateRequest.js";
import { authorize } from "../../middlewares/role.middleware.js";
import { EnrollmentController } from "./enrollment.controller.js";
import {
	freeEnrollSchema,
	updateEnrollmentStatusSchema,
} from "./enrollment.validation.js";

const router = Router();

router.post(
	"/enrollments/free",
	checkAuth(),
	authorize("STUDENT"),
	validateRequest(freeEnrollSchema),
	EnrollmentController.enrollFreeController,
);

router.get(
	"/enrollments/my",
	checkAuth(),
	authorize("STUDENT"),
	EnrollmentController.getMyEnrollmentsController,
);

router.get(
	"/courses/:courseId/enrollments",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	EnrollmentController.getCourseEnrollmentsController,
);

router.patch(
	"/enrollments/:enrollmentId/status",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	validateRequest(updateEnrollmentStatusSchema),
	EnrollmentController.updateEnrollmentStatusController,
);

router.delete(
	"/enrollments/:enrollmentId",
	checkAuth(),
	authorize("STUDENT", "ADMIN"),
	EnrollmentController.cancelEnrollmentController,
);

export const EnrollmentRoutes = router;
export default router;
