"use client";

import { Menu } from "lucide-react";
import Image from "next/image";
import { NotificationBell } from "@/components/common/NotificationBell";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTheme } from "@/providers/themeProvider";
import type { DashboardHeaderProps } from "./dashboard.types";
import { useDashboardShell } from "./DashboardShell";

export function DashboardHeader({
  title,
  badge,
  badgeVariant = "pill",
  actions,
  className,
}: DashboardHeaderProps) {
  const { openMobileNav } = useDashboardShell();
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <header
      className={cn(
        "sticky top-0 z-20 flex min-h-[68px] flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-2.5 sm:px-7",
        className,
      )}
    >
      <div className="flex items-center gap-[10px]">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={openMobileNav}
          className="lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="size-4" />
        </Button>

        <h1 className="font-heading text-[20px] font-bold leading-none tracking-[-0.02em] text-foreground">
          {title}
        </h1>

        {badge !== undefined && badge !== null && badge !== "" ? (
          <span
            className={cn(
              "inline-flex items-center font-mono font-medium leading-none",
              badgeVariant === "solid"
                ? "rounded-[6px] bg-foreground px-2 py-1 text-[10.5px] font-bold tracking-[0.02em] text-card uppercase"
                : "rounded-full border border-border bg-muted px-[9px] py-[4px] text-[11px] text-muted-foreground",
            )}
          >
            {badge}
          </span>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-[10px]">
        {actions}
        <NotificationBell />
        <button
          type="button"
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          aria-label="Toggle color theme"
          className="flex size-[38px] shrink-0 items-center justify-center rounded-[9px] border border-border bg-background transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          <Image
            src="/images/landing/theme-moon.svg"
            alt=""
            width={16}
            height={16}
            className="block size-4 dark:hidden"
          />
          <Image
            src="/images/landing/theme-sun.svg"
            alt=""
            width={16}
            height={16}
            className="hidden size-4 dark:block"
          />
        </button>
      </div>
    </header>
  );
}
