import type { Metadata } from "next";
import { AdminOverviewClient } from "@/components/admin/overview/AdminOverviewClient";

export const metadata: Metadata = {
  title: "Admin Overview | Scholarly",
  description: "Platform-wide analytics, enrollments, revenue, and AI usage.",
};

export default function AdminDashboardPage() {
  return <AdminOverviewClient />;
}
