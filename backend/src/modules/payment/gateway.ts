import httpStatus from "http-status";
import { prisma } from "../../app/lib/prisma.js";
import { AppError } from "../../app/utils/AppError.js";

let token = { value: "", expiresAt: 0 };

const getBkashToken = async () => {
  if (Date.now() < token.expiresAt) return token.value;

  const res = await fetch(`${process.env.BKASH_BASE_URL}/tokenized/checkout/token/grant`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      username: process.env.BKASH_USERNAME!,
      password: process.env.BKASH_PASSWORD!,
    },
    body: JSON.stringify({
      app_key: process.env.BKASH_APP_KEY,
      app_secret: process.env.BKASH_APP_SECRET,
    }),
  });
  const data: any = await res.json();
  if (!data.id_token) throw new AppError(httpStatus.BAD_GATEWAY, `bKash token failed: ${data.statusMessage ?? data.message}`);

  token = { value: data.id_token, expiresAt: Date.now() + 50 * 60 * 1000 };
  return token.value;
};

export const bkashRequest = async (path: string, body: object): Promise<any> => {
  const res = await fetch(`${process.env.BKASH_BASE_URL}/tokenized/checkout/${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: await getBkashToken(),
      "X-APP-Key": process.env.BKASH_APP_KEY!,
    },
    body: JSON.stringify(body),
  });
  return res.json();
};

export const createCheckoutUrl = async (paymentId: string): Promise<string> => {
  const payment = await prisma.payment.findUniqueOrThrow({
    where: { id: paymentId },
    include: { order: { include: { student: true } } },
  });
  const webhook = `${process.env.APP_URL}/api/v1/webhooks/payments`;
  const amount = Number(payment.amount).toFixed(2);

  if (payment.gateway?.toUpperCase() === "BKASH") {
    const data = await bkashRequest("create", {
      mode: "0011",
      payerReference: payment.order.studentId,
      callbackURL: `${webhook}/bkash`,
      amount,
      currency: "BDT",
      intent: "sale",
      merchantInvoiceNumber: payment.id,
    });
    if (!data.bkashURL) throw new AppError(httpStatus.BAD_GATEWAY, `bKash session failed: ${data.statusMessage ?? data.message} (amount: ${amount})`);

    await prisma.payment.update({
      where: { id: payment.id },
      data: { transactionId: data.paymentID },
    });
    return data.bkashURL;
  }

  const transactionId = payment.id.replace(/-/g, "").slice(0, 30);
  await prisma.payment.update({ where: { id: payment.id }, data: { transactionId } });

  const { student } = payment.order;
  const res = await fetch(`${process.env.SSL_BASE_URL}/gwprocess/v4/api.php`, {
    method: "POST",
    body: new URLSearchParams({
      store_id: process.env.SSL_STORE_ID!,
      store_passwd: process.env.SSL_STORE_PASSWORD!,
      total_amount: amount,
      currency: "BDT",
      tran_id: transactionId,
      success_url: `${webhook}/sslcommerz/return`,
      fail_url: `${webhook}/sslcommerz/return`,
      cancel_url: `${webhook}/sslcommerz/return`,
      ipn_url: `${webhook}/sslcommerz`,
      cus_name: student.name,
      cus_email: student.email,
      cus_phone: "01700000000",
      cus_add1: "Dhaka",
      cus_city: "Dhaka",
      cus_country: "Bangladesh",
      shipping_method: "NO",
      product_name: "Course",
      product_category: "Education",
      product_profile: "non-physical-goods",
    }),
  });
  const data: any = await res.json();
  if (!data.GatewayPageURL) throw new AppError(httpStatus.BAD_GATEWAY, `SSLCommerz session failed: ${data.failedreason}`);

  return data.GatewayPageURL;
};