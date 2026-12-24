export type PaymentGateway = "SSLCOMMERZ" | "STRIPE" | "BKASH" | "NAGAD";

export interface CreateOrderInput {
  courseIds: string[];
  idempotencyKey: string;
  gateway: PaymentGateway;
}

export interface OrderSummary {
  id: string;
  status: string;
  totalAmount: number;
  currency: string;
  idempotencyKey: string | null;
}

export interface PaymentSummary {
  id: string;
  gateway: string | null;
  status: string;
  amount: number;
}

export interface CheckoutResult {
  order: OrderSummary;
  payment: PaymentSummary;
  checkoutUrl: string;
  idempotentReplay: boolean;
}