import type { Metadata } from "next";
import { AdminSettingsClient } from "@/components/admin/settings/AdminSettingsClient";

export const metadata: Metadata = {
  title: "Settings | Admin | Scholarly",
  description: "Configure administrator profile and platform preferences.",
};

export default function AdminSettingsPage() {
  return <AdminSettingsClient />;
}
