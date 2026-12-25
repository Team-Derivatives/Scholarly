"use client";

import { ArrowLeft, CheckCircle2, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminApiError } from "@/hooks/admin.hooks";
import { useVerifyCertificate } from "@/hooks/certificate.hooks";
import { cn } from "@/lib/utils";
import { CertificatePreviewCard } from "./CertificatePreviewCard";

interface VerifyCertificateClientProps {
  verificationCode: string;
}

export function VerifyCertificateClient({
  verificationCode,
}: VerifyCertificateClientProps) {
  const query = useVerifyCertificate(verificationCode);
  const certificate = query.data?.data;

  const status = (
    query.error as { response?: { status?: number }; status?: number } | null
  )?.response?.status ?? (query.error as { status?: number } | null)?.status;

  if (query.isLoading) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="space-y-4">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-[340px] w-full rounded-2xl" />
        </div>
      </section>
    );
  }

  if (query.isError || !certificate) {
    const isNotFound = status === 404 || (!query.isError && !certificate);

    return (
      <section className="mx-auto max-w-xl px-4 py-14 sm:px-6">
        <div className="rounded-2xl border border-border bg-card p-6 text-center shadow-sm sm:p-8">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/12 text-destructive">
            <ShieldAlert className="size-6" />
          </div>
          <h1 className="mt-4 font-heading text-xl font-bold text-foreground">
            {isNotFound
              ? "Certificate Not Found"
              : "Could Not Verify Certificate"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {isNotFound
              ? "No issued certificate matches this verification code. Please double-check the code and try again."
              : getAdminApiError(
                  query.error,
                  "Unable to reach the verification service right now.",
                )}
          </p>
          <p className="mt-4">
            <code className="rounded bg-muted px-2 py-1 font-mono text-xs text-foreground">
              {verificationCode}
            </code>
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            {!isNotFound ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => query.refetch()}
              >
                Retry
              </Button>
            ) : null}
            <Link
              href="/verify"
              className={cn(buttonVariants({ variant: "default" }), "gap-1.5")}
            >
              <ArrowLeft className="size-4" />
              Verify another certificate
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-success">
          <CheckCircle2 className="size-5" />
          <p className="text-sm font-semibold">
            Authentic Scholarly certificate
          </p>
        </div>
        <Link
          href="/verify"
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "gap-1.5",
          )}
        >
          <ArrowLeft className="size-3.5" />
          Verify another certificate
        </Link>
      </div>

      <CertificatePreviewCard
        verified
        studentName={certificate.student.name}
        courseTitle={certificate.course.title}
        instructorName={certificate.course.instructor?.name}
        issuedAt={certificate.issuedAt}
        verificationCode={certificate.verificationCode}
        certificateUrl={certificate.certificateUrl}
      />
    </section>
  );
}
