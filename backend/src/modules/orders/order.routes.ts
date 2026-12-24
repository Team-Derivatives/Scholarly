import { Router } from "express";
import { checkAuth } from "../../middlewares/checkAuth.js";
import {
  createOrderController,
  getMyOrdersController,
  getOrderController,
} from "./order.controller.js";
import { createOrderController } from "./order.controller.js";

const router = Router();

router.post("/", checkAuth("STUDENT"), createOrderController);
router.get("/my", checkAuth("STUDENT"), getMyOrdersController);
router.get("/:orderId", checkAuth("STUDENT", "ADMIN"), getOrderController);

export const orderRoutes = router;