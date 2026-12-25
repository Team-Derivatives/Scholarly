"use client";

import { useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, XCircle } from "lucide-react";
import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";

export type PaymentCallbackStatus = "success" | "fail" | "cancel";

interface LastCheckoutInfo {
  courseId?: string;
  courseSlug?: string;
  courseTitle?: string;
}

const CHECKOUT_KEY_PREFIX = "scholarly:checkout:key:";
const CHECKOUT_LAST_STORAGE_KEY = "scholarly:checkout:last";

const noopSubscribe = () => () => {};
const getLastCheckoutSnapshot = () => {
  try {
    return window.sessionStorage.getItem(CHECKOUT_LAST_STORAGE_KEY);
  } catch {
    return null;
  }
};
const getServerSnapshot = () => null;

const parseLastCheckout = (raw: string | null): LastCheckoutInfo | null => {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as LastCheckoutInfo;
  } catch {
    return null;
  }
};

const STATUS_COPY: Record<
  PaymentCallbackStatus,
  {
    title: string;
    description: string;
    iconWrap: string;
  }
> = {
  success: {
    title: "Payment Successful",
    description:
      "Your enrollment is being activated. You can jump straight into your course now.",
    iconWrap: "bg-success/12 text-success",
  },
  fail: {
    title: "Payment Failed",
    description:
      "We could not complete your payment. No enrollment was activated — please try again or pick another gateway.",
    iconWrap: "bg-destructive/12 text-destructive",
  },
  cancel: {
    title: "Payment Cancelled",
    description:
      "Checkout was cancelled before completion. No charge was made to your account.",
    iconWrap: "bg-warning/15 text-warning",
  },
};

export function PaymentStatusView({
  status,
}: {
  status: PaymentCallbackStatus;
}) {
  const queryClient = useQueryClient();
  const rawLastCheckout = useSyncExternalStore(
    noopSubscribe,
    getLastCheckoutSnapshot,
    getServerSnapshot,
  );
  const lastCheckout = parseLastCheckout(rawLastCheckout);

  useEffect(() => {
    if (status !== "success") return;

    try {
      for (let i = window.sessionStorage.length - 1; i >= 0; i -= 1) {
        const key = window.sessionStorage.key(i);
        if (key?.startsWith(CHECKOUT_KEY_PREFIX)) {
          window.sessionStorage.removeItem(key);
        }
      }
    } catch {
      // Storage may be unavailable in restricted contexts.
    }

    queryClient.invalidateQueries({
      queryKey: ["student", "enrollments", "my"],
    });
  }, [queryClient, status]);

  const copy = STATUS_COPY[status];
  const Icon =
    status === "success"
      ? CheckCircle2
      : status === "fail"
        ? XCircle
        : AlertCircle;

  const primaryHref =
    status === "success"
      ? lastCheckout?.courseId
        ? `/student/courses/${lastCheckout.courseId}`
        : "/student/courses"
      : lastCheckout?.courseSlug
        ? `/courses/${lastCheckout.courseSlug}`
        : "/courses";

  const primaryLabel =
    status === "success"
      ? lastCheckout?.courseId
        ? "Start Learning →"
        : "Go to My Courses →"
      : status === "fail"
        ? lastCheckout?.courseSlug
          ? "Try Again →"
          : "Browse Courses →"
        : lastCheckout?.courseSlug
          ? "Back to Course →"
          : "Browse Courses →";

  const secondaryHref =
    status === "success" ? "/student/courses" : "/courses";
  const secondaryLabel =
    status === "success" ? "My Courses" : "Browse Catalog";

  return (
    <section className="flex flex-1 items-center justify-center bg-background px-6 py-20">
      <div className="w-full max-w-md rounded-[14px] border border-border bg-card p-8 text-center shadow-[0_8px_24px_rgba(0,0,0,0.04)]">
        <div
          className={`mx-auto mb-5 flex size-14 items-center justify-center rounded-full ${copy.iconWrap}`}
        >
          <Icon className="size-7" aria-hidden="true" />
        </div>

        <h1 className="font-heading text-[24px] font-bold tracking-[-0.02em] text-foreground">
          {copy.title}
        </h1>

        {lastCheckout?.courseTitle ? (
          <p className="mt-2 text-[13.5px] font-semibold text-foreground">
            {lastCheckout.courseTitle}
          </p>
        ) : null}

        <p className="mt-2 text-[13.5px] leading-[21px] text-muted-foreground">
          {copy.description}
        </p>

        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Button
            render={<Link href={primaryHref} />}
            nativeButton={false}
            className="h-10 rounded-[9px] bg-primary px-5 text-[13.5px] font-semibold text-primary-foreground hover:bg-primary/90"
          >
            {primaryLabel}
          </Button>
          {primaryHref !== secondaryHref ? (
            <Button
              variant="outline"
              render={<Link href={secondaryHref} />}
              nativeButton={false}
              className="h-10 rounded-[9px] px-5 text-[13.5px]"
            >
              {secondaryLabel}
            </Button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
