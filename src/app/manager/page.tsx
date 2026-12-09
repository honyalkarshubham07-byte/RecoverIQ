import { LayoutDashboard } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { RoleShell } from "@/components/role-shell";
import { EmptyState } from "@/components/ui/states";

export default async function ManagerPage() {
  const profile = await requireRole("l1_manager", "l2_manager");
  const roleLabel =
    profile.role === "l2_manager" ? "L2 Manager" : "L1 Manager";

  return (
    <RoleShell
      role={profile.role === "l2_manager" ? "l2_manager" : "l1_manager"}
      userName={profile.full_name}
      userRoleLabel={roleLabel}
    >
      <div className="flex flex-col gap-4">
        <header>
          <h1 className="text-page-heading text-foreground">
            Portfolio queue
          </h1>
          <p className="text-sm text-muted-foreground">
            Branch and team recovery oversight.
          </p>
        </header>

        <EmptyState
          icon={LayoutDashboard}
          message="No portfolio accounts are loaded yet."
        />
      </div>
    </RoleShell>
  );
}
