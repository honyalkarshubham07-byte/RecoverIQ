import { Briefcase } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { RoleShell } from "@/components/role-shell";
import { EmptyState } from "@/components/ui/states";

export default async function AgentPage() {
  const profile = await requireRole("agent");

  return (
    <RoleShell
      role="agent"
      userName={profile.full_name}
      userRoleLabel="Field Agent"
    >
      <div className="flex flex-col gap-4">
        <header>
          <h1 className="text-page-heading text-foreground">Assigned cases</h1>
          <p className="text-sm text-muted-foreground">
            Your active field recovery queue.
          </p>
        </header>

        <EmptyState
          icon={Briefcase}
          message="No cases are assigned to your queue yet."
        />
      </div>
    </RoleShell>
  );
}
