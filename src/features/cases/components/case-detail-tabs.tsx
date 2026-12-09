"use client";

import * as React from "react";
import {
  BellOff,
  CalendarCheck,
  CheckCircle2,
  FileText,
  History,
  MapPin,
  Phone,
  Receipt,
  ShieldAlert,
} from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  formatDateIST,
  formatDateTimeIST,
  formatDurationSeconds,
  formatINR,
  formatMaskedValue,
  getDayKeyIST,
} from "@/lib/format";
import {
  getCaseStatusMeta,
  getNextActionLabel,
  getNudgeBlockedReasonLabel,
  getRiskBadgeMeta,
} from "@/lib/ui/status-maps";
import type { CaseDetailData, RiskReasonItem } from "../types";

const EVENT_LABELS: Record<string, string> = {
  case_created: "Case created",
  risk_scored: "Risk score updated",
  allocated: "Case allocated",
  reassigned: "Case reassigned",
  visit_logged: "Field visit logged",
  call_logged: "Call logged",
  note_added: "Note added",
  promise_created: "Promise to pay recorded",
  promise_kept: "Promise kept",
  promise_broken: "Promise broken",
  dispute_raised: "Dispute raised",
  dispute_resolved: "Dispute resolved",
  dispute_rejected: "Dispute rejected",
  payment_confirmed: "Payment confirmed",
  payment_failed: "Payment failed",
  payment_amount_mismatch: "Payment amount mismatch",
  nudge_sent: "Nudge sent",
  nudge_blocked: "Nudge blocked",
  nudge_failed: "Nudge failed",
};

interface CaseDetailTabsProps {
  data: CaseDetailData;
}

