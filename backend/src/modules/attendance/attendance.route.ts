import { Router } from "express";
import { checkAuth } from "../../app/middlewares/checkAuth.js";
import { validateRequest } from "../../app/middlewares/validateRequest.js";
import { authorize } from "../../middlewares/role.middleware.js";
import { AttendanceController } from "./attendance.controller.js";
import {
	createAttendanceSessionSchema,
	updateAttendanceRecordSchema,
} from "./attendance.validation.js";

const router = Router();

router.post(
	"/courses/:courseId/attendance-sessions",
	checkAuth(),
	authorize("INSTRUCTOR"),
	validateRequest(createAttendanceSessionSchema),
	AttendanceController.createAttendanceSessionController,
);

router.get(
	"/courses/:courseId/attendance-sessions",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	AttendanceController.listCourseAttendanceSessionsController,
);

router.get(
	"/attendance-sessions/:sessionId",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	AttendanceController.getAttendanceSessionByIdController,
);

router.get(
	"/courses/:courseId/attendance/me",
	checkAuth(),
	authorize("STUDENT"),
	AttendanceController.getMyCourseAttendanceController,
);

router.patch(
	"/attendance-records/:recordId",
	checkAuth(),
	authorize("INSTRUCTOR"),
	validateRequest(updateAttendanceRecordSchema),
	AttendanceController.updateAttendanceRecordController,
);

router.delete(
	"/attendance-sessions/:sessionId",
	checkAuth(),
	authorize("INSTRUCTOR"),
	AttendanceController.deleteAttendanceSessionController,
);

export const AttendanceRoutes = router;
export default router;
