import { Suspense } from "react";
import { AdminTableSkeleton } from "@/components/admin/AdminStateViews";
import { AdminOrdersClient } from "@/components/admin/orders/AdminOrdersClient";

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={8} columns={8} />}>
      <AdminOrdersClient />
    </Suspense>
  );
}
