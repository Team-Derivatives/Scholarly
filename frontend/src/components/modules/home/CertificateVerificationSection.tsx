"use client";

import { motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  SAMPLE_CERTIFICATE_CHIPS,
  SAMPLE_CERTIFICATES,
} from "./home.data";

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function CertificateVerificationSection() {
  const [inputSerial, setInputSerial] = useState("SCH-2026-TS-88412");
  const [activeSerial, setActiveSerial] = useState("SCH-2026-TS-88412");

  const record = SAMPLE_CERTIFICATES[activeSerial.toUpperCase()];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inputSerial.trim().toUpperCase();
    if (!cleaned) return;
    setActiveSerial(cleaned);
  };

  const handleSelectChip = (chip: string) => {
    setInputSerial(chip);
    setActiveSerial(chip);
  };

  const handleCopyLink = async () => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/verify/${encodeURIComponent(activeSerial)}`
        : `/verify/${encodeURIComponent(activeSerial)}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Verification Link Copied", {
        description: url,
      });
    } catch {
      toast.info("Verification Route", {
        description: `/verify/${activeSerial}`,
      });
    }
  };

  return (
    <section
      id="verify"
      aria-labelledby="certificate-verify-heading"
      className="w-full bg-background"
    >
      <div className="mx-auto flex max-w-[1440px] flex-col items-center gap-12 px-6 py-16 lg:flex-row lg:gap-14 lg:px-16 lg:py-[88px]">
        {/* Left Lookup Form */}
        <div className="flex w-full shrink-0 flex-col gap-[18px] lg:w-[450px]">
          <h2
            id="certificate-verify-heading"
            className="font-heading text-[30px] leading-[1.17] font-bold tracking-[-0.9px] text-foreground sm:text-[36px] sm:leading-[42px]"
          >
            Credentials employers can verify in seconds.
          </h2>
          <p className="text-[14px] leading-[22px] text-muted-foreground">
            Every Scholarly certificate carries an anti-forgery
            SCH-YYYY-CODE-NNNNN serial ID backed by our PostgreSQL verification
            ledger.
          </p>

          <form onSubmit={handleSubmit} className="flex w-full gap-2.5">
            <input
              type="text"
              value={inputSerial}
              onChange={(e) => setInputSerial(e.target.value)}
              placeholder="SCH-2026-TS-88412"
              aria-label="Certificate serial ID"
              className="min-w-0 flex-1 rounded-[8px] border border-border bg-card px-3.5 py-[11px] font-mono text-[13px] font-medium text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25"
            />
            <button
              type="submit"
              className="shrink-0 cursor-pointer rounded-[8px] bg-primary px-[18px] py-[11px] text-[13px] font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Verify ID
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            {SAMPLE_CERTIFICATE_CHIPS.map((chip) => {
              const isSelected = activeSerial.toUpperCase() === chip;
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleSelectChip(chip)}
                  className={cn(
                    "cursor-pointer rounded-[4px] border px-2 py-1 font-mono text-[10px] font-medium transition-colors",
                    isSelected
                      ? "border-border bg-accent text-accent-foreground"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  {chip}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Certificate Specimen */}
        <motion.div
          key={activeSerial}
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.56, ease: EASE_OUT_EXPO }}
          className="w-full flex-1 rounded-[12px] border border-border bg-card p-2"
        >
          <div className="flex flex-col gap-[22px] rounded-[8px] border border-border px-6 py-6 sm:px-8 sm:py-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-[10px] font-medium tracking-[0.8px] text-muted-foreground">
                SCHOLARLY ACADEMIC PRESS
              </span>
              {record ? (
                <span className="rounded-full border border-success bg-accent px-2.5 py-[5px] font-mono text-[10px] font-bold tracking-[0.5px] text-success">
                  ✓ VERIFIED · SERVER-SIGNED
                </span>
              ) : (
                <span className="rounded-full border border-destructive/50 bg-destructive/10 px-2.5 py-[5px] font-mono text-[10px] font-bold tracking-[0.5px] text-destructive">
                  ✕ NOT FOUND IN LEDGER
                </span>
              )}
            </div>

            {record ? (
              <>
                <div className="flex flex-col gap-1.5">
                  <p className="text-[12px] text-muted-foreground">Awarded to</p>
                  <p className="font-heading text-[26px] leading-tight font-bold tracking-[-0.56px] text-foreground sm:text-[28px]">
                    {record.recipient}
                  </p>
                  <p className="font-heading text-[16px] font-semibold text-primary">
                    {record.course}
                  </p>
                </div>

                <div className="flex flex-col justify-between gap-4 border-t border-border pt-[18px] sm:flex-row sm:items-center">
                  <div className="flex gap-7">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[11px] text-muted-foreground">
                        Lead Instructor
                      </span>
                      <span className="text-[13px] font-semibold text-foreground">
                        {record.instructor}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[11px] text-muted-foreground">
                        Issued
                      </span>
                      <span className="text-[13px] font-semibold text-foreground">
                        {record.issued}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                    <motion.div
                      initial={{ opacity: 0, rotate: 18, scale: 1.25 }}
                      whileInView={{ opacity: 1, rotate: 0, scale: 1 }}
                      viewport={{ once: true, amount: 0.3 }}
                      transition={{
                        duration: 0.55,
                        delay: 0.15,
                        ease: EASE_OUT_EXPO,
                      }}
                      className="relative size-[54px] shrink-0"
                    >
                      <Image
                        src="/images/landing/certificate-seal-light.svg"
                        alt="Verified Scholarly seal"
                        width={54}
                        height={54}
                        className="block size-[54px] dark:hidden"
                      />
                      <Image
                        src="/images/landing/certificate-seal-dark.svg"
                        alt="Verified Scholarly seal"
                        width={54}
                        height={54}
                        className="hidden size-[54px] dark:block"
                      />
                    </motion.div>

                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="cursor-pointer rounded-[6px] border border-border bg-background px-3.5 py-[9px] text-[12px] font-medium text-foreground transition-colors hover:bg-muted"
                    >
                      Copy Verification Link
                    </button>

                    <Link
                      href={`/verify/${encodeURIComponent(record.serial)}`}
                      className="text-[12px] font-semibold text-primary hover:underline"
                    >
                      Open Page →
                    </Link>
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-4 py-2">
                <p className="font-heading text-[20px] font-bold text-foreground">
                  No credential matched serial &ldquo;{activeSerial}&rdquo;
                </p>
                <p className="text-[13px] leading-[20px] text-muted-foreground">
                  Double-check the serial printed on the certificate PDF or test
                  with a valid sample ID such as{" "}
                  <button
                    type="button"
                    onClick={() => handleSelectChip("SCH-2026-TS-88412")}
                    className="cursor-pointer font-mono font-semibold text-primary underline"
                  >
                    SCH-2026-TS-88412
                  </button>
                  .
                </p>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
