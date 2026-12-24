import type { Metadata } from "next";
import { PaymentStatusView } from "@/components/modules/payments/PaymentStatusView";

export const metadata: Metadata = {
  title: "Payment Cancelled | Scholarly",
  description: "Your payment checkout was cancelled.",
};

export default function PaymentCancelPage() {
  return <PaymentStatusView status="cancel" />;
}
