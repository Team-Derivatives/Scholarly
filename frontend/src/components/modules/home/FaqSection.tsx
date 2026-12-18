"use client";

import { useState } from "react";
import { FAQ_ITEMS } from "./home.data";

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      aria-labelledby="faq-heading"
      className="w-full border-t border-border bg-background"
    >
      <div className="mx-auto flex max-w-[1440px] flex-col items-center gap-9 px-6 py-16 lg:px-16 lg:py-[88px]">
        <h2
          id="faq-heading"
          className="text-center font-heading text-[30px] leading-[1.17] font-bold tracking-[-0.9px] text-foreground sm:text-[36px]"
        >
          Answers to common questions.
        </h2>

        <div className="w-full max-w-[860px] border-t border-border">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.question} className="border-b border-border py-5">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 text-left"
                >
                  <span className="font-heading text-[16px] leading-[1.4] font-semibold text-foreground">
                    {item.question}
                  </span>
                  <span
                    aria-hidden="true"
                    className="shrink-0 font-mono text-[18px] font-bold text-primary"
                  >
                    {isOpen ? "−" : "+"}
                  </span>
                </button>

                {isOpen ? (
                  <p className="mt-2.5 max-w-[820px] text-[14px] leading-[22px] text-muted-foreground">
                    {item.answer}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
