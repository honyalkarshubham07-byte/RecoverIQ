import { BarChart3 } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { RoleShell } from "@/components/role-shell";
import { EmptyState } from "@/components/ui/states";

export default async function ExecutivePage() {
  const profile = await requireRole("executive");

  return (
    <RoleShell
      role="executive"
      userName={profile.full_name}
      userRoleLabel="Executive"
    >
      <div className="flex flex-col gap-4">
        <header>
          <h1 className="text-page-heading text-foreground">
            Executive summary
          </h1>
          <p className="text-sm text-muted-foreground">
            Organization-wide recovery performance.
          </p>
        </header>

        <EmptyState
          icon={BarChart3}
          message="No recovery metrics are available yet."
        />
      </div>
    </RoleShell>
  );
}
