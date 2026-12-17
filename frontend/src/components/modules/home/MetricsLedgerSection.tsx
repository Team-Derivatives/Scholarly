"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { PLATFORM_METRICS } from "./home.data";

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function MetricsLedgerSection() {
  return (
    <section
      aria-label="Platform impact metrics"
      className="w-full border-y border-border bg-muted"
    >
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-8 px-6 py-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0 lg:px-16 lg:py-[56px]">
        {PLATFORM_METRICS.map((metric, idx) => (
          <motion.div
            key={metric.label}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{
              duration: 0.56,
              delay: idx * 0.08,
              ease: EASE_OUT_EXPO,
            }}
            className={cn(
              "flex flex-col gap-2",
              idx === 0 && "lg:pr-7",
              idx > 0 && idx < 3 && "lg:border-l lg:border-border lg:px-7",
              idx === 3 && "lg:border-l lg:border-border lg:pl-7",
            )}
          >
            <p className="font-mono text-[34px] leading-none font-bold tracking-[-1.2px] text-primary lg:text-[40px]">
              {metric.value}
            </p>
            <p className="font-heading text-[16px] font-semibold text-foreground">
              {metric.label}
            </p>
            <p className="max-w-[260px] text-[13px] leading-[20px] text-muted-foreground">
              {metric.description}
            </p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
