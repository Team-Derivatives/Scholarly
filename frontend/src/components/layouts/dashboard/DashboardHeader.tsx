"use client";

import { Menu } from "lucide-react";
import { ThemeToggle, UserAvatar } from "@/components/common";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/providers/authProvider";

interface DashboardHeaderProps {
  roleTitle: string;
  onMenuClick: () => void;
}

export function DashboardHeader({
  roleTitle,
  onMenuClick,
}: DashboardHeaderProps) {
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur-xs sm:px-6">
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onMenuClick}
          className="lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="size-4" />
        </Button>
        <span className="text-sm font-semibold text-foreground">
          {roleTitle}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <ThemeToggle />
        <div className="flex items-center gap-2.5">
          <UserAvatar name={user?.name} image={user?.image} size="sm" />
          <div className="hidden flex-col text-left sm:flex">
            <span className="text-xs font-medium text-foreground">
              {user?.name || "User"}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {user?.email || ""}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
