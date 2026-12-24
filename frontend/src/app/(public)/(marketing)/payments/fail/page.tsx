import type { Metadata } from "next";
import { PaymentStatusView } from "@/components/modules/payments/PaymentStatusView";

export const metadata: Metadata = {
  title: "Payment Failed | Scholarly",
  description: "Your payment could not be completed.",
};

export default function PaymentFailPage() {
  return <PaymentStatusView status="fail" />;
}
