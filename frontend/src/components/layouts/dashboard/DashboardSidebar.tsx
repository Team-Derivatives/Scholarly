"use client";

import {
  Award,
  BookOpen,
  CalendarCheck,
  ClipboardCheck,
  CreditCard,
  GraduationCap,
  LayoutGrid,
  LogOut,
  Monitor,
  Settings,
  Sparkles,
  Tag,
  Users,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "@/asset/svg/Logo";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getInitials } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/authProvider";
import type { UserRole } from "@/types/auth.types";
import type { NavItem, RoleDashboardConfig } from "./dashboard.types";

const ROLE_DASHBOARD_CONFIG: Record<UserRole, RoleDashboardConfig> = {
  ADMIN: {
    badge: "Admin",
    homeHref: "/admin",
    primaryNav: [
      {
        label: "Overview",
        href: "/admin",
        icon: LayoutGrid,
        isActive: (path) => path === "/admin",
      },
      {
        label: "Users",
        href: "/admin/users",
        icon: Users,
        isActive: (path) => path.startsWith("/admin/users"),
      },
      {
        label: "Categories",
        href: "/admin/categories",
        icon: Tag,
        isActive: (path) => path.startsWith("/admin/categories"),
      },
      {
        label: "Courses",
        href: "/admin/courses",
        icon: BookOpen,
        isActive: (path) => path.startsWith("/admin/courses"),
      },
      {
        label: "Orders & Refunds",
        href: "/admin/orders",
        icon: CreditCard,
        isActive: (path) => path.startsWith("/admin/orders"),
      },
    ],
    secondaryNav: [
      {
        label: "Active Sessions",
        href: "/admin/sessions",
        icon: Monitor,
        isActive: (path) => path.startsWith("/admin/sessions"),
      },
      {
        label: "Profile & Settings",
        href: "/admin/settings",
        icon: Settings,
        isActive: (path) => path.startsWith("/admin/settings"),
      },
    ],
  },
  INSTRUCTOR: {
    badge: "Instructor",
    badgeClassName:
      "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    homeHref: "/instructor",
    primaryNav: [
      {
        label: "Overview",
        href: "/instructor",
        icon: LayoutGrid,
        isActive: (path) => path === "/instructor",
      },
      {
        label: "My Courses",
        href: "/instructor/courses",
        icon: BookOpen,
        isActive: (path) => path.startsWith("/instructor/courses"),
      },
      {
        label: "Grading Queue",
        href: "/instructor/grading",
        icon: ClipboardCheck,
        isActive: (path) => path.startsWith("/instructor/grading"),
      },
      {
        label: "Attendance",
        href: "/instructor/attendance",
        icon: CalendarCheck,
        isActive: (path) => path.startsWith("/instructor/attendance"),
      },
      {
        label: "Students",
        href: "/instructor/students",
        icon: Users,
        isActive: (path) => path.startsWith("/instructor/students"),
      },
    ],
    secondaryNav: [
      {
        label: "Active Sessions",
        href: "/instructor/sessions",
        icon: Monitor,
        isActive: (path) => path.startsWith("/instructor/sessions"),
      },
      {
        label: "Profile & Settings",
        href: "/instructor/settings",
        icon: Settings,
        isActive: (path) => path.startsWith("/instructor/settings"),
      },
    ],
  },
  STUDENT: {
    badge: "Student",
    badgeClassName: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
    homeHref: "/student",
    primaryNav: [
      {
        label: "Overview",
        href: "/student",
        icon: LayoutGrid,
        isActive: (path) => path === "/student",
      },
      {
        label: "My Courses",
        href: "/student/courses",
        icon: BookOpen,
        isActive: (path) => path.startsWith("/student/courses"),
      },
      {
        label: "Grades",
        href: "/student/grades",
        icon: GraduationCap,
        isActive: (path) => path.startsWith("/student/grades"),
      },
      {
        label: "Attendance",
        href: "/student/attendance",
        icon: CalendarCheck,
        isActive: (path) => path.startsWith("/student/attendance"),
      },
      {
        label: "Certificates",
        href: "/student/certificates",
        icon: Award,
        isActive: (path) => path.startsWith("/student/certificates"),
      },
      {
        label: "Orders",
        href: "/student/orders",
        icon: CreditCard,
        isActive: (path) => path.startsWith("/student/orders"),
      },
      {
        label: "AI Insights",
        href: "/student/insights",
        icon: Sparkles,
        isActive: (path) => path.startsWith("/student/insights"),
      },
    ],
    secondaryNav: [
      {
        label: "Active Sessions",
        href: "/student/sessions",
        icon: Monitor,
        isActive: (path) => path.startsWith("/student/sessions"),
      },
      {
        label: "Profile & Settings",
        href: "/student/settings",
        icon: Settings,
        isActive: (path) => path.startsWith("/student/settings"),
      },
    ],
  },
};

