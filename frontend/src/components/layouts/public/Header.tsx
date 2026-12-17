"use client";

import { Menu, X } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import Logo from "@/asset/svg/Logo";
import { ThemeToggle } from "@/components/common";
import { Button } from "@/components/ui/button";
import { getRoleDashboardUrl } from "@/lib/authUtils";
import { useAuth } from "@/providers/authProvider";

const NAV_ITEMS = [
  { label: "Courses ▾", homeHref: "#courses", awayHref: "/courses" },
  { label: "Features ▾", homeHref: "#features", awayHref: "/#features" },
  { label: "Verify Certificate", homeHref: "#verify", awayHref: "/#verify" },
  { label: "Pricing", homeHref: "#pricing", awayHref: "/#pricing" },
  { label: "About", homeHref: "#about", awayHref: "/about-us" },
] as const;

export function Header() {
  const pathname = usePathname();
  const { isAuthenticated, role } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isHome = pathname === "/";
  const dashboardUrl = getRoleDashboardUrl(role);

  return (
    <header className="sticky top-0 z-40 h-[76px] w-full bg-background/95 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-6 py-[18px] lg:px-16"
      >
        <div className="flex items-center gap-11">
          <Link
            href="/"
            className="flex items-center gap-2.5"
            onClick={() => setMobileOpen(false)}
          >
            <Logo size={28} />
            <span className="font-heading text-[19px] font-extrabold tracking-[-0.38px] text-foreground">
              Scholarly
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 text-[13px] font-medium text-muted-foreground lg:flex"
          >
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.label}
                href={isHome ? item.homeHref : item.awayHref}
                className="whitespace-nowrap transition-colors hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-3 sm:gap-5">
          <ThemeToggle />

          {isAuthenticated ? (
            <Button
              size="sm"
              render={<Link href={dashboardUrl} />}
              nativeButton={false}
              className="hidden h-auto rounded-[4px] bg-primary px-[18px] py-[10px] text-[13px] font-semibold text-primary-foreground hover:bg-primary/90 sm:inline-flex"
            >
              Dashboard →
            </Button>
          ) : (
            <div className="hidden items-center gap-5 sm:flex">
              <Link
                href="/login"
                className="text-[13px] font-medium whitespace-nowrap text-foreground transition-colors hover:text-primary"
              >
                Log In
              </Link>
              <Button
                size="sm"
                render={<Link href="/register" />}
                nativeButton={false}
                className="h-auto rounded-[4px] bg-primary px-[18px] py-[10px] text-[13px] font-semibold text-primary-foreground hover:bg-primary/90"
              >
                Get Started →
              </Button>
            </div>
          )}

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </Button>
        </div>
      </motion.div>

      {mobileOpen ? (
        <div className="border-b border-border bg-background px-6 py-4 shadow-sm lg:hidden">
          <nav
            aria-label="Mobile navigation"
            className="flex flex-col gap-3 text-sm font-medium text-muted-foreground"
          >
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.label}
                href={isHome ? item.homeHref : item.awayHref}
                onClick={() => setMobileOpen(false)}
                className="py-1 transition-colors hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 flex flex-col gap-2 border-t border-border pt-3 sm:hidden">
              {isAuthenticated ? (
                <Button
                  render={<Link href={dashboardUrl} />}
                  nativeButton={false}
                  onClick={() => setMobileOpen(false)}
                  className="w-full rounded-[4px] bg-primary text-[13px] font-semibold text-primary-foreground"
                >
                  Dashboard →
                </Button>
              ) : (
                <>
                  <Button
                    variant="outline"
                    render={<Link href="/login" />}
                    nativeButton={false}
                    onClick={() => setMobileOpen(false)}
                    className="w-full rounded-[4px] text-[13px] font-medium"
                  >
                    Log In
                  </Button>
                  <Button
                    render={<Link href="/register" />}
                    nativeButton={false}
                    onClick={() => setMobileOpen(false)}
                    className="w-full rounded-[4px] bg-primary text-[13px] font-semibold text-primary-foreground"
                  >
                    Get Started →
                  </Button>
                </>
              )}
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
