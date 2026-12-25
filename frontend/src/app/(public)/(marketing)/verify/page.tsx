import type { Metadata } from "next";
import { VerifyLookupForm } from "@/components/modules/certificates/VerifyLookupForm";

export const metadata: Metadata = {
  title: "Verify Certificate | Scholarly",
  description: "Verify the authenticity of a Scholarly certificate.",
};

export default function VerifyIndexPage() {
  return <VerifyLookupForm />;
}
