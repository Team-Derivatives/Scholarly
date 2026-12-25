import type { Metadata } from "next";
import { AdminSettingsClient } from "@/components/admin/settings/AdminSettingsClient";

export const metadata: Metadata = {
  title: "Settings | Student | Scholarly",
  description: "Manage your student profile and account settings.",
};

export default function StudentSettingsPage() {
  return <AdminSettingsClient sessionsHref="/student/sessions" />;
}
