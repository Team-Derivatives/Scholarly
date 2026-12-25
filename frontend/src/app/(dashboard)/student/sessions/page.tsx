import type { Metadata } from "next";
import { AdminSessionsClient } from "@/components/admin/sessions/AdminSessionsClient";

export const metadata: Metadata = {
  title: "Active Sessions | Student | Scholarly",
  description: "Inspect and manage your active device sessions.",
};

export default function StudentSessionsPage() {
  return <AdminSessionsClient />;
}
