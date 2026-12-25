import type { Metadata } from "next";
import { PaymentStatusView } from "@/components/modules/payments/PaymentStatusView";

export const metadata: Metadata = {
  title: "Payment Successful | Scholarly",
  description: "Your course payment succeeded and enrollment is being activated.",
};

export default function PaymentSuccessPage() {
  return <PaymentStatusView status="success" />;
}
