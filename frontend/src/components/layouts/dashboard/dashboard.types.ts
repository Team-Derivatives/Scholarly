import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { UserRole } from "@/types/auth.types";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  isActive?: (pathname: string) => boolean;
}

export interface RoleDashboardConfig {
  badge: string;
  badgeClassName?: string;
  homeHref: string;
  primaryNav: NavItem[];
  secondaryNav?: NavItem[];
}

export interface DashboardShellProps {
  userRole: UserRole;
  children: ReactNode;
}

export interface DashboardHeaderProps {
  title: string;
  badge?: string | number;
  badgeVariant?: "pill" | "solid";
  actions?: ReactNode;
  className?: string;
}
