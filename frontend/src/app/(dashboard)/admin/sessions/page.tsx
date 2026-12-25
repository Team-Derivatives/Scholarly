import type { Metadata } from "next";
import { AdminSessionsClient } from "@/components/admin/sessions/AdminSessionsClient";

export const metadata: Metadata = {
  title: "Sessions | Admin | Scholarly",
  description: "Inspect and manage active user sessions.",
};

export default function AdminSessionsPage() {
  return <AdminSessionsClient />;
}
