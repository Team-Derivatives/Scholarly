import httpStatus from "http-status";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { createCheckoutUrl } from "../payment/gateway.js";
import type { CheckoutResult, CreateOrderInput } from "./order.interface.js";
import { Prisma } from "../../../generated/prisma/client.js";

const DEFAULT_CURRENCY = "BDT";

const findByKey = (idempotencyKey: string) =>
  prisma.order.findUnique({
    where: { idempotencyKey },
    include: { payments: { orderBy: { createdAt: "desc" }, take: 1 } },
  });

type ExistingOrder = NonNullable<Awaited<ReturnType<typeof findByKey>>>;

const toResult = async (
  order: Omit<ExistingOrder, "payments">,
  payment: ExistingOrder["payments"][number],
  idempotentReplay: boolean,
): Promise<CheckoutResult> => {
  const clientUrl = (process.env.CLIENT_URL ?? "").replace(/\/$/, "");
  const checkoutUrl =
    payment.status === "PENDING"
      ? await createCheckoutUrl(payment.id)
      : `${clientUrl}/payments/${payment.status === "SUCCESS" ? "success" : "fail"}`;

  return {
    order: {
      id: order.id,
      status: order.status,
      totalAmount: Number(order.totalAmount),
      currency: DEFAULT_CURRENCY,
      idempotencyKey: order.idempotencyKey,
    },
    payment: {
      id: payment.id,
      gateway: payment.gateway,
      status: payment.status,
      amount: Number(payment.amount),
    },
    checkoutUrl,
    idempotentReplay,
  };
};

export const createOrderService = async (
  studentId: string,
  input: CreateOrderInput,
): Promise<CheckoutResult> => {
  const uniqueCourseIds = Array.from(new Set(input.courseIds));

  const existingOrder = await findByKey(input.idempotencyKey);

  if (existingOrder) {
    if (existingOrder.studentId !== studentId) {
      throw new AppError(
        httpStatus.CONFLICT,
        "Idempotency key already belongs to another order",
      );
    }

    const payment = existingOrder.payments[0];
    if (payment) return toResult(existingOrder, payment, true);
  }

  const courses = await prisma.course.findMany({
    where: { id: { in: uniqueCourseIds }, status: "PUBLISHED" },
    select: { id: true, price: true },
  });

  if (courses.length !== uniqueCourseIds.length) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "One or more courses are invalid or not published",
    );
  }

  const existingEnrollments = await prisma.enrollment.findMany({
    where: {
      studentId,
      courseId: { in: uniqueCourseIds },
      status: { in: ["ACTIVE", "COMPLETED"] },
    },
    select: { courseId: true },
  });

  if (existingEnrollments.length > 0) {
    throw new AppError(
      httpStatus.CONFLICT,
      "You are already enrolled in one or more selected courses",
    );
  }

  const totalAmount = courses.reduce(
    (sum, course) => sum + Number(course.price),
    0,
  );

  let created;

  try {
    created = await prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          studentId,
          idempotencyKey: input.idempotencyKey,
          status: "PENDING",
          totalAmount: new Prisma.Decimal(totalAmount.toFixed(2)),
          items: {
            create: courses.map((course) => ({
              courseId: course.id,
              price: course.price,
            })),
          },
        },
      });

      const payment = await tx.payment.create({
        data: {
          orderId: order.id,
          gateway: input.gateway,
          status: "PENDING",
          amount: order.totalAmount,
        },
      });

      return { order, payment };
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const raced = await findByKey(input.idempotencyKey);

      if (raced && raced.studentId === studentId && raced.payments[0]) {
        return toResult(raced, raced.payments[0], true);
      }
    }

    throw error;
  }

  return toResult(created.order, created.payment, false);
};