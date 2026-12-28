"use client";

import { ChevronDown, LogOut, Menu, Monitor, Settings, X } from "lucide-react";
import { motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import Logo from "@/asset/svg/Logo";
import { ThemeToggle } from "@/components/common";
import { NotificationBell } from "@/components/common/NotificationBell";
import { getCategoryCourseCount } from "@/components/modules/courses/course.utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePublicCategories } from "@/hooks/courses.hooks";
import { getInitials } from "@/lib/adminUtils";
import { getRoleDashboardUrl } from "@/lib/authUtils";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/authProvider";
import type { UserRole } from "@/types/auth.types";

const NAV_ITEMS = [
  { label: "Features", homeHref: "#features", awayHref: "/#features" },
  { label: "Verify Certificate", homeHref: "#verify", awayHref: "/#verify" },
  { label: "Pricing", homeHref: "#pricing", awayHref: "/#pricing" },
  { label: "About", homeHref: "#about", awayHref: "/about-us" },
] as const;

const ROLE_BADGE_CONFIG: Record<
  UserRole,
  { label: string; className: string }
> = {
  ADMIN: {
    label: "Admin",
    className: "bg-accent text-accent-foreground",
  },
  INSTRUCTOR: {
    label: "Instructor",
    className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  },
  STUDENT: {
    label: "Student",
    className: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  },
};

export function Header() {
  const pathname = usePathname();
  const { isAuthenticated, role, user, logout, logoutPending } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const categoriesQuery = usePublicCategories();
  const categories = useMemo(
    () => categoriesQuery.data?.data ?? [],
    [categoriesQuery.data],
  );
  const totalCourses = useMemo(
    () => categories.reduce((sum, cat) => sum + getCategoryCourseCount(cat), 0),
    [categories],
  );

  const isHome = pathname === "/";
  const isCoursesActive = pathname.startsWith("/courses");
  const dashboardUrl = getRoleDashboardUrl(role);
  const settingsUrl = `${dashboardUrl}/settings`;
  const sessionsUrl = `${dashboardUrl}/sessions`;
  const roleBadge = role ? ROLE_BADGE_CONFIG[role] : null;
  const displayName = user?.name || roleBadge?.label || "Account";

  const handlePublicLogout = () => {
    setMobileOpen(false);
    logout({ redirectTo: null });
  };

  return (
    <header className="sticky top-0 z-40 h-[76px] w-full border-b border-border/60 bg-background/95 backdrop-blur-xs">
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
            <DropdownMenu>
              <DropdownMenuTrigger
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1 whitespace-nowrap outline-none transition-colors hover:text-foreground",
                  isCoursesActive && "font-semibold text-primary",
                )}
              >
                <span>Courses</span>
                <ChevronDown className="size-3.5" aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" sideOffset={10} className="w-64 p-1.5">
                <DropdownMenuItem
                  render={<Link href="/courses" />}
                  className="flex cursor-pointer items-center justify-between px-2.5 py-2 font-medium"
                >
                  <span>All Courses</span>
                  {totalCourses > 0 ? (
                    <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      {totalCourses}
                    </span>
                  ) : null}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="px-2.5 py-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                    Categories
                  </DropdownMenuLabel>
                  {categoriesQuery.isLoading ? (
                    <p className="px-2.5 py-2 text-[12.5px] text-muted-foreground">
                      Loading categories...
                    </p>
                  ) : categories.length === 0 ? (
                    <p className="px-2.5 py-2 text-[12.5px] text-muted-foreground">
                      No categories available
                    </p>
                  ) : (
                    categories.map((cat) => (
                      <DropdownMenuItem
                        key={cat.id}
                        render={<Link href={`/courses?categoryId=${cat.id}`} />}
                        className="flex cursor-pointer items-center justify-between gap-2 px-2.5 py-2"
                      >
                        <span className="truncate">{cat.name}</span>
                        <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                          {getCategoryCourseCount(cat)}
                        </span>
                      </DropdownMenuItem>
                    ))
                  )}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>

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
            <>
              <NotificationBell />
              <Button
                size="sm"
                render={<Link href={dashboardUrl} />}
                nativeButton={false}
                className="hidden h-auto rounded-[4px] bg-primary px-[18px] py-[10px] text-[13px] font-semibold text-primary-foreground hover:bg-primary/90 sm:inline-flex"
              >
                Dashboard →
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label="Open account menu"
                  className="hidden cursor-pointer items-center gap-1.5 rounded-full border border-border/80 bg-card p-1 pr-2 transition-colors outline-none hover:border-primary/40 hover:bg-muted/60 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 sm:inline-flex"
                >
                  {user?.image ? (
                    <Image
                      src={user.image}
                      alt={displayName}
                      width={32}
                      height={32}
                      unoptimized
                      className="size-8 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent font-heading text-[11.5px] font-bold text-accent-foreground">
                      {getInitials(user?.name)}
                    </span>
                  )}
                  <ChevronDown
                    className="size-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  sideOffset={10}
                  className="w-60 p-1.5"
                >
                  <div className="px-2.5 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-[13px] font-semibold text-foreground">
                        {displayName}
                      </p>
                      {roleBadge ? (
                        <span
                          className={cn(
                            "shrink-0 rounded-[6px] px-[7px] py-[3px] font-mono text-[10px] leading-none font-bold",
                            roleBadge.className,
                          )}
                        >
                          {roleBadge.label}
                        </span>
                      ) : null}
                    </div>
                    {user?.email ? (
                      <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                        {user.email}
                      </p>
                    ) : null}
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    render={<Link href={settingsUrl} />}
                    className="cursor-pointer gap-2 px-2.5 py-2"
                  >
                    <Settings className="size-4" />
                    <span>Profile &amp; Settings</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    render={<Link href={sessionsUrl} />}
                    className="cursor-pointer gap-2 px-2.5 py-2"
                  >
                    <Monitor className="size-4" />
                    <span>Active Sessions</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    disabled={logoutPending}
                    onClick={handlePublicLogout}
                    className="cursor-pointer gap-2 px-2.5 py-2"
                  >
                    <LogOut className="size-4" />
                    <span>{logoutPending ? "Signing out..." : "Sign Out"}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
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
            <div className="flex flex-col gap-2">
              <Link
                href="/courses"
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "py-1 transition-colors hover:text-foreground",
                  isCoursesActive && "font-semibold text-primary",
                )}
              >
                All Courses
              </Link>
              {categories.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 pb-1">
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/courses?categoryId=${cat.id}`}
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-[12px] font-medium text-foreground transition-colors hover:border-primary/40"
                    >
                      <span>{cat.name}</span>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {getCategoryCourseCount(cat)}
                      </span>
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>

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
                <>
                  <div className="flex items-center gap-2.5 rounded-[8px] border border-border bg-card p-2.5">
                    {user?.image ? (
                      <Image
                        src={user.image}
                        alt={displayName}
                        width={36}
                        height={36}
                        unoptimized
                        className="size-9 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent font-heading text-[12px] font-bold text-accent-foreground">
                        {getInitials(user?.name)}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-[13px] font-semibold text-foreground">
                          {displayName}
                        </p>
                        {roleBadge ? (
                          <span
                            className={cn(
                              "shrink-0 rounded-[6px] px-[7px] py-[3px] font-mono text-[10px] leading-none font-bold",
                              roleBadge.className,
                            )}
                          >
                            {roleBadge.label}
                          </span>
                        ) : null}
                      </div>
                      {user?.email ? (
                        <p className="truncate text-[11.5px] text-muted-foreground">
                          {user.email}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <Button
                    render={<Link href={dashboardUrl} />}
                    nativeButton={false}
                    onClick={() => setMobileOpen(false)}
                    className="w-full rounded-[4px] bg-primary text-[13px] font-semibold text-primary-foreground"
                  >
                    Dashboard →
                  </Button>
                  <Link
                    href={settingsUrl}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 rounded-[6px] px-2 py-1.5 text-[13px] font-medium text-foreground transition-colors hover:bg-muted"
                  >
                    <Settings className="size-4 text-muted-foreground" />
                    <span>Profile &amp; Settings</span>
                  </Link>
                  <Link
                    href={sessionsUrl}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 rounded-[6px] px-2 py-1.5 text-[13px] font-medium text-foreground transition-colors hover:bg-muted"
                  >
                    <Monitor className="size-4 text-muted-foreground" />
                    <span>Active Sessions</span>
                  </Link>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={logoutPending}
                    onClick={handlePublicLogout}
                    className="w-full gap-2 rounded-[4px] border-destructive/30 text-[13px] font-medium text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <LogOut className="size-4" />
                    <span>{logoutPending ? "Signing out..." : "Sign Out"}</span>
                  </Button>
                </>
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
