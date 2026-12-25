import { Router } from "express";
import { checkAuth } from "../../middlewares/checkAuth.js";
import { authorize } from "../../middlewares/role.middleware.js";
import { AnalyticsController } from "./analytics.controller.js";

const router = Router();

router.get(
  "/student",
  checkAuth(),
  authorize("STUDENT"),
  AnalyticsController.getStudentAnalytics,
);

router.get(
  "/instructor",
  checkAuth(),
  authorize("INSTRUCTOR"),
  AnalyticsController.getInstructorAnalytics,
);

router.get(
  "/admin",
  checkAuth(),
  authorize("ADMIN"),
  AnalyticsController.getAdminAnalytics,
);

export default router;