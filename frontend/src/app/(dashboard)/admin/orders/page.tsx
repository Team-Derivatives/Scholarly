import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminTableSkeleton } from "@/components/admin/AdminStateViews";
import { AdminOrdersClient } from "@/components/admin/orders/AdminOrdersClient";

export const metadata: Metadata = {
  title: "Orders & Refunds | Admin | Scholarly",
  description: "Track course payments, gateways, receipts, and refunds.",
};

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={8} columns={8} />}>
      <AdminOrdersClient />
    </Suspense>
  );
}
