import { Router } from "express";
import { checkAuth } from "../../app/middlewares/checkAuth.js";
import { createOrderController } from "./order.controller.js";

const router = Router();

router.post("/", checkAuth("STUDENT"), createOrderController);

export const orderRoutes = router;