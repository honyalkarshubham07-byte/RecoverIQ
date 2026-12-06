import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createHmac, randomUUID } from "node:crypto";
import { config } from "dotenv";

config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const password = process.env.SEED_PASSWORD!;
const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
const BASE = process.env.VERIFY_BASE_URL ?? "http://localhost:3000";
if (!secret) throw new Error("Set RAZORPAY_WEBHOOK_SECRET in .env.local (then restart npm run dev)");

const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, service, opts);

let failed = false;
const check = (name: string, ok: boolean, detail = "") => {
  if (!ok) failed = true;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  " + detail : ""}`);
};

async function as(email: string) {
  const c = createClient(url, anon, opts);
  const { error } = await c.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`login failed for ${email}`);
  return c;
}
const uid = async (c: SupabaseClient) => (await c.auth.getUser()).data.user!.id;

const sign = (raw: string, s: string = secret!) => createHmac("sha256", s).update(raw).digest("hex");

async function send(event: object, eventId: string | null, o: { signature?: string | null } = {}) {
  const raw = JSON.stringify(event);
  const headers: Record<string, string> = { "content-type": "application/json" };
  const sig = o.signature === undefined ? sign(raw) : o.signature;
  if (sig) headers["x-razorpay-signature"] = sig;
  if (eventId) headers["x-razorpay-event-id"] = eventId;
  const res = await fetch(`${BASE}/api/webhooks/razorpay`, { method: "POST", headers, body: raw });
  let body: { result?: string; fully_recovered?: boolean } | null = null;
  try { body = await res.json(); } catch { /* non-JSON error body */ }
  return { status: res.status, body };
}

const paidEvent = (link: string, pay: string, paise: number, ref: string) => ({
  entity: "event", event: "payment_link.paid", contains: ["payment_link", "order", "payment"],
  payload: {
    payment_link: { entity: { id: link, reference_id: ref, amount: paise, amount_paid: paise, status: "paid" } },
    payment: { entity: { id: pay, amount: paise, status: "captured", captured: true, method: "upi", currency: "INR" } },
  },
});
const closedEvent = (type: string, link: string, ref: string) => ({
  entity: "event", event: type, contains: ["payment_link"],
  payload: { payment_link: { entity: { id: link, reference_id: ref, status: type.split(".")[1] } } },
});

