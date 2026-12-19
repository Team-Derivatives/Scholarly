import { Router } from "express";
import { validateRequest } from "../../middlewares/validateRequest.js";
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
// TODO: add authenticate + role guard ADMIN here once the guard exists
router.post(
	"/",
	validateRequest(createCategorySchema),
	CategoryController.createCategoryController,
);

// TODO: add authenticate + role guard ADMIN here once the guard exists
router.patch(
	"/:categoryId",
	validateRequest(updateCategorySchema),
	CategoryController.updateCategoryController,
);

// TODO: add authenticate + role guard ADMIN here once the guard exists
router.delete("/:categoryId", CategoryController.deleteCategoryController);

export const CategoryRoutes = router;
export default router;
