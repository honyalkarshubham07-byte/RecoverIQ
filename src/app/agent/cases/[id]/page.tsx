import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/layout/page-header";
import { RoleShell } from "@/components/role-shell";
import { Button } from "@/components/ui/button";
import { CaseDetailTabs } from "@/features/cases/components/case-detail-tabs";
import { getCaseDetail, getDemoModeFlag } from "@/features/cases/queries";
import { CaseActionSheets } from "@/features/field-activity/components/case-action-sheets";
import { formatMaskedValue } from "@/lib/format";

interface AgentCaseDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function AgentCaseDetailPage({
  params,
}: AgentCaseDetailPageProps) {
  const [{ id }, profile, demoMode] = await Promise.all([
    params,
    requireRole("agent"),
    getDemoModeFlag(),
  ]);

  const detail = await getCaseDetail(id, true);
  if (!detail) {
    notFound();
  }

  const isAnonymised = detail.borrowerPii?.full_name === "Anonymised";
  const displayName = isAnonymised
    ? "Anonymised (retention policy)"
    : detail.borrowerPii?.full_name ??
      formatMaskedValue(detail.worklist.masked_name);

  return (
    <RoleShell
      role="agent"
      userName={profile.full_name}
      userRoleLabel="Field Agent"
      demoMode={demoMode}
    >
      <div className="flex flex-col gap-4">
        <div>
          <Button asChild variant="ghost" size="sm" className="-ml-2">
            <Link href="/agent">
              <ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Back to cases</span>
            </Link>
          </Button>
        </div>

        <PageHeader
          title={displayName}
          description={`Account ${formatMaskedValue(detail.worklist.account_masked)}`}
        />

        <CaseActionSheets
          caseId={detail.caseRow.id}
          agentId={profile.id}
          status={detail.caseRow.status}
          amountRemaining={detail.worklist.amount_remaining ?? 0}
          overdueAmount={detail.worklist.overdue_amount ?? 0}
          contactsToday={detail.worklist.contacts_today ?? 0}
          contactCap={detail.worklist.contact_cap ?? 3}
          preferredLanguage={detail.worklist.preferred_language ?? "en"}
        />

        <CaseDetailTabs data={detail} />
      </div>
    </RoleShell>
  );
}
