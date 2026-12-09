import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { config } from "dotenv";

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
async function login(email: string) {
  const c = createClient(url, anon, opts);
  const { data, error } = await c.auth.signInWithPassword({ email, password });
  if (error || !data.user) throw new Error(`login failed for ${email}`);
  return { client: c, id: data.user.id };
}
const par = <T>(n: number, f: (i: number) => PromiseLike<T>) => Promise.all(Array.from({ length: n }, (_, i) => f(i)));
const tally = (xs: string[]) => xs.reduce<Record<string, number>>((a, x) => ((a[x] = (a[x] ?? 0) + 1), a), {});
const IST_MS = 5.5 * 3600 * 1000;
const istDay = (d: number) => new Date(Date.now() + IST_MS - d * 86400000).toISOString().slice(0, 10);
const at = (d: number, hhmm: string) => new Date(`${istDay(d)}T${hhmm}:00+05:30`).toISOString();

const paidEvent = (link: string, pay: string, paise: number, ref: string) => ({
  event: "payment_link.paid",
  payload: {
    payment_link: { entity: { id: link, reference_id: ref, amount: paise, amount_paid: paise, status: "paid" } },
    payment: { entity: { id: pay, amount: paise, status: "captured", captured: true, method: "upi" } },
  },
});
const resultOf = (r: { data: unknown; error: { message: string } | null }) =>
  (r.data as { result?: string } | null)?.result ?? `error:${r.error?.message}`;

const TABLES = ["nudges", "payments", "case_events", "visits", "call_logs", "borrower_notes", "promises_to_pay", "disputes"];

