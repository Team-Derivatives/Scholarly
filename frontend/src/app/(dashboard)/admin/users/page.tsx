import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminTableSkeleton } from "@/components/admin/AdminStateViews";
import { AdminUsersClient } from "@/components/admin/users/AdminUsersClient";

export const metadata: Metadata = {
  title: "Users | Admin | Scholarly",
  description: "Manage platform users, roles, and account statuses.",
};

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={8} columns={7} />}>
      <AdminUsersClient />
    </Suspense>
  );
}
