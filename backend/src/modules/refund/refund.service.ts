import httpStatus from "http-status";
import { prisma } from "../../app/lib/prisma.js";
import { AppError } from "../../app/utils/AppError.js";
import { bkashRequest } from "../payment/gateway.js";
import { Prisma } from "@/generated/prisma/client.js";

type Payment = { transactionId: string | null; orderId: string; gateway: string | null };

const sslQuery = async (params: Record<string, string>): Promise<any> => {
  const query = new URLSearchParams({
    ...params,
    store_id: process.env.SSL_STORE_ID!,
    store_passwd: process.env.SSL_STORE_PASSWORD!,
    format: "json",
  });
  const res = await fetch(
    `${process.env.SSL_BASE_URL}/validator/api/merchantTransIDvalidationAPI.php?${query}`,
  );
  return res.json();
};

const refundSslcommerz = async (payment: Payment, refundId: string, amount: string, reason: string) => {
  const trx = await sslQuery({ tran_id: payment.transactionId! });
  const paid = trx.element?.find((t: any) => ["VALID", "VALIDATED"].includes(t.status));
  if (!paid) return { status: "FAILED" as const, error: "Transaction not found at SSLCommerz" };

  const data = await sslQuery({
    bank_tran_id: paid.bank_tran_id,
    refund_trans_id: refundId.replace(/-/g, "").slice(0, 30),
    refund_amount: amount,
    refund_remarks: reason,
  });

  if (data.APIConnect === "DONE" && data.status === "success") return { status: "SUCCESS" as const };
  if (data.APIConnect === "DONE" && data.status === "processing") return { status: "PENDING" as const };
  return { status: "FAILED" as const, error: data.errorReason ?? data.APIConnect };
};

const refundBkash = async (payment: Payment, amount: string, reason: string) => {
  const paymentID = payment.transactionId!;
  const paid = await bkashRequest("payment/status", { paymentID });
  if (!paid.trxID) return { status: "FAILED" as const, error: `No trxID from bKash: ${paid.statusCode} ${paid.statusMessage ?? paid.message ?? paid.errorMessage}` };

  const data = await bkashRequest("payment/refund", {
    paymentID,
    trxID: paid.trxID,
    amount,
    sku: payment.orderId,
    reason,
  });

  if (data.transactionStatus === "Completed") return { status: "SUCCESS" as const };
  return { status: "FAILED" as const, error: data.statusMessage ?? data.errorMessage };
};

const reserveRefund = (paymentId: string, reason: string, requested?: number) =>
  prisma.$transaction(
    async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { id: paymentId },
        include: { refunds: true },
      });
      if (!payment) throw new AppError(httpStatus.NOT_FOUND, "Payment not found");
      if (payment.status !== "SUCCESS") {
        throw new AppError(httpStatus.BAD_REQUEST, "Only successful payments can be refunded");
      }

      const used = payment.refunds
        .filter((r) => r.status === "SUCCESS" || r.status === "PENDING")
        .reduce((sum, r) => sum.plus(r.amount), new Prisma.Decimal(0));
      const remaining = payment.amount.minus(used);
      const amount = new Prisma.Decimal(requested ?? remaining).toDecimalPlaces(2);

      if (amount.lte(0) || amount.gt(remaining)) {
        throw new AppError(httpStatus.BAD_REQUEST, `Refundable amount is ${remaining.toFixed(2)}`);
      }

      const refund = await tx.refund.create({
        data: { paymentId, amount, reason, status: "PENDING" },
      });

      return { payment, refund };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );

const completeRefund = (refundId: string) =>
  prisma.$transaction(async (tx) => {
    const refund = await tx.refund.update({
      where: { id: refundId },
      data: { status: "SUCCESS", refundedAt: new Date() },
      include: { payment: { include: { order: { include: { items: true } } } } },
    });
    const { order } = refund.payment;

    const { _sum } = await tx.refund.aggregate({
      where: { paymentId: refund.paymentId, status: "SUCCESS" },
      _sum: { amount: true },
    });

    if (_sum.amount?.gte(refund.payment.amount)) {
      await tx.payment.update({ where: { id: refund.paymentId }, data: { status: "REFUNDED" } });
      await tx.order.update({ where: { id: order.id }, data: { status: "REFUNDED" } });

      const stillPaid = await tx.orderItem.findMany({
        where: { order: { studentId: order.studentId, status: "PAID" } },
        select: { courseId: true },
      });
      const keep = new Set(stillPaid.map((item) => item.courseId));

      await tx.enrollment.updateMany({
        where: {
          studentId: order.studentId,
          courseId: { in: order.items.map((item) => item.courseId).filter((id) => !keep.has(id)) },
        },
        data: { status: "CANCELLED" },
      });
    }

    return tx.refund.findUniqueOrThrow({ where: { id: refundId } });
  });

export const createRefund = async (paymentId: string, reason: string, amount?: number) => {
  const { payment, refund } = await reserveRefund(paymentId, reason, amount);
  const value = refund.amount.toFixed(2);

  const result =
    payment.gateway?.toUpperCase() === "BKASH"
      ? await refundBkash(payment, value, reason)
      : await refundSslcommerz(payment, refund.id, value, reason);

  if (result.status === "FAILED") {
    await prisma.refund.update({ where: { id: refund.id }, data: { status: "FAILED" } });
    throw new AppError(httpStatus.BAD_GATEWAY, `Refund failed: ${result.error}`);
  }
  if (result.status === "PENDING") return refund;

  return completeRefund(refund.id);
};

export const getRefunds = async (page = 1, limit = 10) => {
  const [data, total] = await Promise.all([
    prisma.refund.findMany({
      include: {
        payment: {
          include: {
            order: { include: { student: { select: { id: true, name: true, email: true } } } },
          },
        },
      },
      orderBy: { payment: { createdAt: "desc" } },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.refund.count(),
  ]);

  return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
};