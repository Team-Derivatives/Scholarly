import crypto from "crypto";
import httpStatus from "http-status";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { bkashRequest } from "./gateway.js";

const completePayment = (transactionId: string) =>
  prisma.$transaction(async (tx) => {
    const { count } = await tx.payment.updateMany({
      where: { transactionId, status: { in: ["PENDING", "FAILED"] } },
      data: { status: "SUCCESS", paidAt: new Date() },
    });
    if (!count) return;

    const { order } = await tx.payment.findUniqueOrThrow({
      where: { transactionId },
      include: { order: { include: { items: true } } },
    });
    const { id, studentId, items } = order;

    await tx.order.update({ where: { id }, data: { status: "PAID" } });

    for (const { courseId } of items) {
      const updated = await tx.enrollment.updateMany({
        where: { studentId, courseId },
        data: { status: "ACTIVE" },
      });
      if (!updated.count) {
        await tx.enrollment.create({ data: { studentId, courseId, status: "ACTIVE" } });
      }
    }
  });

const failPayment = (transactionId: string) =>
  prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { transactionId },
      select: { id: true, orderId: true, status: true },
    });
    if (!payment || payment.status !== "PENDING") return;

    await tx.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED" },
    });
    await tx.order.updateMany({
      where: { id: payment.orderId, status: "PENDING" },
      data: { status: "FAILED" },
    });
  });

const isValidSignature = (body: Record<string, string>) => {
  if (!body.verify_sign || !body.verify_key) return false;

  const data: Record<string, string> = {
    store_passwd: crypto.createHash("md5").update(process.env.SSL_STORE_PASSWORD!).digest("hex"),
  };
  for (const key of body.verify_key.split(",")) data[key] = body[key] ?? "";

  const str = Object.keys(data)
    .sort()
    .map((key) => `${key}=${data[key]}`)
    .join("&");

  return crypto.createHash("md5").update(str).digest("hex") === body.verify_sign;
};

const handleSslcommerz = async (body: Record<string, string>) => {
  if (!isValidSignature(body)) {
    throw new AppError(httpStatus.BAD_REQUEST, "Invalid signature");
  }

  if (body.status !== "VALID") {
    if (body.status === "FAILED" || body.status === "CANCELLED") {
      await failPayment(body.tran_id!);
    }
    return false;
  }

  const params = new URLSearchParams({
    val_id: body.val_id!,
    store_id: process.env.SSL_STORE_ID!,
    store_passwd: process.env.SSL_STORE_PASSWORD!,
    format: "json",
  });
  const res = await fetch(
    `${process.env.SSL_BASE_URL}/validator/api/validationserverAPI.php?${params}`,
  );
  const data: any = await res.json();

  const payment = await prisma.payment.findUnique({
    where: { transactionId: body.tran_id! },
  });

  if (
    !payment ||
    !["VALID", "VALIDATED"].includes(data.status) ||
    data.tran_id !== body.tran_id ||
    Number(data.amount) !== Number(payment.amount)
  ) {
    throw new AppError(httpStatus.BAD_REQUEST, "Payment validation failed");
  }
  if (data.risk_level === "1") return false;

  await completePayment(data.tran_id);
  return true;
};

const handleBkash = async (paymentID: string, status: string) => {
  const payment = await prisma.payment.findUnique({ where: { transactionId: paymentID } });
  if (!payment) return false;
  if (payment.status === "SUCCESS") return true;

  if (status !== "success") {
    await failPayment(paymentID);
    return false;
  }

  let data = await bkashRequest("execute", { paymentID });
  if (data.transactionStatus !== "Completed") {
    data = await bkashRequest("payment/status", { paymentID });
  }
  if (data.transactionStatus !== "Completed") return false;

  if (Number(data.amount) !== Number(payment.amount)) {
    throw new AppError(httpStatus.BAD_REQUEST, "Amount mismatch");
  }

  await completePayment(paymentID);
  return true;
};

export const paymentService = { handleSslcommerz, handleBkash, failPayment };