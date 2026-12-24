import express, { Router } from "express";
import { catchAsync } from "../../utils/catchAsync.js";
import { paymentService } from "./payment.service.js";

const router = Router();
const form = express.urlencoded({ extended: true });

const resultPage = (status: "success" | "fail" | "cancel") =>
  `${(process.env.CLIENT_URL ?? "").replace(/\/$/, "")}/payments/${status}`;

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
    try {
      const paid = await paymentService.handleSslcommerz(req.body);
      res.redirect(303, resultPage(paid ? "success" : "fail"));
    } catch {
      res.redirect(303, resultPage("fail"));
    }
  }),
);

router.post(
  "/payments/sslcommerz/fail",
  form,
  catchAsync(async (req, res) => {
    const tranId = req.body?.tran_id;
    if (typeof tranId === "string" && tranId) {
      await paymentService.failPayment(tranId);
    }
    res.redirect(303, resultPage("fail"));
  }),
);

router.post(
  "/payments/sslcommerz/cancel",
  form,
  catchAsync(async (req, res) => {
    const tranId = req.body?.tran_id;
    if (typeof tranId === "string" && tranId) {
      await paymentService.failPayment(tranId);
    }
    res.redirect(303, resultPage("cancel"));
  }),
);

router.get(
  "/payments/bkash",
  catchAsync(async (req, res) => {
    const { paymentID, status } = req.query as Record<string, string | undefined>;
    if (!paymentID) {
      res.redirect(resultPage("fail"));
      return;
    }
    if (status === "cancel") {
      await paymentService.failPayment(paymentID);
      res.redirect(resultPage("cancel"));
      return;
    }
    try {
      const paid = await paymentService.handleBkash(paymentID, status ?? "");
      res.redirect(resultPage(paid ? "success" : "fail"));
    } catch {
      res.redirect(resultPage("fail"));
    }
  }),
);

export const paymentRoutes = router;