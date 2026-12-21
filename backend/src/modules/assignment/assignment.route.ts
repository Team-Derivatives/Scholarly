
import { Router } from "express";

import { checkAuth } from "../../app/middlewares/checkAuth.js";
import { validateRequest } from "../../app/middlewares/validateRequest.js";
import { authorize } from "../../middlewares/role.middleware.js";

import {
	createAssignmentSchema,
	updateAssignmentSchema,
	createSubmissionSchema,
	updateSubmissionSchema,
} from "./assignment.validation.js";

import { AssignmentController } from "./assignment.controller.js";

const router = Router();

// Get Assignments by Lesson
router.get(
	"/lesson/:lessonId",
	checkAuth(),
	AssignmentController.getAssignmentsByLessonController,
);

// Get Student's Submissions
router.get(
	"/my-submissions",
	checkAuth(),
	authorize("STUDENT"),
	AssignmentController.getStudentSubmissionsController,
);

// Get Assignment by ID
router.get(
	"/:assignmentId",
	checkAuth(),
	AssignmentController.getAssignmentByIdController,
);

// Create Assignment
router.post(
	"/",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	validateRequest(createAssignmentSchema),
	AssignmentController.createAssignmentController,
);

// Update Assignment
router.patch(
	"/:assignmentId",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	validateRequest(updateAssignmentSchema),
	AssignmentController.updateAssignmentController,
);

// Delete Assignment
router.delete(
	"/:assignmentId",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	AssignmentController.deleteAssignmentController,
);

// Create Assignment Submission
router.post(
	"/:assignmentId/submissions",
	checkAuth(),
	authorize("STUDENT"),
	validateRequest(createSubmissionSchema),
	AssignmentController.createSubmissionController,
);

// Update Assignment Submission
router.patch(
	"/submissions/:submissionId",
	checkAuth(),
	authorize("STUDENT"),
	validateRequest(updateSubmissionSchema),
	AssignmentController.updateSubmissionController,
);

export const AssignmentRoutes = router;
export default router;
