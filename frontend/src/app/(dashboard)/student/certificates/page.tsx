import type { Metadata } from "next";
import { StudentCertificatesClient } from "@/components/modules/student";

export const metadata: Metadata = {
  title: "Certificates | Scholarly",
  description: "Claim, preview, and download your earned course certificates.",
};

export default function StudentCertificatesPage() {
  return <StudentCertificatesClient />;
}
