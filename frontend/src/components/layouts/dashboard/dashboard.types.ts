import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { UserRole } from "@/types/auth.types";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  isActive?: (pathname: string) => boolean;
  description?: string;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export interface DashboardShellProps {
  userRole: UserRole;
  roleTitle: string;
  roleBadge?: string;
  roleBadgeClassName?: string;
  footerNote?: string;
  footerSecurityText?: string;
  navGroups: NavGroup[];
  children: ReactNode;
}
