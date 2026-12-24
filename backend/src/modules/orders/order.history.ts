import httpStatus from "http-status";
import { prisma } from "../../app/lib/prisma.js";
import { AppError } from "../../app/utils/AppError.js";

const include = {
  items: { include: { course: true } },
  payments: { orderBy: { createdAt: "desc" as const }, include: { refunds: true } },
};

export const getMyOrders = async (studentId: string, page = 1, limit = 10) => {
  const [data, total] = await Promise.all([
    prisma.order.findMany({
      where: { studentId },
      include,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.order.count({ where: { studentId } }),
  ]);

  return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
};

export const getOrder = async (orderId: string, userId: string, isAdmin: boolean) => {
  const order = await prisma.order.findFirst({
    where: { id: orderId, ...(!isAdmin && { studentId: userId }) },
    include,
  });
  if (!order) throw new AppError(httpStatus.NOT_FOUND, "Order not found");

  return order;
};