export function CaseDetailTabs({ data }: CaseDetailTabsProps) {
  const {
    worklist,
    riskScore,
    events,
    notes,
    visits,
    callLogs,
    promises,
    nudges,
    payments,
    disputes,
    borrowerPii,
    loanAccount,
  } = data;

  const isAnonymised = borrowerPii?.full_name === "Anonymised";
  const riskMeta = getRiskBadgeMeta(worklist.risk_band);
  const statusMeta = getCaseStatusMeta(worklist.status);

  const reasons: RiskReasonItem[] = Array.isArray(riskScore?.reasons)
    ? (riskScore.reasons as unknown as RiskReasonItem[])
    : [];

  const groupedEvents = React.useMemo(() => {
    const groups = new Map<string, { label: string; items: typeof events }>();
    for (const ev of events) {
      const key = getDayKeyIST(ev.created_at);
      const existing = groups.get(key);
      if (existing) {
        existing.items.push(ev);
      } else {
        groups.set(key, {
          label: formatDateIST(ev.created_at),
          items: [ev],
        });
      }
    }
    return Array.from(groups.values());
  }, [events]);

  return (
    <Tabs defaultValue="overview" className="w-full">
      <TabsList aria-label="Case sections">
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="risk">Risk reasons</TabsTrigger>
        <TabsTrigger value="timeline">Timeline</TabsTrigger>
        <TabsTrigger value="notes">Notes ({notes.length})</TabsTrigger>
        <TabsTrigger value="activity">
          Visits &amp; calls ({visits.length + callLogs.length})
        </TabsTrigger>
        <TabsTrigger value="promises">Promises ({promises.length})</TabsTrigger>
        <TabsTrigger value="nudges">Nudges ({nudges.length})</TabsTrigger>
        <TabsTrigger value="payments">Payments ({payments.length})</TabsTrigger>
      </TabsList>

      {/* Overview */}
      <TabsContent value="overview" className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recovery summary</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-caption text-muted-foreground">Remaining</p>
              <p className="text-lg font-bold tabular-nums">
                {formatINR(worklist.amount_remaining ?? 0)}
              </p>
            </div>
            <div>
              <p className="text-caption text-muted-foreground">Overdue total</p>
              <p className="font-semibold tabular-nums">
                {formatINR(worklist.overdue_amount ?? 0)}
              </p>
            </div>
            <div>
              <p className="text-caption text-muted-foreground">Recovered</p>
              <p className="font-semibold text-success-ink tabular-nums">
                {formatINR(worklist.amount_recovered ?? 0)}
              </p>
            </div>
            <div>
              <p className="text-caption text-muted-foreground">DPD</p>
              <p className="font-semibold tabular-nums">
                {worklist.dpd ?? 0} days ({worklist.dpd_bucket ?? "—"})
              </p>
            </div>
            <div>
              <p className="text-caption text-muted-foreground">Risk &amp; Status</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                <StatusBadge
                  tone={riskMeta.tone}
                  label={`${riskMeta.label}${worklist.risk_score !== null ? ` (${worklist.risk_score})` : ""}`}
                />
                <StatusBadge tone={statusMeta.tone} label={statusMeta.label} />
              </div>
            </div>
            <div>
              <p className="text-caption text-muted-foreground">Next action</p>
              <p className="mt-1 font-medium">
                {getNextActionLabel(worklist.next_action)}
              </p>
              <p className="text-caption text-muted-foreground tabular-nums">
                {worklist.contacts_today ?? 0} of {worklist.contact_cap ?? 3} contacts today
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Borrower &amp; account</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            {isAnonymised ? (
              <p className="rounded-lg border border-border bg-muted/50 p-3 text-body-sm text-muted-foreground">
                Anonymised (retention policy)
              </p>
            ) : (
              <>
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Name</span>
                  <span className="font-medium text-right">
                    {borrowerPii?.full_name ?? formatMaskedValue(worklist.masked_name)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Phone</span>
                  <span className="font-mono text-right">
                    {borrowerPii?.phone ?? formatMaskedValue(worklist.masked_phone)}
                  </span>
                </div>
                {borrowerPii?.address ? (
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">Address</span>
                    <span className="text-right">{borrowerPii.address}</span>
                  </div>
                ) : null}
              </>
            )}
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Location</span>
              <span className="text-right">
                {[worklist.city, worklist.state, worklist.pincode]
                  .filter(Boolean)
                  .join(", ") || "—"}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Account</span>
              <span className="font-mono text-right">
                {loanAccount?.account_number ?? formatMaskedValue(worklist.account_masked)}
              </span>
            </div>
            {loanAccount?.product ? (
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Product</span>
                <span className="text-right">{loanAccount.product}</span>
              </div>
            ) : null}
            {disputes.some((d) => d.status === "open" || d.status === "under_review") ? (
              <div className="rounded-lg border border-orange/30 bg-orange-soft p-2.5 text-caption text-orange-ink">
                Open dispute on this case.
              </div>
            ) : null}
          </CardContent>
        </Card>
      </TabsContent>

      {/* Risk reasons */}
      <TabsContent value="risk">
        {reasons.length === 0 ? (
          <EmptyState
            icon={ShieldAlert}
            message="No risk factor breakdown is available for this case yet."
          />
        ) : (
          <div className="flex flex-col gap-2.5">
            {reasons.map((r, idx) => (
              <Card key={`${r.factor}-${idx}`} className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-foreground">{r.factor}</p>
                  <p className="mt-0.5 text-body-sm text-muted-foreground">{r.detail}</p>
                </div>
                <span className="shrink-0 rounded-full border border-border bg-muted px-2.5 py-1 text-caption font-semibold tabular-nums">
                  {r.points >= 0 ? `+${r.points}` : r.points} pts
                </span>
              </Card>
            ))}
          </div>
        )}
      </TabsContent>

      {/* Timeline */}
      <TabsContent value="timeline">
        {groupedEvents.length === 0 ? (
          <EmptyState icon={History} message="No timeline events recorded yet." />
        ) : (
          <div className="flex flex-col gap-4">
            {groupedEvents.map((group) => (
              <div key={group.label} className="flex flex-col gap-2">
                <h3 className="label-caps text-muted-foreground">{group.label}</h3>
                <div className="flex flex-col gap-2">
                  {group.items.map((ev) => (
                    <Card key={ev.id} className="flex items-center justify-between gap-3 py-3">
                      <span className="text-sm font-medium text-foreground">
                        {EVENT_LABELS[ev.event_type] ?? ev.event_type}
                      </span>
                      <span className="text-caption text-muted-foreground tabular-nums">
                        {formatDateTimeIST(ev.created_at)}
                      </span>
                    </Card>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </TabsContent>

      {/* Notes */}
      <TabsContent value="notes">
        {notes.length === 0 ? (
          <EmptyState icon={FileText} message="No borrower notes recorded yet." />
        ) : (
          <div className="flex flex-col gap-2.5">
            {notes.map((n) => (
              <Card key={n.id} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-caption text-muted-foreground">
                  <span className="capitalize">
                    {n.source} · {n.language}
                  </span>
                  <span className="tabular-nums">{formatDateTimeIST(n.recorded_at)}</span>
                </div>
                <p className="text-sm text-foreground whitespace-pre-wrap">{n.body}</p>
              </Card>
            ))}
          </div>
        )}
      </TabsContent>

      {/* Visits & Calls */}
      <TabsContent value="activity" className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2.5">
          <h3 className="label-caps text-muted-foreground">Field visits</h3>
          {visits.length === 0 ? (
            <EmptyState icon={MapPin} message="No field visits logged yet." />
          ) : (
            visits.map((v) => (
              <Card key={v.id} className="space-y-1 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold capitalize">
                    {(v.outcome ?? "visit").replaceAll("_", " ")}
                  </span>
                  <span className="text-caption text-muted-foreground tabular-nums">
                    {formatDateTimeIST(v.checked_in_at)}
                  </span>
                </div>
                <p className="text-caption text-muted-foreground tabular-nums">
                  Accuracy: {Math.round(v.accuracy_m ?? 0)} m
                </p>
              </Card>
            ))
          )}
        </div>

        <div className="space-y-2.5">
          <h3 className="label-caps text-muted-foreground">Call logs</h3>
          {callLogs.length === 0 ? (
            <EmptyState icon={Phone} message="No calls logged yet." />
          ) : (
            callLogs.map((c) => (
              <Card key={c.id} className="space-y-1 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold capitalize">
                    {c.outcome.replaceAll("_", " ")}
                  </span>
                  <span className="text-caption text-muted-foreground tabular-nums">
                    {formatDateTimeIST(c.called_at)}
                  </span>
                </div>
                <p className="text-caption text-muted-foreground tabular-nums">
                  Duration: {formatDurationSeconds(c.duration_s)}
                </p>
              </Card>
            ))
          )}
        </div>
      </TabsContent>

      {/* Promises */}
      <TabsContent value="promises">
        {promises.length === 0 ? (
          <EmptyState icon={CalendarCheck} message="No promises to pay recorded." />
        ) : (
          <div className="flex flex-col gap-2.5">
            {promises.map((p) => (
              <Card key={p.id} className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-base font-semibold tabular-nums">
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
            ))}
          </div>
        )}
      </TabsContent>

      {/* Nudges */}
      <TabsContent value="nudges">
        {nudges.length === 0 ? (
          <EmptyState icon={BellOff} message="No automated nudges for this case yet." />
        ) : (
          <div className="flex flex-col gap-2.5">
            {nudges.map((n) => (
              <Card key={n.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <div>
                  <p className="font-semibold capitalize">
                    {n.channel} · {n.kind.replaceAll("_", " ")}
                  </p>
                  {n.blocked_reason ? (
                    <p className="text-caption text-muted-foreground">
                      {getNudgeBlockedReasonLabel(n.blocked_reason)}
                    </p>
                  ) : null}
                </div>
                <div className="text-right">
                  <StatusBadge
                    tone={n.status === "delivered" || n.status === "sent" ? "paid" : "info"}
                    label={n.status}
                  />
                  <p className="mt-1 text-caption text-muted-foreground tabular-nums">
                    {formatDateTimeIST(n.sent_at ?? n.created_at)}
                  </p>
                </div>
              </Card>
            ))}
          </div>
        )}
      </TabsContent>

      {/* Payments */}
      <TabsContent value="payments">
        {payments.length === 0 ? (
          <EmptyState icon={Receipt} message="No payments recorded for this case yet." />
        ) : (
          <div className="flex flex-col gap-2.5">
            {payments.map((pay) => (
              <Card key={pay.id} className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-base font-bold tabular-nums">
                      {formatINR(pay.amount)}
                    </p>
                    <p className="text-caption text-muted-foreground">
                      {formatDateTimeIST(pay.confirmed_at ?? pay.created_at)}
                    </p>
                  </div>
                  <StatusBadge
                    tone={
                      pay.status === "confirmed"
                        ? "paid"
                        : pay.status === "failed"
                          ? "risk-critical"
                          : "risk-medium"
                    }
                    icon={pay.status === "confirmed" ? CheckCircle2 : undefined}
                    label={
                      pay.status === "initiated"
                        ? "Waiting for payment confirmation"
                        : pay.status
                    }
                  />
                </div>
                {pay.status === "confirmed" && pay.receipt_no ? (
                  <div className="rounded-lg border border-success/30 bg-success-soft p-2.5 text-caption text-success-ink">
                    Receipt <span className="font-mono font-semibold">{pay.receipt_no}</span> ·{" "}
                    {pay.method ?? "Online"} · {formatMaskedValue(worklist.account_masked)}
                  </div>
                ) : null}
                {pay.failure_reason ? (
                  <p className="text-caption text-danger-ink">{pay.failure_reason}</p>
                ) : null}
              </Card>
            ))}
          </div>
        )}
      </TabsContent>
    </Tabs>
  );
}
