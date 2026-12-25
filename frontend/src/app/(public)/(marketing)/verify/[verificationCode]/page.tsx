import type { Metadata } from "next";
import { VerifyCertificateClient } from "@/components/modules/certificates/VerifyCertificateClient";

export const metadata: Metadata = {
  title: "Certificate Verification | Scholarly",
  description: "Public verification record for a Scholarly certificate.",
  openGraph: {
    title: "Certificate Verification | Scholarly",
    description: "Public verification record for a Scholarly certificate.",
    type: "website",
    siteName: "Scholarly",
  },
};

export default async function VerifyCertificatePage({
  params,
}: {
  params: Promise<{ verificationCode: string }>;
}) {
  const { verificationCode } = await params;

  return (
    <VerifyCertificateClient
      verificationCode={decodeURIComponent(verificationCode)}
    />
  );
}