async function main() {
  const rahul = await login("rahul.shinde@recoveriq.demo");
  const stamp = Date.now();
  const T11 = at(0, "11:00");

  // A digital case for payments and nudges, and a fresh field case of Rahul's for contact rules.
  const { data: cands } = await admin.from("cases")
    .select("id,status,amount_recovered").eq("channel", "digital").eq("status", "new").order("risk_score", { ascending: true }).limit(25);
  let dc: { id: string; status: string; amount_recovered: number } | undefined;
  for (const c of cands ?? []) {
    const r = (await rpc(admin, "can_nudge", { p_case_id: c.id, p_channel: "sms", p_at: T11 })).data;
    if (r === null) { dc = c; break; }
  }
  const { data: fcs } = await admin.from("cases").select("id,status,contact_attempts")
    .eq("assigned_agent_id", rahul.id).eq("status", "assigned").eq("contact_attempts", 0).order("risk_score", { ascending: true }).limit(1);
  const fc = fcs?.[0] as { id: string; status: string; contact_attempts: number } | undefined;
  if (!dc || !fc) { check("test cases exist (a nudgeable digital case and a fresh case for Rahul)", false); process.exit(1); }

  const ids = [dc.id, fc.id];
  const before: Record<string, Set<string>> = {};
  for (const t of TABLES) for (const id of ids) {
    const { data } = await admin.from(t).select("id").eq("case_id", id);
    before[`${t}:${id}`] = new Set((data ?? []).map((r: { id: string }) => r.id));
  }
  async function cleanup() {
    for (const t of TABLES) for (const id of ids) {
      const { data } = await admin.from(t).select("id").eq("case_id", id);
      const del = (data ?? []).map((r: { id: string }) => r.id).filter((x: string) => !before[`${t}:${id}`].has(x));
      if (del.length) await admin.from(t).delete().in("id", del);
    }
    await admin.from("payment_events").delete().like("gateway_event_id", `evt_qa_c_${stamp}_%`);
    await admin.from("cases").update({ status: dc!.status, amount_recovered: dc!.amount_recovered }).eq("id", dc!.id);
    await admin.from("cases").update({ status: fc!.status, contact_attempts: fc!.contact_attempts }).eq("id", fc!.id);
  }
  const newPayment = async (amount: number, tag: string) => {
    const id = randomUUID();
    const link = `plink_QA_C_${stamp}_${tag}`;
    const { error } = await admin.from("payments").insert({
      id, case_id: dc!.id, amount, method: "payment_link", status: "initiated",
      gateway_order_id: link, short_url: `https://rzp.io/i/qac${stamp}${tag}`,
    });
    if (error) throw error;
    return { id, link };
  };
  const cfg = async (key: string) => (await admin.from("config").select("value").eq("key", key).single()).data!.value as Record<string, number>;

  try {
    // 1. The same webhook delivered 30 times at once
    const p1 = await newPayment(500, "1");
    const ev1 = paidEvent(p1.link, `pay_QA_C_${stamp}_1`, 50000, p1.id);
    const t1 = tally((await par(30, () => rpc(admin, "apply_payment_event", { p_event_id: `evt_qa_c_${stamp}_same`, p_event: ev1 }))).map(resultOf));
    check("30 simultaneous copies of one webhook confirm exactly once", t1.confirmed === 1 && t1.duplicate === 29, JSON.stringify(t1));

    // 2. A fresh payment reported under 30 different event ids at once
    const p2 = await newPayment(700, "2");
    const ev2 = paidEvent(p2.link, `pay_QA_C_${stamp}_2`, 70000, p2.id);
    const t2 = tally((await par(30, (i) => rpc(admin, "apply_payment_event", { p_event_id: `evt_qa_c_${stamp}_d${i}`, p_event: ev2 }))).map(resultOf));
    check("30 retries under different event ids still confirm exactly once", t2.confirmed === 1 && t2.already_confirmed === 29, JSON.stringify(t2));
    const confirmed = (await admin.from("payments").select("amount,receipt_no").eq("case_id", dc.id).eq("status", "confirmed")).data ?? [];
    const recovered = Number((await admin.from("cases").select("amount_recovered").eq("id", dc.id).single()).data?.amount_recovered);
    check("two payments recorded, unique receipt numbers, recovered amount adds up",
      confirmed.length === 2 && new Set(confirmed.map((p: { receipt_no: string }) => p.receipt_no)).size === 2 && Math.abs(recovered - 1200) < 0.01,
      `n=${confirmed.length} recovered=${recovered}`);

    // 3. Twenty reminders to one borrower at the same moment
    const caps = await cfg("nudge_caps");
    const p3 = await newPayment(300, "3");
    const res3 = await par(20, (i) => rpc(admin, "enqueue_nudge", {
      p_case_id: dc.id, p_channel: "sms", p_kind: "payment_link", p_payment_id: p3.id, p_idempotency_key: `qa:c:${stamp}:${i}`, p_at: T11,
    }));
    const s3 = res3.map((r) => (r.data as { status?: string } | null)?.status ?? `error:${r.error?.message}`);
    const expectQueued = Math.min(caps.per_day, caps.per_week);
    check(`20 simultaneous reminders respect the cap (exactly ${expectQueued} queued)`, s3.filter((s) => s === "queued").length === expectQueued, JSON.stringify(tally(s3)));
    const reasons = res3.map((r) => (r.data as { reason?: string | null } | null)?.reason).filter(Boolean);
    check("the rest are blocked by the cap, not by errors", reasons.every((x) => x === "daily_cap" || x === "weekly_cap") && !s3.some((s) => s.startsWith("error")), JSON.stringify(tally(reasons as string[])));

    // 4. Ten check-ins at once against the daily contact cap
    const cap = (await cfg("agent_contact_caps")).per_day;
    const visit = (i: number) => ({ kind: "visit", id: randomUUID(), case_id: fc.id, checked_in_at: at(1, `11:0${i}`), lat: 18.53, lng: 73.84, accuracy_m: 10, outcome: "not_home" });
    const res4 = await par(10, (i) => rpc(rahul.client, "sync_agent_batch", { p_items: [visit(i)] }));
    const st4 = res4.map((r) => (r.data as { status: string; error?: string }[] | null)?.[0]);
    const acc4 = st4.filter((s) => s?.status === "accepted").length;
    const rej4 = st4.filter((s) => s?.status === "rejected" && /limit/i.test(s.error ?? "")).length;
    check(`10 simultaneous check-ins stop at the daily cap (${cap})`, acc4 === cap && rej4 === 10 - cap, JSON.stringify(tally(st4.map((s) => s?.status ?? "none"))));
    const row4 = (await admin.from("cases").select("contact_attempts").eq("id", fc.id).single()).data;
    check("the contact counter matches the cap", row4?.contact_attempts === cap, String(row4?.contact_attempts));

    // 5. The same offline note synced 20 times at once
    const noteId = randomUUID();
    const item = { kind: "note", id: noteId, case_id: fc.id, body: "concurrency test", language: "en", source: "typed", recorded_at: new Date().toISOString() };
    const st5 = (await par(20, () => rpc(rahul.client, "sync_agent_batch", { p_items: [item] }))).map((r) => (r.data as { status: string }[] | null)?.[0]?.status ?? "none");
    const t5 = tally(st5);
    const noteRows = (await admin.from("borrower_notes").select("id").eq("id", noteId)).data ?? [];
    check("one note synced 20 times is stored once", t5.accepted === 1 && t5.duplicate === 19 && noteRows.length === 1, JSON.stringify(t5));

    // 6. Ten promises to pay at once
    const promiseTry = () => rahul.client.from("promises_to_pay").insert({
      id: randomUUID(), case_id: fc.id, promised_date: istDay(-1), promised_amount: 500, created_by: rahul.id,
    });
    const r6 = await par(10, () => promiseTry());
    const ok6 = r6.filter((r) => !r.error).length;
    const open6 = ((await admin.from("promises_to_pay").select("id").eq("case_id", fc.id).eq("status", "open")).data ?? []).length;
    check("10 simultaneous promises leave exactly one open", ok6 === 1 && open6 === 1, `succeeded=${ok6} open=${open6}`);

    // 7. Ten disputes at once
    const disputeTry = () => rahul.client.from("disputes").insert({
      id: randomUUID(), case_id: fc.id, raised_by: rahul.id, reason: "Borrower says the last EMI was already paid",
    });
    const r7 = await par(10, () => disputeTry());
    const ok7 = r7.filter((r) => !r.error).length;
    const open7 = ((await admin.from("disputes").select("id").eq("case_id", fc.id).in("status", ["open", "under_review"])).data ?? []).length;
    check("10 simultaneous disputes leave exactly one open", ok7 === 1 && open7 === 1, `succeeded=${ok7} open=${open7}`);

    // 8. After all that concurrent writing the audit trail must still be intact
    const chain = (await rpc(admin, "verify_audit_chain")).data as { ok: boolean; forks: number; broken_links: number };
    check("the audit chain is intact after the concurrent writes", chain?.ok === true && chain.forks === 0 && chain.broken_links === 0, JSON.stringify(chain));
  } finally {
    await cleanup();
  }

  console.log(failed ? "\nSOME CHECKS FAILED" : "\nALL CHECKS PASSED");
  process.exit(failed ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });