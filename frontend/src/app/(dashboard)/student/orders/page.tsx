import type { Metadata } from "next";
import { StudentOrdersClient } from "@/components/modules/student";

export const metadata: Metadata = {
  title: "Orders & Payments | Scholarly",
  description: "View your course orders, payment statuses, and receipts.",
};

export default function StudentOrdersPage() {
  return <StudentOrdersClient />;
}
