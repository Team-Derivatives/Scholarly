"use client";

import { Award, Copy, Download, Eye, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  AdminEmptyState,
  AdminErrorState,
} from "@/components/admin/AdminStateViews";
import { DashboardHeader } from "@/components/layouts/dashboard";
import { CertificatePreviewCard } from "@/components/modules/certificates/CertificatePreviewCard";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminApiError } from "@/hooks/admin.hooks";
import {
  useGenerateCertificate,
  useMyCertificates,
} from "@/hooks/certificate.hooks";
import { useMyEnrollments } from "@/hooks/courses.hooks";
import { formatDateShort } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/authProvider";
import type { StudentCertificate } from "@/types/certificate.types";

export function StudentCertificatesClient() {
  const { user } = useAuth();
  const [claimingCourseId, setClaimingCourseId] = useState<string | null>(null);
  const [previewCert, setPreviewCert] = useState<StudentCertificate | null>(
    null,
  );

  const certificatesQuery = useMyCertificates();
  const enrollmentsQuery = useMyEnrollments(true, "COMPLETED");
  const generateMutation = useGenerateCertificate();

  const certificates = Array.isArray(certificatesQuery.data?.data)
    ? certificatesQuery.data.data
    : [];
  const completedEnrollments = Array.isArray(enrollmentsQuery.data?.data)
    ? enrollmentsQuery.data.data
    : [];

  const issuedCourseIds = new Set(certificates.map((c) => c.courseId));
  const claimableEnrollments = completedEnrollments.filter(
    (e) => e.status === "COMPLETED" && !issuedCourseIds.has(e.courseId),
  );

  const isLoading = certificatesQuery.isLoading || enrollmentsQuery.isLoading;

  const handleClaim = (courseId: string) => {
    setClaimingCourseId(courseId);
    generateMutation.mutate(courseId, {
      onSuccess: (res) => {
        if (res.data) {
          setPreviewCert(res.data);
        }
      },
      onSettled: () => {
        setClaimingCourseId(null);
      },
    });
  };

  const handleCopyVerifyLink = async (verificationCode: string) => {
    const url = `${window.location.origin}/verify/${encodeURIComponent(verificationCode)}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Verification link copied");
    } catch {
      toast.error("Could not copy link");
    }
  };

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-background">
      <DashboardHeader
        title="Certificates"
        badge={`${certificates.length} earned`}
      />

      <div className="flex-1 space-y-8 p-4 sm:p-6">
        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-44 w-full rounded-xl" />
            ))}
          </div>
        ) : certificatesQuery.isError ? (
          <AdminErrorState
            title="Could not load certificates"
            message={getAdminApiError(
              certificatesQuery.error,
              "Failed to retrieve your earned certificates.",
            )}
            endpoint="GET /api/v1/certificates/my"
            onRetry={() => {
              certificatesQuery.refetch();
              enrollmentsQuery.refetch();
            }}
          />
        ) : claimableEnrollments.length === 0 && certificates.length === 0 ? (
          <AdminEmptyState
            icon={<Award className="size-5" />}
            title="No certificates yet"
            description="Complete all lessons in an enrolled course to unlock and claim your certificate of completion."
          />
        ) : (
          <>
            {claimableEnrollments.length > 0 ? (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-heading text-base font-bold text-foreground">
                    Ready to Claim
                  </h2>
                  <span className="text-xs text-muted-foreground">
                    {claimableEnrollments.length} completed course
                    {claimableEnrollments.length === 1 ? "" : "s"}
                  </span>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {claimableEnrollments.map((enrollment) => {
                    const isClaiming = claimingCourseId === enrollment.courseId;
                    return (
                      <div
                        key={enrollment.id}
                        className="flex flex-col justify-between gap-4 rounded-xl border border-primary/25 bg-primary/[0.03] p-5"
                      >
                        <div className="space-y-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-success/12 px-2.5 py-0.5 text-[11px] font-semibold text-success">
                            Course completed
                          </span>
                          <h3 className="font-heading text-[15px] font-bold text-foreground">
                            {enrollment.course?.title || "Completed Course"}
                          </h3>
                          <p className="text-xs text-muted-foreground">
                            {enrollment.course?.instructor?.name
                              ? `Instructor: ${enrollment.course.instructor.name}`
                              : "Scholarly Faculty"}
                          </p>
                          {enrollment.completedAt ? (
                            <p className="text-xs text-muted-foreground">
                              Completed on{" "}
                              {formatDateShort(enrollment.completedAt)}
                            </p>
                          ) : null}
                        </div>

                        <Button
                          type="button"
                          onClick={() => handleClaim(enrollment.courseId)}
                          disabled={generateMutation.isPending}
                          className="w-full gap-2"
                        >
                          {isClaiming ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            <Award className="size-4" />
                          )}
                          {isClaiming ? "Generating..." : "Claim Certificate"}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </section>
            ) : null}

            <section className="space-y-3">
              <h2 className="font-heading text-base font-bold text-foreground">
                Earned Certificates
              </h2>

              {certificates.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                  Claim one of your completed courses above to generate your
                  first certificate.
                </p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {certificates.map((cert) => (
                    <div
                      key={cert.id}
                      className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5 shadow-xs"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Award className="size-5" />
                          </div>
                          <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                            {formatDateShort(cert.issuedAt)}
                          </span>
                        </div>
                        <h3 className="font-heading text-[15px] font-bold text-foreground">
                          {cert.course.title}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          {cert.course.instructor?.name || "Scholarly Faculty"}
                        </p>
                        <p className="font-mono text-[11px] text-muted-foreground">
                          Code: {cert.verificationCode.slice(0, 12)}...
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <Button
                          type="button"
                          variant="default"
                          size="sm"
                          className="flex-1 gap-1.5"
                          onClick={() => setPreviewCert(cert)}
                        >
                          <Eye className="size-3.5" />
                          Preview
                        </Button>
                        <a
                          href={cert.certificateUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          download
                          className={cn(
                            buttonVariants({ variant: "outline", size: "sm" }),
                            "gap-1.5",
                          )}
                          title="Download PDF"
                        >
                          <Download className="size-3.5" />
                        </a>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            handleCopyVerifyLink(cert.verificationCode)
                          }
                          title="Copy verification link"
                        >
                          <Copy className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>

      <Dialog
        open={Boolean(previewCert)}
        onOpenChange={(open) => {
          if (!open) setPreviewCert(null);
        }}
      >
        <DialogContent className="sm:max-w-[700px]">
          <DialogHeader>
            <DialogTitle>Certificate Preview</DialogTitle>
          </DialogHeader>
          {previewCert ? (
            <CertificatePreviewCard
              studentName={user?.name || "Scholarly Student"}
              courseTitle={previewCert.course.title}
              instructorName={previewCert.course.instructor?.name}
              issuedAt={previewCert.issuedAt}
              verificationCode={previewCert.verificationCode}
              certificateUrl={previewCert.certificateUrl}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
