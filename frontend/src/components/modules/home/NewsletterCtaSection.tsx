"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { DISPATCH_ROLES } from "./home.data";

const DispatchSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name"),
  email: z.string().trim().email("Please enter a valid email address"),
  roleInterest: z.string().min(1),
});

export function NewsletterCtaSection() {
  const nameInputRef = useRef<HTMLInputElement>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [roleInterest, setRoleInterest] = useState<string>(DISPATCH_ROLES[0]);
  const [errors, setErrors] = useState<{ fullName?: string; email?: string }>(
    {},
  );

  const handleBookDemo = () => {
    setRoleInterest("Training Institute Admin");
    nameInputRef.current?.focus();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const parsed = DispatchSchema.safeParse({
      fullName,
      email,
      roleInterest,
    });

    if (!parsed.success) {
      const nextErrors: { fullName?: string; email?: string } = {};
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === "fullName") nextErrors.fullName = issue.message;
        if (issue.path[0] === "email") nextErrors.email = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    toast.success("Subscribed to Scholarly Dispatch", {
      description: `Added ${parsed.data.email} (${parsed.data.roleInterest}).`,
    });
    setFullName("");
    setEmail("");
  };

  return (
    <section
      id="cta"
      aria-labelledby="newsletter-cta-heading"
      className="w-full bg-cta-band"
    >
      <div className="mx-auto flex max-w-[1440px] flex-col items-center gap-12 px-6 py-16 lg:flex-row lg:gap-14 lg:px-16 lg:py-[72px]">
        {/* Left Dual CTA */}
        <div className="flex w-full shrink-0 flex-col items-start gap-[18px] lg:w-[580px]">
          <h2
            id="newsletter-cta-heading"
            className="max-w-[560px] font-heading text-[32px] leading-[1.16] font-bold tracking-[-0.95px] text-[#f8fafc] sm:text-[38px] sm:leading-[44px]"
          >
            Bring AI-first teaching and verifiable learning to your cohort.
          </h2>
          <p className="max-w-[520px] text-[15px] leading-[24px] text-[#f8fafc]/90">
            Create a free learner account in under a minute, or schedule a
            guided platform walkthrough for your training institute.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1.5">
            <Link
              href="/register"
              className="rounded-[8px] bg-[#99f6e4] px-5 py-3 text-[13px] font-bold text-[#134e4a] transition-opacity hover:opacity-90 dark:bg-[#2dd4bf] dark:text-[#09090b]"
            >
              Start Learning Free
            </Link>
            <button
              type="button"
              onClick={handleBookDemo}
              className="cursor-pointer rounded-[8px] border border-[#f8fafc] px-5 py-3 text-[13px] font-semibold text-[#f8fafc] transition-colors hover:bg-white/10"
            >
              Book Institute Demo
            </button>
          </div>
        </div>

        {/* Right Scholarly Dispatch Form */}
        <form
          onSubmit={handleSubmit}
          className="flex w-full flex-1 flex-col gap-4 rounded-[12px] border border-border bg-card p-6 sm:p-7"
        >
          <div>
            <h3 className="font-heading text-[20px] font-bold text-foreground">
              Scholarly Dispatch
            </h3>
            <p className="mt-1 text-[13px] text-muted-foreground">
              Monthly TypeScript architecture notes, AI pedagogy guides, and
              cohort updates.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="dispatch-name"
                className="text-[12px] font-medium text-foreground"
              >
                Full Name
              </label>
              <input
                ref={nameInputRef}
                id="dispatch-name"
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (errors.fullName) {
                    setErrors((prev) => ({ ...prev, fullName: undefined }));
                  }
                }}
                placeholder="Nafis Rahman"
                className="w-full rounded-[8px] border border-border bg-background px-3 py-2.5 text-[13px] text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25"
              />
              {errors.fullName ? (
                <span className="text-[11px] font-medium text-destructive">
                  {errors.fullName}
                </span>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="dispatch-email"
                className="text-[12px] font-medium text-foreground"
              >
                Email Address
              </label>
              <input
                id="dispatch-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) {
                    setErrors((prev) => ({ ...prev, email: undefined }));
                  }
                }}
                placeholder="nafis.rahman@bracu.ac.bd"
                className="w-full rounded-[8px] border border-border bg-background px-3 py-2.5 text-[13px] text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25"
              />
              {errors.email ? (
                <span className="text-[11px] font-medium text-destructive">
                  {errors.email}
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="dispatch-role"
              className="text-[12px] font-medium text-foreground"
            >
              Role Interest
            </label>
            <select
              id="dispatch-role"
              value={roleInterest}
              onChange={(e) => setRoleInterest(e.target.value)}
              className="w-full rounded-[8px] border border-border bg-background px-3 py-2.5 text-[13px] text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25"
            >
              {DISPATCH_ROLES.map((roleOption) => (
                <option key={roleOption} value={roleOption}>
                  {roleOption}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="w-full cursor-pointer rounded-[8px] bg-primary px-4 py-3 text-[13px] font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            Subscribe to Dispatch
          </button>
        </form>
      </div>
    </section>
  );
}
