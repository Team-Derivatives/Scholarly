"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import {
  getDevRoleOverride,
  getRoleDashboardUrl,
  setDevRoleOverride,
  subscribeDevRoleOverride,
} from "@/lib/authUtils";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/authProvider";
import type { UserRole } from "@/types/auth.types";

const ROLES: Array<{ value: UserRole; label: string }> = [
  { value: "ADMIN", label: "Admin" },
  { value: "INSTRUCTOR", label: "Instructor" },
  { value: "STUDENT", label: "Student" },
];

function DevRoleSwitcherInner() {
  const router = useRouter();
  const { role } = useAuth();
  const devOverride = useSyncExternalStore(
    subscribeDevRoleOverride,
    getDevRoleOverride,
    () => null,
  );

  const activeRole = devOverride ?? role ?? null;

  const handleSwitch = (nextRole: UserRole) => {
    setDevRoleOverride(nextRole);
    router.push(getRoleDashboardUrl(nextRole));
  };

  return (
    <div
      role="region"
      aria-label="Development role switcher"
      className="fixed right-4 bottom-4 z-50 flex items-center gap-1 rounded-full border border-border bg-card/95 p-1 shadow-lg backdrop-blur-xs"
    >
      <span className="rounded-full bg-warning/15 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-warning uppercase">
        DEV
      </span>

      {ROLES.map((item) => {
        const active = activeRole === item.value;
        return (
          <button
            key={item.value}
            type="button"
            aria-pressed={active}
            onClick={() => handleSwitch(item.value)}
            className={cn(
              "cursor-pointer rounded-full px-2.5 py-1 text-[11.5px] font-medium whitespace-nowrap transition-colors",
              active
                ? "bg-primary font-semibold text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {item.label}
          </button>
        );
      })}

      {devOverride ? (
        <button
          type="button"
          onClick={() => setDevRoleOverride(null)}
          title="Reset to actual session role"
          aria-label="Reset dev role override"
          className="ml-0.5 flex size-6 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
}

/**
 * shortcut: development-only floating role switcher for checking /admin, /instructor, and /student routes without re-authenticating; statically eliminated when NODE_ENV === "production".
 */
export function DevRoleSwitcher() {
  if (process.env.NODE_ENV === "production") {
    return null;
  }
  return <DevRoleSwitcherInner />;
}
