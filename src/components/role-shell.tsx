"use client";

import * as React from "react";
import {
  BarChart3,
  Briefcase,
  ClipboardList,
  LayoutDashboard,
  MapPin,
  Users,
} from "lucide-react";
import { signOut } from "@/app/login/actions";
import { AppShell, type NavItem } from "@/components/ui/app-shell";

type ShellRole = "agent" | "manager" | "executive";

const NAV_BY_ROLE: Record<ShellRole, NavItem[]> = {
  agent: [
    { href: "/agent", label: "Cases", icon: Briefcase },
    { href: "/agent#visits", label: "Visits", icon: MapPin },
    { href: "/agent#promises", label: "Promises", icon: ClipboardList },
  ],
  manager: [
    { href: "/manager", label: "Portfolio", icon: LayoutDashboard },
    { href: "/manager#team", label: "Team", icon: Users },
    { href: "/manager#escalations", label: "Escalations", icon: ClipboardList },
  ],
  executive: [
    { href: "/executive", label: "Overview", icon: BarChart3 },
    { href: "/executive#branches", label: "Branches", icon: LayoutDashboard },
    { href: "/executive#compliance", label: "Compliance", icon: ClipboardList },
  ],
};

export interface RoleShellProps {
  role: ShellRole;
  userName: string;
  userRoleLabel: string;
  children: React.ReactNode;
}

export function RoleShell({
  role,
  userName,
  userRoleLabel,
  children,
}: RoleShellProps) {
  const [, startTransition] = React.useTransition();

  const handleSignOut = React.useCallback(() => {
    startTransition(() => {
      void signOut();
    });
  }, []);

  return (
    <AppShell
      navItems={NAV_BY_ROLE[role]}
      userName={userName}
      userRoleLabel={userRoleLabel}
      onSignOut={handleSignOut}
    >
      {children}
    </AppShell>
  );
}
