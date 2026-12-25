import httpStatus from "http-status";
import { z } from "zod";
import { Prisma, type order_status } from "../../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";

const include = {
  student: { select: { id: true, name: true, email: true } },
  items: { include: { course: true } },
  payments: { orderBy: { createdAt: "desc" as const }, include: { refunds: true } },
};

export const getMyOrders = async (
  studentId: string,
  page = 1,
  limit = 10,
  status?: order_status,
) => {
  const where: Prisma.OrderWhereInput = {
    studentId,
    ...(status && { status }),
  };

  const [data, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.order.count({ where }),
  ]);

  return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
};

export const getAllOrders = async (params: {
  page?: number;
  limit?: number;
  status?: order_status;
  gateway?: string;
  search?: string;
}) => {
  const { page = 1, limit = 10, status, gateway, search } = params;
  const trimmed = search?.trim();
  const uuidCandidate = trimmed?.replace(/^#/, "");

  const orConditions: Prisma.OrderWhereInput[] = [];
  if (trimmed) {
    // shortcut: order ID search matches full UUID (not short prefix) to avoid raw SQL on uuid column
    if (uuidCandidate && z.string().uuid().safeParse(uuidCandidate).success) {
      orConditions.push({ id: uuidCandidate });
    }
    orConditions.push(
      { student: { name: { contains: trimmed, mode: "insensitive" } } },
      { student: { email: { contains: trimmed, mode: "insensitive" } } },
      { items: { some: { course: { title: { contains: trimmed, mode: "insensitive" } } } } },
      { payments: { some: { transactionId: { contains: trimmed, mode: "insensitive" } } } },
    );
  }

  const where: Prisma.OrderWhereInput = {
    ...(status && { status }),
    ...(gateway && {
      payments: { some: { gateway: { equals: gateway, mode: "insensitive" } } },
    }),
    ...(orConditions.length > 0 && { OR: orConditions }),
  };

  const [data, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.order.count({ where }),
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