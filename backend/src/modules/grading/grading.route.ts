
import { Router } from "express";
import { checkAuth } from "../../app/middlewares/checkAuth.js";
import { validateRequest } from "../../app/middlewares/validateRequest.js";
import { authorize } from "../../middlewares/role.middleware.js";
import { GradingController } from "./grading.controller.js";
import {
	gradingQueueQuerySchema,
	gradeSubmissionSchema,
	gradeQuizAnswerSchema,
	publishGradeSchema,
} from "./grading.validation.js";

const router = Router();

// Pending Assignment Submissions
router.get(
	"/queue/submissions",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	validateRequest(gradingQueueQuerySchema),
	GradingController.getPendingSubmissionsController,
);

// Grade Assignment Submission
router.patch(
	"/submissions/:submissionId",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	validateRequest(gradeSubmissionSchema),
	GradingController.gradeSubmissionController,
);

// Pending Quiz Attempts
router.get(
	"/queue/quiz-attempts",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	validateRequest(gradingQueueQuerySchema),
	GradingController.getPendingQuizAttemptsController,
);

// Grade Written Quiz Answer
router.patch(
	"/quiz-attempts/:attemptId/questions/:questionId",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	validateRequest(gradeQuizAnswerSchema),
	GradingController.gradeQuizAnswerController,
);

// Student Published Grades
router.get(
	"/my-grades",
	checkAuth(),
	authorize("STUDENT"),
	validateRequest(gradingQueueQuerySchema),
	GradingController.getStudentGradesController,
);

// Publish or Unpublish Grade
router.patch(
	"/:gradeId/publish",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	validateRequest(publishGradeSchema),
	GradingController.publishGradeController,
);

export const GradingRoutes = router;
