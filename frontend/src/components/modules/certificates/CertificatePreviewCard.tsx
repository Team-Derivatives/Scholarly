"use client";

import { Award, CheckCircle2, Copy, Download } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatDateShort } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";

interface CertificatePreviewCardProps {
  studentName: string;
  courseTitle: string;
  instructorName?: string | null;
  issuedAt: string;
  verificationCode: string;
  certificateUrl: string;
  verified?: boolean;
}

export function CertificatePreviewCard({
  studentName,
  courseTitle,
  instructorName,
  issuedAt,
  verificationCode,
  certificateUrl,
  verified = false,
}: CertificatePreviewCardProps) {
  const handleCopyLink = async () => {
    const url = `${window.location.origin}/verify/${encodeURIComponent(verificationCode)}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Verification link copied");
    } catch {
      toast.error("Could not copy link");
    }
  };

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-2xl border-2 border-primary/25 bg-card p-6 text-center shadow-sm sm:p-10">
        <div className="pointer-events-none absolute inset-3 rounded-xl border border-dashed border-primary/20" />

        <div className="relative z-10 flex flex-col items-center">
          <div className="flex items-center gap-2 text-primary">
            <Award className="size-6" />
            <span className="font-mono text-[11px] font-semibold tracking-[0.2em] uppercase">
              Scholarly
            </span>
          </div>

          {verified ? (
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-success/12 px-3 py-1 text-xs font-semibold text-success">
              <CheckCircle2 className="size-3.5" />
              Verified Credential
            </span>
          ) : null}

          <h2 className="mt-5 font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Certificate of Completion
          </h2>

          <p className="mt-4 text-sm text-muted-foreground">
            This certifies that
          </p>
          <p className="mt-1 border-b border-border px-6 pb-2 font-heading text-2xl font-bold text-foreground sm:text-3xl">
            {studentName}
          </p>

          <p className="mt-4 text-sm text-muted-foreground">
            has successfully completed the course
          </p>
          <p className="mt-1 max-w-xl font-heading text-lg font-semibold text-primary sm:text-xl">
            {courseTitle}
          </p>

          <div className="mt-8 grid w-full max-w-lg grid-cols-1 gap-4 border-t border-border pt-5 text-xs sm:grid-cols-3">
            <div>
              <p className="text-muted-foreground">Instructor</p>
              <p className="mt-0.5 font-semibold text-foreground">
                {instructorName || "Scholarly Faculty"}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Issued On</p>
              <p className="mt-0.5 font-semibold text-foreground">
                {formatDateShort(issuedAt)}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Verification Code</p>
              <p className="mt-0.5 truncate font-mono font-semibold text-foreground">
                {verificationCode}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5 sm:justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={handleCopyLink}
          className="gap-1.5"
        >
          <Copy className="size-4" />
          Copy verify link
        </Button>
        <a
          href={certificateUrl}
          target="_blank"
          rel="noopener noreferrer"
          download
          className={cn(buttonVariants({ variant: "default" }), "gap-1.5")}
        >
          <Download className="size-4" />
          Download PDF
        </a>
      </div>
    </div>
  );
}