interface DashboardSidebarProps {
  userRole: UserRole;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

export function DashboardSidebar({
  userRole,
  mobileOpen = false,
  onMobileClose,
}: DashboardSidebarProps) {
  const pathname = usePathname();
  const { user, logout, logoutPending } = useAuth();
  const config = ROLE_DASHBOARD_CONFIG[userRole];

  const renderNavItem = (item: NavItem) => {
    const active = item.isActive
      ? item.isActive(pathname)
      : pathname === item.href;
    const Icon = item.icon;

    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onMobileClose}
        className={cn(
          "flex h-9 items-center gap-[10px] rounded-[8px] px-[11px] text-[13.5px] transition-colors",
          active
            ? "bg-muted font-semibold text-foreground"
            : "font-medium text-muted-foreground hover:bg-muted/60 hover:text-foreground",
        )}
      >
        <Icon
          className={cn(
            "size-4 shrink-0",
            active ? "text-primary" : "text-muted-foreground",
          )}
          strokeWidth={active ? 2 : 1.75}
        />
        <span className="truncate">{item.label}</span>
      </Link>
    );
  };

  const sidebarContent = (
    <div className="flex h-full w-[248px] flex-col bg-background text-foreground">
      <div className="flex h-[68px] shrink-0 items-center justify-between border-b border-border px-[18px]">
        <Link
          href={config.homeHref}
          onClick={onMobileClose}
          className="flex items-center gap-[10px]"
        >
          <Logo size={26} />
          <span className="font-heading text-[16px] font-bold tracking-[-0.02em] text-foreground">
            Scholarly
          </span>
          <span
            className={cn(
              "rounded-[6px] bg-accent px-[7px] py-[3px] font-mono text-[10px] font-bold leading-none text-accent-foreground",
              config.badgeClassName,
            )}
          >
            {config.badge}
          </span>
        </Link>

        {onMobileClose ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onMobileClose}
            className="lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="size-4" />
          </Button>
        ) : null}
      </div>

      <nav className="flex-1 space-y-[3px] overflow-y-auto px-[12px] pt-[14px] pb-4">
        {config.primaryNav.map(renderNavItem)}

        {config.secondaryNav && config.secondaryNav.length > 0 ? (
          <>
            <div className="px-[10px] py-[7px]">
              <div className="h-px w-full bg-border" />
            </div>
            {config.secondaryNav.map(renderNavItem)}
          </>
        ) : null}
      </nav>

      <div className="shrink-0 border-t border-border p-[14px]">
        <DropdownMenu>
          <DropdownMenuTrigger className="flex w-full items-center gap-[10px] rounded-[10px] border border-border bg-card p-[9px] text-left transition-colors outline-none hover:border-primary/40 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30">
            {user?.image ? (
              <Image
                src={user.image}
                alt={user.name || config.badge}
                width={30}
                height={30}
                unoptimized
                className="size-[30px] shrink-0 rounded-full object-cover"
              />
            ) : (
              <span className="flex size-[30px] shrink-0 items-center justify-center rounded-full bg-accent font-heading text-[11.5px] font-bold text-accent-foreground">
                {getInitials(user?.name)}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12.5px] font-semibold leading-tight text-foreground">
                {user?.name || config.badge}
              </p>
              <p className="truncate text-[11px] leading-tight text-muted-foreground">
                {user?.email || ""}
              </p>
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side="top"
            align="start"
            sideOffset={8}
            className="w-[220px]"
          >
            {config.secondaryNav && config.secondaryNav.length > 0 ? (
              <>
                {config.secondaryNav.map((item) => {
                  const Icon = item.icon;
                  return (
                    <DropdownMenuItem
                      key={item.href}
                      render={<Link href={item.href} onClick={onMobileClose} />}
                    >
                      <Icon className="size-4" />
                      <span>{item.label}</span>
                    </DropdownMenuItem>
                  );
                })}
                <DropdownMenuSeparator />
              </>
            ) : null}
            <DropdownMenuItem
              variant="destructive"
              disabled={logoutPending}
              onClick={() => logout()}
            >
              <LogOut className="size-4" />
              <span>{logoutPending ? "Signing out..." : "Sign Out"}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-[248px] shrink-0 border-r border-border lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close sidebar overlay"
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={onMobileClose}
          />
          <aside className="relative z-10 h-full w-[248px] max-w-[85vw] border-r border-border bg-background shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      ) : null}
    </>
  );
}
