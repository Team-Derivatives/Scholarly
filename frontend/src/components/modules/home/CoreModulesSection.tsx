import { cn } from "@/lib/utils";
import { CORE_MODULES } from "./home.data";

export function CoreModulesSection() {
  return (
    <section
      aria-labelledby="core-modules-heading"
      className="w-full bg-background"
    >
      <div className="mx-auto flex max-w-[1440px] flex-col items-start gap-12 px-6 py-16 lg:flex-row lg:gap-16 lg:px-16 lg:py-[88px]">
        {/* Left Editorial Thesis */}
        <div className="flex w-full shrink-0 flex-col gap-4 lg:sticky lg:top-[108px] lg:w-[390px]">
          <h2
            id="core-modules-heading"
            className="font-heading text-[30px] leading-[1.17] font-bold tracking-[-0.9px] text-foreground sm:text-[36px] sm:leading-[42px]"
          >
            Four tightly integrated modules. Zero tool sprawl.
          </h2>
          <p className="text-[15px] leading-[24px] text-muted-foreground">
            Replace disconnected video hosts, spreadsheets, payment forms, and
            external quiz apps with one TypeScript-powered LMS.
          </p>
        </div>

        {/* Right Hairline Rows */}
        <div className="flex w-full flex-1 flex-col">
          {CORE_MODULES.map((mod, idx) => (
            <div
              key={mod.title}
              className={cn(
                "flex flex-col gap-2 border-b border-border",
                idx === 0 ? "pb-6" : "py-6",
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-heading text-[18px] font-bold text-foreground">
                  {mod.title}
                </h3>
                <span className="font-mono text-[11px] font-medium tracking-[0.66px] text-muted-foreground">
                  {mod.tag}
                </span>
              </div>
              <p className="text-[13px] text-muted-foreground line-through">
                {mod.legacyGap}
              </p>
              <p className="max-w-[800px] text-[14px] leading-[22px] font-medium text-primary">
                {mod.solution}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
