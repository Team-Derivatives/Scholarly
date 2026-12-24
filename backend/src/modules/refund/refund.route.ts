import { Router } from "express";
import { checkAuth } from "../../app/middlewares/checkAuth.js";
import { createRefundController, getRefundsController } from "./refund.controller.js";

const router = Router();

router.post("/payments/:paymentId/refunds", checkAuth("ADMIN"), createRefundController);
router.get("/refunds", checkAuth("ADMIN"), getRefundsController);

export const refundRoutes = router;