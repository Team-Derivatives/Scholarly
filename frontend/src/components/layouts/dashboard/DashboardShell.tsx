"use client";

import { useState } from "react";
import { RoleGuard } from "@/components/common";
import type { DashboardShellProps } from "./dashboard.types";
import { DashboardHeader } from "./DashboardHeader";
import { DashboardSidebar } from "./DashboardSidebar";

export function DashboardShell({
  userRole,
  roleTitle,
  roleBadge,
  roleBadgeClassName,
  footerNote,
  footerSecurityText,
  navGroups,
  children,
}: DashboardShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <RoleGuard allowedRoles={[userRole]}>
      <div className="flex min-h-screen w-full bg-background">
        <DashboardSidebar
          roleTitle={roleTitle}
          roleBadge={roleBadge}
          roleBadgeClassName={roleBadgeClassName}
          footerNote={footerNote}
          footerSecurityText={footerSecurityText}
          navGroups={navGroups}
          mobileOpen={mobileOpen}
          onMobileClose={() => setMobileOpen(false)}
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <DashboardHeader
            roleTitle={roleTitle}
            onMenuClick={() => setMobileOpen(true)}
          />
          <main className="flex-1 p-4 sm:p-6">{children}</main>
        </div>
      </div>
    </RoleGuard>
  );
}
