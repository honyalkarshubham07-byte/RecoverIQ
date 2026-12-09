import Link from "next/link";
import { CalendarCheck } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/layout/page-header";
import { RoleShell } from "@/components/role-shell";
import { StatusBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { getAgentPromises, getDemoModeFlag } from "@/features/cases/queries";
import { formatDateIST, formatINR } from "@/lib/format";

export default async function AgentPromisesPage() {
  const [profile, demoMode] = await Promise.all([
    requireRole("agent"),
    getDemoModeFlag(),
  ]);

  const promises = await getAgentPromises(profile.id);

  return (
    <RoleShell
      role="agent"
      userName={profile.full_name}
      userRoleLabel="Field Agent"
      demoMode={demoMode}
    >
      <div className="flex flex-col gap-4">
        <PageHeader
          title="Promises to pay"
          description="Upcoming and resolved borrower commitments."
        />

        {promises.length === 0 ? (
          <EmptyState
            icon={CalendarCheck}
            message="No promises to pay recorded yet."
          />
        ) : (
          <div className="flex flex-col gap-2.5">
            {promises.map((p) => (
              <Link key={p.id} href={`/agent/cases/${p.case_id}`}>
                <Card className="flex items-center justify-between gap-3 transition-colors duration-150 hover:border-primary/40">
                  <div>
                    <p className="text-base font-bold tabular-nums">
                      {formatINR(p.promised_amount)}
                    </p>
                    <p className="text-caption text-muted-foreground">
                      Due {formatDateIST(p.promised_date)}
                    </p>
                  </div>
                  <StatusBadge
                    tone={
                      p.status === "kept"
                        ? "paid"
                        : p.status === "broken"
                          ? "risk-critical"
                          : "risk-medium"
                    }
                    label={p.status}
                  />
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </RoleShell>
  );
}
