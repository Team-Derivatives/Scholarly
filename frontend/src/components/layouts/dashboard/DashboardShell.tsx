"use client";

import { createContext, useContext, useState } from "react";
import { RoleGuard } from "@/components/common";
import type { DashboardShellProps } from "./dashboard.types";
import { DashboardSidebar } from "./DashboardSidebar";

const DashboardShellContext = createContext({
  openMobileNav: () => {},
});

export function useDashboardShell() {
  return useContext(DashboardShellContext);
}

export function DashboardShell({ userRole, children }: DashboardShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <RoleGuard allowedRoles={[userRole]}>
      <DashboardShellContext.Provider
        value={{ openMobileNav: () => setMobileOpen(true) }}
      >
        <div className="flex min-h-screen w-full bg-card">
          <DashboardSidebar
            userRole={userRole}
            mobileOpen={mobileOpen}
            onMobileClose={() => setMobileOpen(false)}
          />
          <div className="flex min-h-screen min-w-0 flex-1 flex-col bg-card">
            {children}
          </div>
        </div>
      </DashboardShellContext.Provider>
    </RoleGuard>
  );
}
