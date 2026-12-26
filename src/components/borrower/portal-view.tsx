"use client";

import { useState } from "react";
import {
  CHANNEL_LABEL, DISPUTE_STATUS, MESSAGE_KIND, REQUEST_KINDS, REQUEST_STATUS, STATUS_LABEL,
  dateTime, day, kindLabel, methodLabel, money, type MeData, type Receipt,
} from "./portal-lib";
import type { Action } from "./assistant-engine";
import { Assistant } from "./portal-assistant";
import { Btn, Card, Chip, Notice, Row } from "./portal-ui";

export type ActionResult = { ok: boolean; message: string };
export type Actions = {
  pay: () => Promise<ActionResult>;
  receipt: (ref: string) => Promise<Receipt | null>;
  dispute: (reason: string) => Promise<ActionResult>;
  request: (kind: string, note: string, window: string) => Promise<ActionResult>;
  logout: () => Promise<void>;
};

export function PortalView({ data, actions }: { data: MeData; actions: Actions }) {
  const { summary: s, payments, messages } = data;
  const status = STATUS_LABEL[s.status] ?? STATUS_LABEL.payment_due;
  const canAct = s.case_open;
  const owing = s.amount_remaining > 0;

  const [busy, setBusy] = useState<string | null>(null);
  const [payMsg, setPayMsg] = useState<ActionResult | null>(null);
  const [panel, setPanel] = useState<"none" | "dispute" | "help">("none");
  const [disputeText, setDisputeText] = useState("");
  const [disputeMsg, setDisputeMsg] = useState<ActionResult | null>(null);
  const [kind, setKind] = useState("callback");
  const [note, setNote] = useState("");
  const [timeWindow, setTimeWindow] = useState("");
  const [requestMsg, setRequestMsg] = useState<ActionResult | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [receiptMsg, setReceiptMsg] = useState<string | null>(null);

  async function run<T>(key: string, fn: () => Promise<T>): Promise<T | undefined> {
    setBusy(key);
    try {
      return await fn();
    } finally {
      setBusy(null);
    }
  }

  const scrollToId = (id: string) =>
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView?.({ behavior: "smooth", block: "start" }));

  async function onAssistantAction(a: Action) {
    if (a.kind === "pay") { setPayMsg((await run("pay", actions.pay)) ?? null); return; }
    if (a.kind === "dispute") { setPanel("dispute"); scrollToId("help-card"); return; }
    if (a.kind === "help") { setKind(a.request); setPanel("help"); scrollToId("help-card"); return; }
    const r = await run(`r-${a.ref}`, () => actions.receipt(a.ref));
    if (r) setReceipt(r);
    scrollToId("receipts-card");
  }

  const hint = REQUEST_KINDS.find((k) => k.value === kind)?.hint;
  const win = s.contact_window;
  const lim = s.reminder_limits;

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-xs text-muted-foreground">{s.lender_name ?? "Your lender"}</p>
            <h1 className="text-lg font-semibold">{s.product ?? "Loan account"}</h1>
            <p className="text-sm text-muted-foreground">
              {s.account_masked ?? "-"}{s.masked_name ? ` · ${s.masked_name}` : ""}
            </p>
          </div>
          <Chip tone={status.tone}>{status.text}</Chip>
        </div>
      </Card>

      <Card title={owing && canAct ? "Amount to pay" : "Account balance"}>
        <p className="text-3xl font-semibold tabular-nums" aria-label="Amount remaining">
          {money(owing ? s.amount_remaining : 0)}
        </p>
        <dl className="mt-3 divide-y divide-border">
          <Row label="Overdue amount" value={money(s.overdue_amount)} />
          <Row label="Already paid" value={money(s.amount_recovered)} />
          <Row label="Days past due" value={s.days_past_due} />
          {s.missed_emis != null ? <Row label="Missed instalments" value={s.missed_emis} /> : null}
          {s.emi_amount != null ? <Row label="Instalment amount" value={money(s.emi_amount)} /> : null}
          {s.overdue_since ? <Row label="Overdue since" value={day(s.overdue_since)} /> : null}
        </dl>
        {canAct && owing ? (
          <div className="mt-4 flex flex-col gap-2">
            <Btn
              disabled={busy === "pay"}
              onClick={async () => setPayMsg((await run("pay", actions.pay)) ?? null)}
            >
              {busy === "pay" ? "Opening secure payment..." : s.pending_payment ? `Continue payment of ${money(s.pending_payment.amount)}` : `Pay ${money(s.amount_remaining)} now`}
            </Btn>
            <p className="text-xs text-muted-foreground">
              You will go to a secure payment page. Your payment is confirmed by the payment provider, and a receipt appears here.
            </p>
            {payMsg ? <Notice tone={payMsg.ok ? "good" : "error"}>{payMsg.message}</Notice> : null}
          </div>
        ) : null}
        {!canAct ? <div className="mt-4"><Notice tone="good">This account is settled. You can still view your receipts below.</Notice></div> : null}
      </Card>

      <Assistant data={data} onAction={(a) => void onAssistantAction(a)} />

      {s.open_promise ? (
        <Card title="Your promise to pay">
          <p className="text-sm">
            A promise of <strong>{money(s.open_promise.amount)}</strong> by <strong>{day(s.open_promise.date)}</strong> is recorded on this account.
          </p>
        </Card>
      ) : null}

      {s.dispute ? (
        <Card title="Your dispute">
          <div className="flex items-center justify-between gap-2 text-sm">
            <span>Raised on {day(s.dispute.raised_at)}</span>
            <Chip tone="info">{DISPUTE_STATUS[s.dispute.status] ?? s.dispute.status}</Chip>
          </div>
          {s.dispute.status === "open" || s.dispute.status === "under_review" ? (
            <p className="mt-2 text-xs text-muted-foreground">Reminders and visits are paused while your dispute is reviewed.</p>
          ) : null}
        </Card>
      ) : null}

      {canAct ? (
        <Card id="help-card" title="Need something else?">
          <div className="grid grid-cols-2 gap-2">
            <Btn variant={panel === "help" ? "primary" : "outline"} onClick={() => setPanel(panel === "help" ? "none" : "help")}>Ask for help</Btn>
            <Btn variant={panel === "dispute" ? "primary" : "outline"} onClick={() => setPanel(panel === "dispute" ? "none" : "dispute")}>Raise a dispute</Btn>
          </div>

          {panel === "help" ? (
            <form
              className="mt-4 flex flex-col gap-3"
              onSubmit={async (e) => {
                e.preventDefault();
                const r = await run("request", () => actions.request(kind, note, timeWindow));
                if (!r) return;
                setRequestMsg(r);
                if (r.ok) { setNote(""); setTimeWindow(""); }
              }}
            >
              <label className="flex flex-col gap-1 text-sm">
                What do you need?
                <select value={kind} onChange={(e) => setKind(e.target.value)} className="min-h-11 rounded-lg border border-border bg-background px-3">
                  {REQUEST_KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
                </select>
                {hint ? <span className="text-xs text-muted-foreground">{hint}</span> : null}
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Best time of day to reach you (optional)
                <select value={timeWindow} onChange={(e) => setTimeWindow(e.target.value)} className="min-h-11 rounded-lg border border-border bg-background px-3">
                  <option value="">No preference</option>
                  <option value="morning">Morning</option>
                  <option value="afternoon">Afternoon</option>
                  <option value="evening">Evening</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Anything we should know? (optional)
                <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} rows={3} className="rounded-lg border border-border bg-background p-3" />
                <span className="text-right text-xs text-muted-foreground">{note.length}/300</span>
              </label>
              <p className="text-xs text-muted-foreground">Please do not write passwords, card numbers or other sensitive details here.</p>
              <Btn type="submit" disabled={busy === "request"}>{busy === "request" ? "Sending..." : "Send request"}</Btn>
              {requestMsg ? <Notice tone={requestMsg.ok ? "good" : "error"}>{requestMsg.message}</Notice> : null}
            </form>
          ) : null}

          {panel === "dispute" ? (
            <form
              className="mt-4 flex flex-col gap-3"
              onSubmit={async (e) => {
                e.preventDefault();
                const r = await run("dispute", () => actions.dispute(disputeText));
                if (!r) return;
                setDisputeMsg(r);
                if (r.ok) setDisputeText("");
              }}
            >
              <label className="flex flex-col gap-1 text-sm">
                What is wrong with this account?
                <textarea value={disputeText} onChange={(e) => setDisputeText(e.target.value)} maxLength={500} rows={4} className="rounded-lg border border-border bg-background p-3" />
                <span className="text-right text-xs text-muted-foreground">{disputeText.trim().length}/500 (at least 5)</span>
              </label>
              <p className="text-xs text-muted-foreground">
                For example: you already paid, the amount looks wrong, or this is not your loan. A manager reviews every dispute, and reminders pause while it is open.
              </p>
              <Btn type="submit" disabled={busy === "dispute" || disputeText.trim().length < 5}>{busy === "dispute" ? "Sending..." : "Submit dispute"}</Btn>
              {disputeMsg ? <Notice tone={disputeMsg.ok ? "good" : "error"}>{disputeMsg.message}</Notice> : null}
            </form>
          ) : null}
        </Card>
      ) : null}

      {s.requests.length > 0 ? (
        <Card title="Your requests">
          <ul className="divide-y divide-border">
            {s.requests.map((r, i) => (
              <li key={`${r.kind}-${r.created_at}-${i}`} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span>
                  {kindLabel(r.kind)}
                  <span className="block text-xs text-muted-foreground">{day(r.created_at)}</span>
                </span>
                <Chip tone={r.status === "resolved" ? "good" : r.status === "declined" ? "muted" : "info"}>{REQUEST_STATUS[r.status] ?? r.status}</Chip>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card id="receipts-card" title="Payments and receipts">
        {payments.length === 0 ? (
          <p className="text-sm text-muted-foreground">No payments yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {payments.map((p) => (
              <li key={p.ref} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span>
                  {money(p.amount)}
                  <span className="block text-xs text-muted-foreground">
                    {p.status === "confirmed" ? `Paid on ${day(p.at)} · ${methodLabel(p.method)}` : `Payment started ${day(p.at)} (not completed)`}
                  </span>
                </span>
                {p.status === "confirmed" ? (
                  <Btn
                    variant="outline"
                    className="min-h-9"
                    disabled={busy === `r-${p.ref}`}
                    onClick={async () => {
                      setReceiptMsg(null);
                      const r = await run(`r-${p.ref}`, () => actions.receipt(p.ref));
                      if (r) setReceipt(r);
                      else if (r === null) setReceiptMsg("We could not load this receipt. Please try again.");
                    }}
                  >
                    Receipt
                  </Btn>
                ) : <Chip tone="muted">Pending</Chip>}
              </li>
            ))}
          </ul>
        )}
        {receiptMsg ? <div className="mt-3"><Notice tone="error">{receiptMsg}</Notice></div> : null}
        {receipt ? (
          <div className="mt-4 rounded-lg border border-border p-3" aria-label="Receipt">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Receipt {receipt.receipt_no ?? ""}</h3>
              <Btn variant="ghost" className="min-h-9" onClick={() => setReceipt(null)}>Close</Btn>
            </div>
            <dl className="mt-2 divide-y divide-border">
              <Row label="Lender" value={receipt.lender_name ?? "-"} />
              <Row label="Account" value={receipt.account_masked ?? "-"} />
              <Row label="Amount" value={money(receipt.amount)} />
              <Row label="Method" value={methodLabel(receipt.method)} />
              <Row label="Paid on" value={dateTime(receipt.paid_at)} />
            </dl>
            <Btn variant="outline" className="mt-3 w-full" onClick={() => window.print()}>Print or save as PDF</Btn>
          </div>
        ) : null}
      </Card>

      <Card title="Reminders we sent you">
        {messages.length === 0 ? (
          <p className="text-sm text-muted-foreground">No reminders have been sent.</p>
        ) : (
          <ul className="divide-y divide-border">
            {messages.map((m, i) => (
              <li key={`${m.at}-${i}`} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span>{MESSAGE_KIND[m.kind] ?? m.kind}</span>
                <span className="text-xs text-muted-foreground">{CHANNEL_LABEL[m.channel] ?? m.channel} · {dateTime(m.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="How we contact you">
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          {win?.start && win?.end ? <li>Calls and visits happen only between {win.start} and {win.end} ({win.tz === "Asia/Kolkata" ? "IST" : win.tz}).</li> : null}
          {lim?.per_day != null && lim?.per_week != null ? <li>We send at most {lim.per_day} reminder per day and {lim.per_week} per week.</li> : null}
          <li>We stop reminders once the account is paid or while a dispute is under review.</li>
          <li>If you are not satisfied, contact the grievance officer named in your loan agreement or on your lender&apos;s website.</li>
        </ul>
      </Card>

      <div className="flex justify-center pb-6">
        <Btn variant="ghost" onClick={() => void actions.logout()}>Sign out</Btn>
      </div>
    </div>
  );
}
