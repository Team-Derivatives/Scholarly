
import { Router } from "express";

import { checkAuth } from "../../app/middlewares/checkAuth.js";
import { validateRequest } from "../../app/middlewares/validateRequest.js";
import { authorize } from "../../middlewares/role.middleware.js";

import {
	createQuestionSchema,
	createQuizSchema,
	updateQuestionSchema,
	updateQuizSchema,
startQuizAttemptSchema,
submitQuizAttemptSchema,
	createQuestionOptionSchema,
	updateQuestionOptionSchema,
} from "./quiz.validation.js";

import { QuizController } from "./quiz.controller.js";

const router = Router();

// Get all quizzes by lesson
router.get(
	"/lesson/:lessonId",
	checkAuth(),
	QuizController.getQuizzesByLessonController,
);

// Get single quiz
router.get(
	"/:quizId",
	checkAuth(),
	QuizController.getQuizByIdController,
);

// Create quiz
router.post(
	"/",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	validateRequest(createQuizSchema),
	QuizController.createQuizController,
);

// Update quiz
router.patch(
	"/:quizId",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	validateRequest(updateQuizSchema),
	QuizController.updateQuizController,
);

// Create Question
router.post(
	"/:quizId/questions",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	validateRequest(createQuestionSchema),
	QuizController.createQuestionController,
);

// Update Question
router.patch(
	"/questions/:questionId",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	validateRequest(updateQuestionSchema),
	QuizController.updateQuestionController,
);

// Delete Question
router.delete(
	"/questions/:questionId",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	QuizController.deleteQuestionController,
);

// Create Question Option
router.post(
	"/questions/:questionId/options",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	validateRequest(createQuestionOptionSchema),
	QuizController.createQuestionOptionController,
);

// Update Question Option
router.patch(
	"/options/:optionId",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	validateRequest(updateQuestionOptionSchema),
	QuizController.updateQuestionOptionController,
);

// Delete Question Option
router.delete(
	"/options/:optionId",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	QuizController.deleteQuestionOptionController,
);

// Start Quiz Attempt
router.post(
	"/attempts/start",
	checkAuth(),
	authorize("STUDENT"),
	validateRequest(startQuizAttemptSchema),
	QuizController.startQuizAttemptController,
);

// Submit Quiz Attempt
router.post(
	"/attempts/:attemptId/submit",
	checkAuth(),
	authorize("STUDENT"),
	validateRequest(submitQuizAttemptSchema),
	QuizController.submitQuizAttemptController,
);


// Delete quiz
router.delete(
	"/:quizId",
	checkAuth(),
	authorize("INSTRUCTOR", "ADMIN"),
	QuizController.deleteQuizController,
);

export const QuizRoutes = router;
export default router;
