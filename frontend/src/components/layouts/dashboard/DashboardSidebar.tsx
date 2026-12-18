"use client";

import { LogOut, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "@/asset/svg/Logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/authProvider";
import type { NavGroup } from "./dashboard.types";

interface DashboardSidebarProps {
  roleTitle: string;
  roleBadge?: string;
  roleBadgeClassName?: string;
  footerNote?: string;
  footerSecurityText?: string;
  navGroups: NavGroup[];
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

export function DashboardSidebar({
  roleTitle,
  roleBadge,
  roleBadgeClassName,
  footerNote,
  footerSecurityText,
  navGroups,
  mobileOpen = false,
  onMobileClose,
}: DashboardSidebarProps) {
  const pathname = usePathname();
  const { logout, logoutPending } = useAuth();

  const content = (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-4">
        <Link
          href="/"
          className="flex items-center gap-2.5"
          onClick={onMobileClose}
        >
          <Logo size={30} />
          <div className="flex flex-col">
            <span className="text-sm font-bold tracking-tight">Scholarly</span>
            <span className="text-[11px] text-muted-foreground">
              {roleTitle}
            </span>
          </div>
        </Link>
        {onMobileClose ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onMobileClose}
            className="lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="size-4" />
          </Button>
        ) : null}
      </div>

      {roleBadge ? (
        <div className="px-4 pt-4">
          <Badge
            variant="outline"
            className={cn("text-[11px] font-medium", roleBadgeClassName)}
          >
            {roleBadge}
          </Badge>
        </div>
      ) : null}

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
        {navGroups.map((group) => (
          <div key={group.title} className="space-y-1.5">
            <p className="px-2.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              {group.title}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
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
                      "flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                      active
                        ? "bg-sidebar-accent text-sidebar-accent-foreground"
                        : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
                    )}
                  >
                    <Icon className="size-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="space-y-3 border-t border-sidebar-border p-4">
        {footerNote ? (
          <div className="space-y-0.5">
            <p className="text-xs font-medium text-foreground">{footerNote}</p>
            {footerSecurityText ? (
              <p className="text-[11px] text-muted-foreground">
                {footerSecurityText}
              </p>
            ) : null}
          </div>
        ) : null}

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => logout()}
          disabled={logoutPending}
          className="w-full justify-start gap-2 text-muted-foreground hover:text-destructive"
        >
          <LogOut className="size-4" />
          <span>{logoutPending ? "Signing out..." : "Sign Out"}</span>
        </Button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r border-sidebar-border lg:block">
        <div className="sticky top-0 h-screen">{content}</div>
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={onMobileClose}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] border-r border-sidebar-border bg-sidebar shadow-xl">
            {content}
          </aside>
        </div>
      ) : null}
    </>
  );
}