async function main() {
  try { await fetch(BASE, { method: "HEAD" }); } catch {
    console.error(`Cannot reach ${BASE}. Start the app with "npm run dev" in another terminal.`);
    process.exit(1);
  }

  const stamp = Date.now();
  const evt = (n: string) => `evt_qa_${stamp}_${n}`;

  // A digital case (for webhook tests) and one of Rahul's field cases (for begin_payment tests)
  const { data: dc } = await admin.from("cases")
    .select("id,status,amount_recovered,overdue_amount,risk_score,risk_band")
    .eq("channel", "digital").eq("status", "new").order("risk_score", { ascending: true }).limit(1);
   const { data: rahulRow } = await admin.from("profiles").select("id").eq("full_name", "Rahul Shinde").single();
  const { data: fc } = await admin.from("cases")
    .select("id,overdue_amount")
    .eq("assigned_agent_id", rahulRow?.id ?? "")
    .eq("status", "assigned").order("risk_score", { ascending: true }).limit(1);
  if (!dc?.length || !fc?.length) { check("test cases exist (run npm run engine:run)", false); process.exit(1); }
  const orig = dc[0];
  const caseId = orig.id as string;
  const fieldCaseId = fc[0].id as string;
  const D = Number(orig.overdue_amount);

  const ids = [caseId, fieldCaseId];
  const before: Record<string, Set<string>> = {};
  for (const t of ["nudges", "payments", "case_events"]) for (const id of ids) {
    const { data } = await admin.from(t).select("id").eq("case_id", id);
    before[`${t}:${id}`] = new Set((data ?? []).map((r: { id: string }) => r.id));
  }
  async function cleanup() {
    for (const t of ["nudges", "payments", "case_events"]) for (const id of ids) {
      const { data } = await admin.from(t).select("id").eq("case_id", id);
      const del = (data ?? []).map((r: { id: string }) => r.id).filter((x: string) => !before[`${t}:${id}`].has(x));
      if (del.length) await admin.from(t).delete().in("id", del);
    }
    await admin.from("payment_events").delete().like("gateway_event_id", `evt_qa_${stamp}_%`);
    await admin.from("cases").update({
      status: orig.status, amount_recovered: orig.amount_recovered, risk_score: orig.risk_score, risk_band: orig.risk_band,
    }).eq("id", caseId);
  }
  async function newPayment(amount: number, tag: string) {
    const id = randomUUID();
    const link = `plink_QA_${stamp}_${tag}`;
    const { error } = await admin.from("payments").insert({
      id, case_id: caseId, amount, method: "payment_link", status: "initiated", gateway_order_id: link,
    });
    if (error) throw error;
    return { id, link };
  }
  const caseRow = async () => (await admin.from("cases").select("status,amount_recovered").eq("id", caseId).single()).data;
  const payRow = async (id: string) =>
    (await admin.from("payments").select("status,gateway_payment_id,receipt_no,confirmed_at,method,failure_reason").eq("id", id).single()).data;

  const a1 = 500;
  const a2 = Math.round((D - a1) * 100) / 100;

  try {
    // 1. Webhook authenticity
    const dummy = paidEvent("plink_none", "pay_none", 100, "none");
    check("a webhook with no signature is rejected", (await send(dummy, evt("x0"), { signature: null })).status === 400);
    check("a webhook signed with the wrong secret is rejected",
      (await send(dummy, evt("x1"), { signature: sign(JSON.stringify(dummy), "wrong-secret") })).status === 400);
    check("a signed webhook without an event id is rejected", (await send(dummy, null)).status === 400);
    const trace = await admin.from("payment_events").select("gateway_event_id").in("gateway_event_id", [evt("x0"), evt("x1")]);
    check("rejected webhooks leave nothing behind", (trace.data ?? []).length === 0);

    // 2. First, partial payment
    const p1 = await newPayment(a1, "1");
    const ev1 = paidEvent(p1.link, `pay_QA_${stamp}_1`, a1 * 100, p1.id);
    const s1 = await send(ev1, evt("1"));
    check("a signed 'paid' webhook confirms the payment", s1.status === 200 && s1.body?.result === "confirmed", JSON.stringify(s1.body));
    const r1 = await payRow(p1.id);
    check("the payment records the gateway id, method, time and a receipt number",
      r1?.status === "confirmed" && r1.gateway_payment_id === `pay_QA_${stamp}_1` && r1.method === "upi" &&
      !!r1.confirmed_at && /^RIQ-\d{8}-\d{6}$/.test(r1.receipt_no ?? ""), JSON.stringify(r1));
    const c1 = await caseRow();
    check("a partial payment is recorded but does not mark the case paid",
      Number(c1?.amount_recovered) === a1 && c1?.status !== "paid", JSON.stringify(c1));

    // 3. Replays and double posting
    check("replaying the same webhook is reported as a duplicate", (await send(ev1, evt("1"))).body?.result === "duplicate");
    check("the same payment under a new event id is not posted twice",
      (await send(ev1, evt("1b"))).body?.result === "already_confirmed");
    const dupIns = await admin.from("payments").insert({
      case_id: caseId, amount: 1, method: "upi", status: "confirmed",
      gateway_order_id: `plink_QA_${stamp}_dup`, gateway_payment_id: `pay_QA_${stamp}_1`, confirmed_at: new Date().toISOString(),
    });
    check("the database rejects a duplicate gateway payment id", dupIns.error?.code === "23505", dupIns.error?.code ?? "no error");
    check("recovered amount is unchanged after replays", Number((await caseRow())?.amount_recovered) === a1);

    // 4. Expired link
    const p3 = await newPayment(100, "3");
    const s4 = await send(closedEvent("payment_link.expired", p3.link, p3.id), evt("3"));
    const r3 = await payRow(p3.id);
    check("an expired link marks the pending payment failed",
      s4.body?.result === "failed" && r3?.status === "failed" && r3.failure_reason === "link_expired", JSON.stringify(r3));

    // 5. Wrong amount, unknown link
    const p2 = await newPayment(a2, "2");
    const s5 = await send(paidEvent(p2.link, `pay_QA_${stamp}_2`, a2 * 100 - 100, p2.id), evt("2a"));
    check("a webhook with the wrong amount is not confirmed",
      s5.body?.result === "mismatch" && (await payRow(p2.id))?.status === "initiated" && (await caseRow())?.status !== "paid");
    const s6 = await send(paidEvent(`plink_QA_${stamp}_nope`, `pay_QA_${stamp}_9`, 100, randomUUID()), evt("9"));
    check("a webhook for an unknown link is reported as unmatched", s6.body?.result === "unmatched");

    // 6. Final payment completes the case
    check("the case is still not paid before the final confirmation", (await caseRow())?.status !== "paid");
    const s7 = await send(paidEvent(p2.link, `pay_QA_${stamp}_2`, a2 * 100, p2.id), evt("2b"));
    check("the final payment is confirmed and reports full recovery",
      s7.body?.result === "confirmed" && s7.body.fully_recovered === true, JSON.stringify(s7.body));
    const cf = await caseRow();
    check("the case becomes paid only after confirmed payments cover it",
      cf?.status === "paid" && Math.abs(Number(cf.amount_recovered) - D) < 0.01, JSON.stringify(cf));
    const evs = await admin.from("case_events").select("event_type").eq("case_id", caseId)
      .in("event_type", ["payment_confirmed", "payment_amount_mismatch", "payment_failed"]);
    const kinds = (evs.data ?? []).map((e: { event_type: string }) => e.event_type).sort().join(",");
    check("each step is recorded on the case timeline",
      kinds === "payment_amount_mismatch,payment_confirmed,payment_confirmed,payment_failed", kinds);

    // 7. begin_payment rules (field case, Rahul's own)
    const agentC = await as("rahul.shinde@recoveriq.demo");
    const rahul = await uid(agentC);
    const pooja = await uid(await as("pooja.jadhav@recoveriq.demo"));
    const vikram = await uid(await as("vikram.joshi@recoveriq.demo"));
    const fieldOd = Number(fc[0].overdue_amount);
    const begin = (actor: string, amount: number) =>
      admin.rpc("begin_payment" as never, { p_payment_id: randomUUID(), p_case_id: fieldCaseId, p_amount: amount, p_actor: actor } as never);

    const tooMuch = await begin(rahul, fieldOd + 1);
    check("collecting more than the remaining amount is refused", /exceeds/i.test(tooMuch.error?.message ?? ""), tooMuch.error?.message ?? "no error");
    const b1 = await begin(rahul, 700);
    const d1 = b1.data as unknown as { payment_id: string; reused: boolean } | null;
    check("the assigned agent can begin a payment", !b1.error && d1?.reused === false, b1.error?.message ?? "");
    const b2 = await begin(rahul, 700);
    const d2 = b2.data as unknown as { payment_id: string; reused: boolean } | null;
    check("a double tap reuses the same payment", d2?.reused === true && d2.payment_id === d1?.payment_id);
    const cb = await admin.from("payments").select("created_by").eq("id", d1?.payment_id ?? "").single();
    check("the payment records who started it", cb.data?.created_by === rahul);
    const other = await begin(pooja, 700);
    check("another agent cannot begin a payment on this case", other.error?.code === "42501", other.error?.code ?? "no error");
    const l1 = await begin(vikram, 700);
    check("an L1 manager cannot begin a payment", l1.error?.code === "42501", l1.error?.code ?? "no error");

    // 8. The browser can never confirm or mark paid
    const mine = await agentC.from("cases").select("id").limit(1);
    const upd = await agentC.from("cases").update({ status: "paid" }).eq("id", mine.data![0].id);
    check("an agent cannot mark a case paid", upd.error?.code === "42501", upd.error?.code ?? "no error");
    const insP = await agentC.from("payments").insert({
      case_id: mine.data![0].id, amount: 1, method: "upi", status: "confirmed", gateway_order_id: `x_${stamp}`,
    });
    check("an agent cannot insert a payment", insP.error?.code === "42501", insP.error?.code ?? "no error");
    const pe = await agentC.from("payment_events").select("gateway_event_id").limit(1);
    check("an agent cannot read raw gateway events", !!pe.error || (pe.data ?? []).length === 0);
  } finally {
    await new Promise((r) => setTimeout(r, 3000)); // let background receipt nudges finish before cleanup
    await cleanup();
  }

  const end = await caseRow();
  check("test data cleaned up and the case restored",
    end?.status === orig.status && Number(end?.amount_recovered) === Number(orig.amount_recovered), JSON.stringify(end));
  console.log(failed ? "\nSOME CHECKS FAILED" : "\nALL CHECKS PASSED");
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});