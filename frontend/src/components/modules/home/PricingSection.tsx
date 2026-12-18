"use client";

import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { PRICING_TIERS } from "./home.data";

type BillingCycle = "monthly" | "annual";
type CurrencyCode = "USD" | "BDT";

export function PricingSection() {
  const [billing, setBilling] = useState<BillingCycle>("monthly");
  const [currency, setCurrency] = useState<CurrencyCode>("USD");

  const discountFactor = billing === "annual" ? 0.8 : 1;

  return (
    <section
      id="pricing"
      aria-labelledby="pricing-heading"
      className="w-full border-y border-border bg-muted"
    >
      <div className="mx-auto flex max-w-[1440px] flex-col items-center gap-9 px-6 py-16 lg:px-16 lg:py-[88px]">
        {/* Header & Toggles */}
        <div className="flex flex-col items-center gap-4 text-center">
          <h2
            id="pricing-heading"
            className="max-w-[680px] font-heading text-[30px] leading-[1.17] font-bold tracking-[-0.9px] text-foreground sm:text-[36px] sm:leading-[42px]"
          >
            Start free as a learner. Scale when you teach or run an academy.
          </h2>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <div
              role="group"
              aria-label="Billing interval"
              className="flex gap-1 rounded-[8px] border border-border bg-card p-1"
            >
              <button
                type="button"
                onClick={() => setBilling("monthly")}
                className={cn(
                  "cursor-pointer rounded-[6px] px-3 py-1.5 text-[12px] transition-colors",
                  billing === "monthly"
                    ? "bg-primary font-semibold text-primary-foreground"
                    : "font-medium text-muted-foreground hover:text-foreground",
                )}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBilling("annual")}
                className={cn(
                  "cursor-pointer rounded-[6px] px-3 py-1.5 text-[12px] transition-colors",
                  billing === "annual"
                    ? "bg-primary font-semibold text-primary-foreground"
                    : "font-medium text-muted-foreground hover:text-foreground",
                )}
              >
                Annual · Save 20%
              </button>
            </div>

            <div
              role="group"
              aria-label="Display currency"
              className="flex gap-1 rounded-[8px] border border-border bg-card p-1"
            >
              <button
                type="button"
                onClick={() => setCurrency("USD")}
                className={cn(
                  "cursor-pointer rounded-[6px] px-3 py-1.5 text-[12px] transition-colors",
                  currency === "USD"
                    ? "bg-primary font-semibold text-primary-foreground"
                    : "font-medium text-muted-foreground hover:text-foreground",
                )}
              >
                USD ($)
              </button>
              <button
                type="button"
                onClick={() => setCurrency("BDT")}
                className={cn(
                  "cursor-pointer rounded-[6px] px-3 py-1.5 text-[12px] transition-colors",
                  currency === "BDT"
                    ? "bg-primary font-semibold text-primary-foreground"
                    : "font-medium text-muted-foreground hover:text-foreground",
                )}
              >
                BDT (৳)
              </button>
            </div>
          </div>
        </div>

        {/* 3-Tier Grid */}
        <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-3">
          {PRICING_TIERS.map((tier) => {
            const usd = Math.round(tier.monthlyUsd * discountFactor);
            const bdt = Math.round(tier.monthlyBdt * discountFactor);

            const primaryPrice =
              currency === "USD"
                ? `$${usd}`
                : `৳${bdt.toLocaleString("en-US")}`;
            const secondaryNote =
              currency === "USD"
                ? `/ mo  (৳${bdt.toLocaleString("en-US")} / mo)`
                : `/ mo  ($${usd} / mo)`;

            return (
              <div
                key={tier.id}
                className={cn(
                  "flex min-h-[460px] flex-col justify-between rounded-[12px] p-7",
                  tier.featured
                    ? "border-2 border-[#99f6e4] bg-[#134e4a] text-[#f8fafc] dark:border-[#2dd4bf]"
                    : "border border-border bg-card text-foreground",
                )}
              >
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3
                      className={cn(
                        "font-heading text-[20px] font-bold",
                        tier.featured ? "text-[#f8fafc]" : "text-foreground",
                      )}
                    >
                      {tier.name}
                    </h3>
                    {tier.badge ? (
                      <span className="rounded-full bg-[#99f6e4] px-2.5 py-1 font-mono text-[10px] font-bold text-[#134e4a] dark:bg-[#2dd4bf] dark:text-[#09090b]">
                        {tier.badge}
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-end gap-2">
                    <span
                      className={cn(
                        "font-mono text-[40px] leading-none font-bold tracking-[-1.2px]",
                        tier.featured ? "text-[#f8fafc]" : "text-foreground",
                      )}
                    >
                      {primaryPrice}
                    </span>
                    <span
                      className={cn(
                        "pb-1 text-[13px] whitespace-pre",
                        tier.featured
                          ? "text-[#f8fafc]/85"
                          : "text-muted-foreground",
                      )}
                    >
                      {secondaryNote}
                    </span>
                  </div>

                  <p
                    className={cn(
                      "text-[13px] leading-[20px]",
                      tier.featured
                        ? "text-[#f8fafc]/90"
                        : "text-muted-foreground",
                    )}
                  >
                    {tier.description}
                  </p>

                  <ul
                    className={cn(
                      "space-y-2.5 pt-2 text-[13px] font-medium",
                      tier.featured ? "text-[#f8fafc]" : "text-foreground",
                    )}
                  >
                    {tier.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <span aria-hidden="true">✓</span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={tier.ctaHref}
                  className={cn(
                    "mt-8 flex w-full items-center justify-center rounded-[8px] px-4 py-3 text-[13px] transition-opacity hover:opacity-90",
                    tier.featured
                      ? "bg-[#99f6e4] font-bold text-[#134e4a] dark:bg-[#2dd4bf] dark:text-[#09090b]"
                      : "border border-border bg-background font-semibold text-foreground hover:bg-muted",
                  )}
                >
                  {tier.ctaLabel}
                </Link>
              </div>
            );
          })}
        </div>

        <p className="max-w-[715px] text-center text-[12px] font-medium text-muted-foreground">
          Supported Payment Gateways: Stripe (Visa, Mastercard, Global Cards) ·
          SSLCommerz &amp; bKash (Bangladesh Local Payments)
        </p>
      </div>
    </section>
  );
}
