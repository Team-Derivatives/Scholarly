import { Router } from "express";
import { user_role } from "../../../generated/prisma/enums.js";
import { checkAuth } from "../../middlewares/checkAuth.js";
import { validateRequest } from "../../middlewares/validateRequest.js";
import { AIController } from "./ai.controller.js";
import {
  CreateAIEvaluationZodSchema,
  CreateAIGenerationZodSchema,
  CreateLearningGapZodSchema,
  CreateRecommendationZodSchema,
  DetectLearningGapsZodSchema,
  ReviewAIEvaluationZodSchema,
  UpdateLearningGapZodSchema,
  UpdateRecommendationStatusZodSchema,
} from "./ai.validation.js";

const router = Router();

// AIGeneration (restricted to instructors/admins; students read summaries via GET /lessons/:lessonId/summary)
router.post(
  "/generations",
  checkAuth(user_role.INSTRUCTOR, user_role.ADMIN),
  validateRequest(CreateAIGenerationZodSchema),
  AIController.createGeneration,
);
router.get(
  "/generations",
  checkAuth(user_role.INSTRUCTOR, user_role.ADMIN),
  AIController.getGenerations,
);
router.get(
  "/generations/:id",
  checkAuth(user_role.INSTRUCTOR, user_role.ADMIN),
  AIController.getGenerationById,
);
router.delete(
  "/generations/:id",
  checkAuth(user_role.INSTRUCTOR, user_role.ADMIN),
  AIController.deleteGeneration,
);

// AIEvaluation
router.post(
  "/evaluations",
  checkAuth(user_role.INSTRUCTOR, user_role.ADMIN),
  validateRequest(CreateAIEvaluationZodSchema),
  AIController.createEvaluation,
);
router.get(
  "/evaluations/me",
  checkAuth(user_role.STUDENT),
  AIController.getMyEvaluations,
);
router.get(
  "/evaluations",
  checkAuth(user_role.INSTRUCTOR, user_role.ADMIN),
  AIController.getEvaluations,
);
router.get(
  "/evaluations/:id",
  checkAuth(user_role.STUDENT, user_role.INSTRUCTOR, user_role.ADMIN),
  AIController.getEvaluationById,
);
router.patch(
  "/evaluations/:id/review",
  checkAuth(user_role.INSTRUCTOR, user_role.ADMIN),
  validateRequest(ReviewAIEvaluationZodSchema),
  AIController.reviewEvaluation,
);

// LearningGap
router.post(
  "/learning-gaps/detect",
  checkAuth(user_role.STUDENT, user_role.INSTRUCTOR, user_role.ADMIN),
  validateRequest(DetectLearningGapsZodSchema),
  AIController.detectLearningGaps,
);
router.get(
  "/learning-gaps/my",
  checkAuth(user_role.STUDENT),
  AIController.getMyLearningGaps,
);
router.get(
  "/learning-gaps/me",
  checkAuth(user_role.STUDENT),
  AIController.getMyLearningGaps,
);
router.get(
  "/learning-gaps",
  checkAuth(user_role.INSTRUCTOR, user_role.ADMIN),
  AIController.getLearningGaps,
);
router.post(
  "/learning-gaps",
  checkAuth(user_role.INSTRUCTOR, user_role.ADMIN),
  validateRequest(CreateLearningGapZodSchema),
  AIController.createLearningGap,
);
router.patch(
  "/learning-gaps/:id",
  checkAuth(user_role.INSTRUCTOR, user_role.ADMIN),
  validateRequest(UpdateLearningGapZodSchema),
  AIController.updateLearningGap,
);
router.delete(
  "/learning-gaps/:id",
  checkAuth(user_role.INSTRUCTOR, user_role.ADMIN),
  AIController.deleteLearningGap,
);

// Recommendation
router.get(
  "/recommendations/my",
  checkAuth(user_role.STUDENT),
  AIController.getMyRecommendations,
);
router.get(
  "/recommendations/me",
  checkAuth(user_role.STUDENT),
  AIController.getMyRecommendations,
);
router.get(
  "/recommendations",
  checkAuth(user_role.INSTRUCTOR, user_role.ADMIN),
  AIController.getRecommendations,
);
router.post(
  "/recommendations",
  checkAuth(user_role.INSTRUCTOR, user_role.ADMIN),
  validateRequest(CreateRecommendationZodSchema),
  AIController.createRecommendation,
);
router.patch(
  "/recommendations/:id/status",
  checkAuth(user_role.STUDENT),
  validateRequest(UpdateRecommendationStatusZodSchema),
  AIController.updateRecommendationStatus,
);
router.patch(
  "/recommendations/:id",
  checkAuth(user_role.STUDENT),
  validateRequest(UpdateRecommendationStatusZodSchema),
  AIController.updateRecommendationStatus,
);
router.delete(
  "/recommendations/:id",
  checkAuth(user_role.STUDENT, user_role.INSTRUCTOR, user_role.ADMIN),
  AIController.deleteRecommendation,
);

export const AIRoutes = router;
