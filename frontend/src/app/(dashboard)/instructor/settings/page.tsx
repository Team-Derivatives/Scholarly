import type { Metadata } from "next";
import { AdminSettingsClient } from "@/components/admin/settings/AdminSettingsClient";

export const metadata: Metadata = {
  title: "Settings | Instructor | Scholarly",
  description: "Manage your instructor profile and account settings.",
};

export default function InstructorSettingsPage() {
  return <AdminSettingsClient sessionsHref="/instructor/sessions" />;
}
