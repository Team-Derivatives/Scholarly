import express, { Router } from "express";
import { catchAsync } from "../../app/utils/catchAsync.js";
import { paymentService } from "./payment.service.js";

const router = Router();
const form = express.urlencoded({ extended: true });

const resultPage = (paid: boolean) =>
  `${process.env.CLIENT_URL}/payment/${paid ? "success" : "failed"}`;

router.post(
  "/payments/sslcommerz",
  form,
  catchAsync(async (req, res) => {
    await paymentService.handleSslcommerz(req.body);
    res.sendStatus(200);
  }),
);

router.post(
  "/payments/sslcommerz/return",
  form,
  catchAsync(async (req, res) => {
    const paid = await paymentService.handleSslcommerz(req.body);
    res.redirect(303, resultPage(paid));
  }),
);

router.get(
  "/payments/bkash",
  catchAsync(async (req, res) => {
    const { paymentID, status } = req.query as Record<string, string>;
    const paid = await paymentService.handleBkash(paymentID!, status!);
    res.redirect(resultPage(paid));
  }),
);

export const paymentRoutes = router;