import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { config } from "dotenv";
import { demoAllows } from "../src/lib/nudges/demo";
import { normaliseLang, renderEmail, renderSms, type NudgeKind, type NudgeLang } from "../src/lib/nudges/templates";

config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const password = process.env.SEED_PASSWORD!;
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, service, opts);

let failed = false;
const check = (name: string, ok: boolean, detail = "") => {
  if (!ok) failed = true;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  " + detail : ""}`);
};

const rpc = (c: SupabaseClient, fn: string, args: object = {}) => c.rpc(fn as never, args as never);
const IST_MS = 5.5 * 3600 * 1000;
const istDay = () => new Date(Date.now() + IST_MS).toISOString().slice(0, 10);
const at = (hhmm: string) => new Date(`${istDay()}T${hhmm}:00+05:30`).toISOString();

type Enq = { nudge_id: string; status: string; reason: string | null; reused: boolean };
type Claim = { id: string; kind: string; to: string; name: string; amount: number; link: string | null; receipt: string | null; lender: string };

async function main() {
  const T11 = at("11:00");
  const T21 = at("21:00");
  const stamp = Date.now();

  // ---------- pure checks: templates and the demo guard ----------
  const vars = { lender: "RecoverIQ Demo Bank", name: "Rohit", account: "XXXX1234", amount: 12500, link: "https://rzp.io/i/abc123", receipt: "RIQ-20261206-000001" };
  const problems: string[] = [];
  for (const lang of ["en", "hi", "mr", "kn", "gu"] as NudgeLang[]) {
    for (const kind of ["payment_link", "receipt"] as NudgeKind[]) {
      const sms = renderSms(kind, lang, vars);
      const email = renderEmail(kind, lang, vars);
      const must = [vars.lender, vars.name, vars.account, "12,500", kind === "payment_link" ? vars.link : vars.receipt];
      const ok = must.every((m) => sms.includes(m)) && !/[{}]/.test(sms) && sms.length < 500 &&
        email.subject.length > 0 && email.html.includes("12,500");
      if (!ok) problems.push(`${lang}/${kind}`);
    }
  }
  check("every template renders in every language with all details and no leftover placeholders", problems.length === 0, problems.join(","));
  check("an unknown language falls back to English", normaliseLang("fr") === "en" && normaliseLang("mr-IN") === "mr" && normaliseLang(null) === "en");
  check("email HTML escapes borrower-supplied text", !renderEmail("payment_link", "en", { ...vars, name: "<script>alert(1)</script>" }).html.includes("<script>"));
  check("demo mode is on by default and blocks anyone not on the list", !demoAllows("sms", "+919876543210", {}).allowed);
  check("an allow-listed phone passes in any format", demoAllows("sms", "+91 98765-43210", { DEMO_LIVE_PHONES: "+919876543210" }).allowed);
  check("an allow-listed email passes, case-insensitively", demoAllows("email", "Team@Example.com", { DEMO_LIVE_EMAILS: "team@example.com" }).allowed);
  check("an email not on the list is blocked", !demoAllows("email", "x@example.com", { DEMO_LIVE_EMAILS: "team@example.com" }).allowed);
  check("demo-dataset numbers are never sent, even with demo mode off", !demoAllows("sms", "+910000000012", { DEMO_MODE: "false" }).allowed);
  check("with demo mode off a real number is allowed", demoAllows("sms", "+919876543210", { DEMO_MODE: "false" }).allowed);

  // ---------- database rules ----------
  const { data: cands } = await admin.from("cases")
    .select("id,status,borrower_id,overdue_amount,amount_recovered")
    .eq("channel", "digital").eq("status", "new").order("risk_score", { ascending: true }).limit(25);
  let target: NonNullable<typeof cands>[number] | undefined;
  for (const c of cands ?? []) {
    const r = (await rpc(admin, "can_nudge", { p_case_id: c.id, p_channel: "sms", p_at: T11 })).data;
    if (r === null) { target = c; break; }
  }
  if (!target) { check("a nudgeable digital case exists (consent on, no recent nudges)", false); process.exit(1); }
  const caseId = target.id as string;
  const borrowerId = target.borrower_id as string;

  const origConsent = (await admin.from("borrowers").select("nudge_consent").eq("id", borrowerId).single()).data!.nudge_consent;
  const tables = ["nudges", "payments", "case_events"];
  const before: Record<string, Set<string>> = {};
  for (const t of tables) {
    const { data } = await admin.from(t).select("id").eq("case_id", caseId);
    before[t] = new Set((data ?? []).map((r: { id: string }) => r.id));
  }
  async function cleanup() {
    for (const t of tables) { // nudges first: they reference payments
      const { data } = await admin.from(t).select("id").eq("case_id", caseId);
      const del = (data ?? []).map((r: { id: string }) => r.id).filter((id: string) => !before[t].has(id));
      if (del.length) await admin.from(t).delete().in("id", del);
    }
    await admin.from("cases").update({ status: target!.status }).eq("id", caseId);
    await admin.from("borrowers").update({ nudge_consent: origConsent }).eq("id", borrowerId);
  }

  const enqueue = async (channel: string, kind: string, o: { payment?: string | null; key?: string | null; at?: string } = {}) =>
    (await rpc(admin, "enqueue_nudge", {
      p_case_id: caseId, p_channel: channel, p_kind: kind,
      p_payment_id: o.payment ?? null, p_idempotency_key: o.key ?? null, p_at: o.at ?? T11,
    })).data as Enq;
  const can = async (kind = "payment_link", at_ = T11) =>
    (await rpc(admin, "can_nudge", { p_case_id: caseId, p_channel: "sms", p_kind: kind, p_at: at_ })).data as string | null;
  const nudge = async (id: string) =>
    (await admin.from("nudges").select("status,blocked_reason,attempts,error,sent_at,provider_message_id").eq("id", id).single()).data;
  const caseStatus = async () => (await admin.from("cases").select("status").eq("id", caseId).single()).data?.status;
  const countEvents = async (type: string) =>
    ((await admin.from("case_events").select("id").eq("case_id", caseId).eq("event_type", type)).data ?? []).length;
  const caps = (await admin.from("config").select("value").eq("key", "nudge_caps").single()).data?.value as { per_day: number };

  try {
    check("quiet hours block a nudge at 21:00", (await can("payment_link", T21)) === "quiet_hours");
    check("11:00 is inside the window", (await can()) === null);

    const e0 = await enqueue("sms", "payment_link");
    check("a payment-link nudge with no link is blocked and logged", e0.status === "blocked" && e0.reason === "no_payment_link", JSON.stringify(e0));

    const bp1 = (await rpc(admin, "begin_system_payment", { p_payment_id: randomUUID(), p_case_id: caseId })).data as { payment_id: string; amount: number; reused: boolean };
    const remaining = Number(target.overdue_amount) - Number(target.amount_recovered);
    check("the system creates a pending payment for the remaining amount", !bp1.reused && Math.abs(bp1.amount - remaining) < 0.01, JSON.stringify(bp1));
    await admin.from("payments").update({ gateway_order_id: `plink_QA_${stamp}`, short_url: `https://rzp.io/i/qa${stamp}` }).eq("id", bp1.payment_id);
    const bp2 = (await rpc(admin, "begin_system_payment", { p_payment_id: randomUUID(), p_case_id: caseId })).data as { payment_id: string; reused: boolean };
    check("a repeat request reuses the same pending payment", bp2.reused && bp2.payment_id === bp1.payment_id);

    const eQuiet = await enqueue("sms", "payment_link", { payment: bp1.payment_id, at: T21 });
    check("enqueueing at 21:00 is blocked by quiet hours", eQuiet.status === "blocked" && eQuiet.reason === "quiet_hours", JSON.stringify(eQuiet));
    const eWa = await enqueue("whatsapp", "payment_link", { payment: bp1.payment_id });
    check("WhatsApp is blocked as not available yet", eWa.status === "blocked" && eWa.reason === "channel_unavailable", JSON.stringify(eWa));

    const K1 = `qa:${stamp}:1`;
    const e1 = await enqueue("sms", "payment_link", { payment: bp1.payment_id, key: K1 });
    check("a valid nudge is queued", e1.status === "queued", JSON.stringify(e1));
    const e1b = await enqueue("sms", "payment_link", { payment: bp1.payment_id, key: K1 });
    check("the same idempotency key returns the same nudge", e1b.reused && e1b.nudge_id === e1.nudge_id);
    const keyed = (await admin.from("nudges").select("id").eq("idempotency_key", K1)).data ?? [];
    check("only one nudge exists for that key", keyed.length === 1);

    if (caps?.per_day === 1) {
      const e2 = await enqueue("email", "payment_link", { payment: bp1.payment_id, key: `qa:${stamp}:2` });
      check("the daily cap blocks a second nudge to the same borrower", e2.status === "blocked" && e2.reason === "daily_cap", JSON.stringify(e2));
    } else {
      console.log("SKIP  daily cap checks (nudge_caps.per_day is not 1)");
    }

    const notReceipt = await enqueue("sms", "receipt", { payment: bp1.payment_id });
    check("a receipt needs a confirmed payment", notReceipt.status === "blocked" && notReceipt.reason === "no_receipt", JSON.stringify(notReceipt));
    const rp = (await admin.from("payments").insert({
      case_id: caseId, amount: 500, method: "upi", status: "confirmed",
      gateway_order_id: `plink_QA_${stamp}_r`, gateway_payment_id: `pay_QA_${stamp}_r`,
      receipt_no: `RIQ-QA-${stamp}`, confirmed_at: new Date().toISOString(),
    }).select("id").single()).data!;
    const e3 = await enqueue("sms", "receipt", { payment: rp.id, key: `qa:${stamp}:r`, at: T21 });
    check("a receipt is queued at 21:00 and ignores the cap", e3.status === "queued", JSON.stringify(e3));

    await admin.from("borrowers").update({ nudge_consent: false }).eq("id", borrowerId);
    check("a borrower who opted out gets no reminders", (await can()) === "no_consent");
    await admin.from("borrowers").update({ nudge_consent: origConsent }).eq("id", borrowerId);
    await admin.from("cases").update({ status: "dispute" }).eq("id", caseId);
    check("no reminders while a dispute is open", (await can()) === "dispute_open");
    await admin.from("cases").update({ status: target.status }).eq("id", caseId);

    // claim at 21:00: reminder blocked at send time, receipt still goes out
    const c1 = (await rpc(admin, "claim_nudges", { p_limit: 20, p_at: T21, p_case_ids: [caseId] })).data as Claim[];
    const phone = (await admin.from("borrower_pii").select("phone,full_name").eq("borrower_id", borrowerId).single()).data!;
    check("at 21:00 only the receipt is claimed", c1.length === 1 && c1[0].kind === "receipt" && c1[0].receipt === `RIQ-QA-${stamp}`, JSON.stringify(c1.map((c) => c.kind)));
    check("the claim carries the destination, first name and amount",
      c1[0]?.to === phone.phone && c1[0]?.name === phone.full_name.split(" ")[0] && Number(c1[0]?.amount) === 500 && !!c1[0]?.lender);
    const n1 = await nudge(e1.nudge_id);
    check("the queued reminder was re-checked and blocked at send time", n1?.status === "blocked" && n1.blocked_reason === "quiet_hours", JSON.stringify(n1));

    await rpc(admin, "mark_nudge", { p_id: c1[0].id, p_status: "sent", p_provider_id: "prov-1" });
    await rpc(admin, "mark_nudge", { p_id: c1[0].id, p_status: "sent", p_provider_id: "prov-2" });
    const nr = await nudge(c1[0].id);
    check("marking sent records the time and provider id once", nr?.status === "sent" && !!nr.sent_at && nr.provider_message_id === "prov-1", JSON.stringify(nr));
    check("a repeated mark does not duplicate the timeline event", (await countEvents("nudge_sent")) === 1);

    // retries: queued again until the third failure
    const e4 = await enqueue("sms", "payment_link", { payment: bp1.payment_id, key: `qa:${stamp}:4` });
    check("a new reminder can be queued after the old one was blocked", e4.status === "queued", JSON.stringify(e4));
    const c2 = (await rpc(admin, "claim_nudges", { p_limit: 20, p_at: T11, p_case_ids: [caseId] })).data as Claim[];
    check("the claim carries the payment link", c2.length === 1 && c2[0].link === `https://rzp.io/i/qa${stamp}`, JSON.stringify(c2.map((c) => c.link)));
    await rpc(admin, "mark_nudge", { p_id: e4.nudge_id, p_status: "retry", p_detail: "sms_network_error" });
    const r1 = await nudge(e4.nudge_id);
    check("one failure leaves it queued with one attempt", r1?.status === "queued" && r1.attempts === 1, JSON.stringify(r1));
    const c2b = (await rpc(admin, "claim_nudges", { p_limit: 20, p_at: T11, p_case_ids: [caseId] })).data as Claim[];
    check("a retryable nudge can be claimed again", c2b.length === 1);
    await rpc(admin, "mark_nudge", { p_id: e4.nudge_id, p_status: "retry", p_detail: "sms_network_error" });
    await rpc(admin, "mark_nudge", { p_id: e4.nudge_id, p_status: "retry", p_detail: "sms_network_error" });
    const r3 = await nudge(e4.nudge_id);
    check("the third failure marks it failed", r3?.status === "failed" && r3.attempts === 3 && r3.error === "sms_network_error", JSON.stringify(r3));
    check("the failure is on the timeline", (await countEvents("nudge_failed")) === 1);

    const e5 = await enqueue("sms", "payment_link", { payment: bp1.payment_id, key: `qa:${stamp}:5` });
    check("a failed nudge does not count toward the cap", e5.status === "queued", JSON.stringify(e5));
    const c3 = (await rpc(admin, "claim_nudges", { p_limit: 20, p_at: T11, p_case_ids: [caseId] })).data as Claim[];
    await rpc(admin, "mark_nudge", { p_id: c3[0].id, p_status: "sent", p_provider_id: "prov-3" });
    check("sending a reminder moves the digital case to digital_nudged", (await caseStatus()) === "digital_nudged", String(await caseStatus()));
    if (caps?.per_day === 1) {
      const e6 = await enqueue("sms", "payment_link", { payment: bp1.payment_id, key: `qa:${stamp}:6` });
      check("a sent reminder counts toward the cap", e6.status === "blocked" && e6.reason === "daily_cap", JSON.stringify(e6));
    }

    // permissions
    const agent = createClient(url, anon, opts);
    await agent.auth.signInWithPassword({ email: "rahul.shinde@recoveriq.demo", password });
    const a1 = await rpc(agent, "enqueue_nudge", { p_case_id: caseId, p_channel: "sms", p_kind: "payment_link" });
    const a2 = await rpc(agent, "claim_nudges", {});
    check("an agent cannot call the nudge functions", a1.error?.code === "42501" && a2.error?.code === "42501", `${a1.error?.code},${a2.error?.code}`);
  } finally {
    await cleanup();
  }

  const leftovers = ((await admin.from("nudges").select("id").eq("case_id", caseId)).data ?? []).length;
  check("test data cleaned up", leftovers === before.nudges.size && (await caseStatus()) === target.status, `nudges=${leftovers}`);
  console.log(failed ? "\nSOME CHECKS FAILED" : "\nALL CHECKS PASSED");
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});