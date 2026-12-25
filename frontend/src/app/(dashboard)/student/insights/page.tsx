import type { Metadata } from "next";
import { StudentInsightsClient } from "@/components/modules/student/StudentInsightsClient";

export const metadata: Metadata = {
  title: "AI Insights | Scholarly",
  description: "Weak topics mastery and personalized study recommendations.",
};

export default function StudentInsightsPage() {
  return <StudentInsightsClient />;
}
