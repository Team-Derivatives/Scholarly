"use client";

import { motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  HERO_ARCHITECTURE_CELLS,
  HERO_PAYMENT_CELL,
  HERO_ROLE_CONTENT,
  type HeroRole,
  PRISM_LAYERS,
  type PrismLayerId,
  RULER_ORDER,
} from "./home.data";

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
const EASE_SMOOTH: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function HeroSection() {
  const [activeRole, setActiveRole] = useState<HeroRole>("learners");
  const [activeLayer, setActiveLayer] = useState<PrismLayerId>("mastery");

  const copy = HERO_ROLE_CONTENT[activeRole];

  return (
    <section className="w-full bg-background">
      <div className="mx-auto flex min-h-[calc(100vh-76px)] max-w-[1440px] flex-col justify-between">
        {/* Hero Split Stage */}
        <div className="flex flex-1 flex-col items-center justify-between gap-12 px-6 pt-6 pb-8 lg:flex-row lg:px-16 lg:pt-4 lg:pb-6">
          {/* Left Copy & CTAs */}
          <div className="flex w-full max-w-[470px] flex-col items-start gap-[22px]">
            <h1 className="font-heading text-[34px] leading-[1.1] font-bold tracking-[-1.26px] text-foreground sm:text-[42px] sm:leading-[46px]">
              {copy.lines.map((line, index) => (
                <motion.span
                  key={`${activeRole}-${line}`}
                  initial={{ opacity: 0, y: 26, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{
                    duration: 0.526,
                    delay: index * 0.237,
                    ease: EASE_OUT_EXPO,
                  }}
                  className="block"
                >
                  {line}
                </motion.span>
              ))}
            </h1>

            <motion.p
              key={`sub-${activeRole}`}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.42, ease: EASE_OUT_EXPO }}
              className="max-w-[420px] text-[15px] leading-[24px] text-muted-foreground"
            >
              {copy.subtitle}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.54, delay: 0.58, ease: EASE_OUT_EXPO }}
              className="flex flex-wrap items-center gap-3"
            >
              <Button
                render={<Link href={copy.primaryCta.href} />}
                nativeButton={false}
                className="h-auto rounded-[4px] bg-primary px-5 py-3 text-[13px] font-semibold text-primary-foreground hover:bg-primary/90"
              >
                {copy.primaryCta.label}
              </Button>
              <Button
                variant="outline"
                render={<Link href={copy.secondaryCta.href} />}
                nativeButton={false}
                className="h-auto rounded-[4px] border-border bg-card px-5 py-3 text-[13px] font-semibold text-foreground hover:bg-muted"
              >
                {copy.secondaryCta.label}
              </Button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.46, delay: 0.72, ease: EASE_SMOOTH }}
              className="flex items-center gap-4 pt-1 text-[12px]"
              role="group"
              aria-label="Audience role context"
            >
              <button
                type="button"
                onClick={() => setActiveRole("learners")}
                className={cn(
                  "cursor-pointer transition-colors",
                  activeRole === "learners"
                    ? "font-semibold text-primary underline underline-offset-4"
                    : "font-medium text-muted-foreground hover:text-foreground",
                )}
              >
                For Learners
              </button>
              <span className="text-muted-foreground" aria-hidden="true">
                ·
              </span>
              <button
                type="button"
                onClick={() => setActiveRole("instructors")}
                className={cn(
                  "cursor-pointer transition-colors",
                  activeRole === "instructors"
                    ? "font-semibold text-primary underline underline-offset-4"
                    : "font-medium text-muted-foreground hover:text-foreground",
                )}
              >
                For Instructors
              </button>
            </motion.div>
          </div>

          {/* Right Isometric 4-Layer Learning Stack & Calibration Ruler */}
          <div className="flex w-full max-w-[720px] flex-col items-center justify-center gap-6 sm:flex-row lg:w-auto lg:justify-end lg:gap-0">
            <div className="relative aspect-[575/534] w-full max-w-[575px] shrink-0 sm:w-[440px] xl:w-[575px]">
              {/* Wireframe Prism */}
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{
                  duration: 0.8,
                  delay: 0.15,
                  ease: EASE_OUT_EXPO,
                }}
                className="absolute inset-[2.81%_13.91%_2.81%_9.57%]"
              >
                <Image
                  src="/images/landing/wireframe-prism-light.svg"
                  alt=""
                  fill
                  priority
                  className="block object-contain dark:hidden"
                />
                <Image
                  src="/images/landing/wireframe-prism-dark.svg"
                  alt=""
                  fill
                  priority
                  className="hidden object-contain dark:block"
                />
              </motion.div>

              {/* 4 Stacked Isometric Layers */}
              {PRISM_LAYERS.map((layer) => {
                const isSelected = activeLayer === layer.id;
                const isMastery = layer.id === "mastery";
                const isAssessment = layer.id === "assessment";

                return (
                  <motion.div
                    key={layer.id}
                    initial={{
                      opacity: 0,
                      y: layer.initialY,
                      scale: isMastery ? 0.95 : 1,
                    }}
                    animate={{
                      opacity: isSelected ? 1 : 0.72,
                      y: isMastery
                        ? [0, -7, 0]
                        : isAssessment
                          ? [0, -3, 0]
                          : 0,
                      scale: isMastery ? [1, 1.02, 1] : 1,
                    }}
                    transition={
                      isMastery || isAssessment
                        ? {
                            opacity: {
                              duration: 0.6,
                              delay: layer.enterDelay,
                              ease: EASE_OUT_EXPO,
                            },
                            y: {
                              duration: 3.8,
                              delay: layer.enterDelay + 0.6,
                              repeat: Number.POSITIVE_INFINITY,
                              ease: "easeInOut",
                            },
                            scale: isMastery
                              ? {
                                  duration: 3.8,
                                  delay: layer.enterDelay + 0.6,
                                  repeat: Number.POSITIVE_INFINITY,
                                  ease: "easeInOut",
                                }
                              : undefined,
                          }
                        : {
                            duration: 0.6,
                            delay: layer.enterDelay,
                            ease: EASE_OUT_EXPO,
                          }
                    }
                    className={cn(
                      "pointer-events-none absolute transition-opacity duration-300",
                      layer.insetClass,
                    )}
                  >
                    <Image
                      src={layer.lightSrc}
                      alt=""
                      fill
                      priority
                      className="block object-contain dark:hidden"
                    />
                    <Image
                      src={layer.darkSrc}
                      alt=""
                      fill
                      priority
                      className="hidden object-contain dark:block"
                    />
                  </motion.div>
                );
              })}

              {/* Leader Line */}
              <motion.div
                initial={{ opacity: 0, x: -18 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, delay: 0.92, ease: EASE_OUT_EXPO }}
                className="pointer-events-none absolute inset-[49.06%_0_49.81%_85.57%]"
              >
                <Image
                  src="/images/landing/leader-line-light.svg"
                  alt=""
                  fill
                  className="block object-contain dark:hidden"
                />
                <Image
                  src="/images/landing/leader-line-dark.svg"
                  alt=""
                  fill
                  className="hidden object-contain dark:block"
                />
              </motion.div>
            </div>

            {/* Calibration Ruler */}
            <div
              className="flex flex-wrap justify-center gap-3 sm:flex-col sm:items-start sm:gap-[46px] sm:py-7"
              role="tablist"
              aria-label="Scholarly architecture stack layers"
            >
              {RULER_ORDER.map((layerId, idx) => {
                const layer = PRISM_LAYERS.find((item) => item.id === layerId);
                if (!layer) return null;
                const isActive = activeLayer === layer.id;

                return (
                  <motion.button
                    key={layer.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveLayer(layer.id)}
                    initial={{ opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      duration: 0.38,
                      delay: 1.02 + idx * 0.07,
                      ease: EASE_SMOOTH,
                    }}
                    className="flex cursor-pointer items-center gap-3 text-left"
                  >
                    <span
                      className={cn(
                        "hidden transition-all sm:block",
                        isActive
                          ? "h-[2px] w-[14px] bg-primary"
                          : "h-px w-[8px] bg-border",
                      )}
                    />
                    {isActive ? (
                      <span className="rounded-[4px] bg-accent px-2 py-1 font-mono text-[10px] font-bold tracking-[0.6px] whitespace-nowrap text-accent-foreground">
                        {layer.label}
                      </span>
                    ) : (
                      <span className="font-mono text-[10px] font-medium tracking-[0.6px] whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground">
                        {layer.label}
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Hero Bottom Anchor Strip */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.54, delay: 0.88, ease: EASE_OUT_EXPO }}
          className="flex w-full flex-col gap-5 border-t border-border bg-background px-6 pt-[18px] pb-5 lg:flex-row lg:items-center lg:gap-7 lg:px-16"
        >
          <div className="flex flex-1 flex-col gap-2.5">
            <p className="font-mono text-[10px] font-medium tracking-[0.8px] text-muted-foreground uppercase">
              AI &amp; REAL-TIME ARCHITECTURE
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {HERO_ARCHITECTURE_CELLS.map((label) => (
                <div
                  key={label}
                  className="flex items-center justify-center rounded-[4px] border border-border bg-card px-4 py-3 text-center text-[13px] font-medium text-foreground"
                >
                  {label}
                </div>
              ))}
            </div>
          </div>

          <div
            className="hidden h-[68px] w-px shrink-0 bg-border lg:block"
            aria-hidden="true"
          />

          <div className="flex w-full flex-col gap-2.5 lg:w-[360px] lg:shrink-0">
            <p className="font-mono text-[10px] font-medium tracking-[0.8px] text-muted-foreground uppercase">
              PAYMENTS &amp; VERIFICATION
            </p>
            <div className="flex items-center justify-center rounded-[4px] border border-border bg-card px-4 py-3 text-center text-[13px] font-medium text-foreground">
              {HERO_PAYMENT_CELL}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
