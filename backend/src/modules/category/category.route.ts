import { Router } from "express";
import { checkAuth } from "../../app/middlewares/checkAuth.js";
import { validateRequest } from "../../app/middlewares/validateRequest.js";
import { authorize } from "../../middlewares/role.middleware.js";
import { CategoryController } from "./category.controller.js";
import {
	createCategorySchema,
	updateCategorySchema,
} from "./category.validation.js";

const router = Router();

// Public
router.get("/", CategoryController.listCategoriesController);
router.get("/:categoryId", CategoryController.getCategoryByIdController);

// ADMIN only
router.post(
	"/",
	checkAuth(),
	authorize("ADMIN"),
	validateRequest(createCategorySchema),
	CategoryController.createCategoryController,
);

router.patch(
	"/:categoryId",
	checkAuth(),
	authorize("ADMIN"),
	validateRequest(updateCategorySchema),
	CategoryController.updateCategoryController,
);

router.delete(
	"/:categoryId",
	checkAuth(),
	authorize("ADMIN"),
	CategoryController.deleteCategoryController,
);

export const CategoryRoutes = router;
export default router;
