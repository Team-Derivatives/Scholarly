import type { Metadata } from "next";
import { LandingPageContent } from "@/components/modules/home";

export const metadata: Metadata = {
  title: "Scholarly | AI-Assisted Learning Management System",
  description:
    "Learn faster with a 24/7 course-grounded AI tutor, automated gap detection, instructor rubric drafts, and server-signed certificates.",
  openGraph: {
    title: "Scholarly | AI-Assisted Learning Management System",
    description:
      "Learn faster with a 24/7 course-grounded AI tutor, automated gap detection, instructor rubric drafts, and server-signed certificates.",
    type: "website",
    siteName: "Scholarly",
  },
};

export default function HomePage() {
  return <LandingPageContent />;
}
