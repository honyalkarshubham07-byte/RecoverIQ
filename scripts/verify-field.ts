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

async function as(email: string) {
  const c = createClient(url, anon, opts);
  const { error } = await c.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`login failed for ${email}`);
  return c;
}
const uid = async (c: SupabaseClient) => (await c.auth.getUser()).data.user!.id;

// India Standard Time helpers (no DST, fixed +05:30)
const IST_MS = 5.5 * 3600 * 1000;
const istDay = (daysAgo: number) => new Date(Date.now() + IST_MS - daysAgo * 86400000).toISOString().slice(0, 10);
const at = (daysAgo: number, hhmm: string) => new Date(`${istDay(daysAgo)}T${hhmm}:00+05:30`).toISOString();

const TABLES = ["case_events", "risk_scores", "visits", "call_logs", "borrower_notes", "promises_to_pay", "disputes", "payments"];

async function main() {
  const agentC = await as("rahul.shinde@recoveriq.demo");
  const pooja = await as("pooja.jadhav@recoveriq.demo");
  const neha = await as("neha.patil@recoveriq.demo");
  const sanjay = await as("sanjay.bhosale@recoveriq.demo");
  const vikram = await as("vikram.joshi@recoveriq.demo");
  const suresh = await as("suresh.gowda@recoveriq.demo");
  const me = await uid(agentC);
  const nehaId = await uid(neha);

  // Lowest-risk assigned case with no contact history (so the score has room to rise)
  const { data: cands } = await agentC.from("cases")
    .select("id,status,contact_attempts,channel,assigned_agent_id,risk_score,risk_band,overdue_amount")
    .eq("status", "assigned").eq("contact_attempts", 0)
    .order("risk_score", { ascending: true }).limit(1);
  if (!cands?.length) {
    check("an assigned case with no contact history exists for rahul.shinde (run npm run engine:run)", false);
    process.exit(1);
  }
  const orig = cands[0];
  const caseId = orig.id as string;
  const od = Number(orig.overdue_amount);

  const before: Record<string, Set<string>> = {};
  for (const t of TABLES) {
    const { data } = await admin.from(t).select("id").eq("case_id", caseId);
    before[t] = new Set((data ?? []).map((r: { id: string }) => r.id));
  }

  async function cleanup() {
    for (const t of TABLES) {
      const { data } = await admin.from(t).select("id").eq("case_id", caseId);
      const del = (data ?? []).map((r: { id: string }) => r.id).filter((id: string) => !before[t].has(id));
      if (del.length) await admin.from(t).delete().in("id", del);
    }
    await admin.from("cases").update({
      status: orig.status, contact_attempts: orig.contact_attempts, channel: orig.channel,
      assigned_agent_id: orig.assigned_agent_id, risk_score: orig.risk_score, risk_band: orig.risk_band,
    }).eq("id", caseId);
  }

  const pos = { lat: 18.5308, lng: 73.8475 };
  const attempts = async () =>
    (await admin.from("cases").select("contact_attempts,status").eq("id", caseId).single()).data;

  try {
    // 1. Check-in during permitted hours
    const v1 = randomUUID();
    const ins = await agentC.from("visits").insert({
      id: v1, case_id: caseId, agent_id: me, checked_in_at: at(1, "11:00"), ...pos, accuracy_m: 12, outcome: "met_borrower",
    });
    check("agent can check in during permitted hours", !ins.error, ins.error?.message ?? "");
    const c1 = await attempts();
    check("check-in counts as a contact and moves the case to in_progress",
      c1?.contact_attempts === 1 && c1?.status === "in_progress", JSON.stringify(c1));

    // 2. Offline sync: duplicate, quiet hours, call, voice note, unknown kind
    const callId = randomUUID(), noteId = randomUUID(), lateId = randomUUID();
    const batch = [
      { kind: "visit", id: v1, case_id: caseId, checked_in_at: at(1, "11:00"), ...pos, accuracy_m: 12, outcome: "met_borrower" },
      { kind: "visit", id: lateId, case_id: caseId, checked_in_at: at(1, "21:30"), ...pos, outcome: "not_home" },
      { kind: "call", id: callId, case_id: caseId, called_at: at(1, "12:00"), duration_s: 95, outcome: "connected" },
      { kind: "note", id: noteId, case_id: caseId, body: "Salary delayed this month, will pay next week", language: "mr", source: "voice", recorded_at: new Date().toISOString() },
      { kind: "teleport", id: randomUUID() },
    ];
    type Res = { status: string; error?: string };
    const s1 = ((await rpc(agentC, "sync_agent_batch", { p_items: batch })).data ?? []) as Res[];
    check("sync: a retried visit is reported as duplicate", s1[0]?.status === "duplicate", s1[0]?.status);
    check("sync: a visit in quiet hours is rejected", s1[1]?.status === "rejected" && /not permitted/i.test(s1[1]?.error ?? ""), s1[1]?.error);
    check("sync: a call within hours is accepted", s1[2]?.status === "accepted", s1[2]?.error ?? s1[2]?.status);
    check("sync: a voice note is accepted", s1[3]?.status === "accepted", s1[3]?.error ?? s1[3]?.status);
    check("sync: an unknown item kind is rejected", s1[4]?.status === "rejected", s1[4]?.status);
    check("rejected and duplicate items do not count as contacts", (await attempts())?.contact_attempts === 2);

    const s2 = ((await rpc(agentC, "sync_agent_batch", { p_items: batch })).data ?? []) as Res[];
    check("re-syncing the whole batch is safe",
      s2[0]?.status === "duplicate" && s2[1]?.status === "rejected" && s2[2]?.status === "duplicate" &&
      s2[3]?.status === "duplicate" && s2[4]?.status === "rejected", s2.map((x) => x.status).join(","));
    check("re-sync does not change the contact count", (await attempts())?.contact_attempts === 2);

    // 3. Contact window edges and time sanity
    const base = { case_id: caseId, agent_id: me, ...pos };
    const early = await agentC.from("visits").insert({ id: randomUUID(), ...base, checked_in_at: at(1, "06:00") });
    check("a visit before 08:00 is rejected", early.error?.code === "23514", early.error?.message ?? "no error");
    const edge = await agentC.from("visits").insert({ id: randomUUID(), ...base, checked_in_at: at(1, "19:00") });
    check("a visit at exactly 19:00 is rejected", edge.error?.code === "23514", edge.error?.message ?? "no error");
    const future = await agentC.from("visits").insert({ id: randomUUID(), ...base, checked_in_at: new Date(Date.now() + 2 * 3600e3).toISOString() });
    check("a future-dated visit is rejected", future.error?.code === "23514" && /future/i.test(future.error?.message ?? ""), future.error?.message ?? "no error");
    const old = await agentC.from("visits").insert({ id: randomUUID(), ...base, checked_in_at: at(10, "11:00") });
    check("a visit older than the offline limit is rejected", old.error?.code === "23514" && /older/i.test(old.error?.message ?? ""), old.error?.message ?? "no error");

    // 4. Who may log activity
    const other = await pooja.from("visits").insert({ id: randomUUID(), case_id: caseId, agent_id: await uid(pooja), checked_in_at: at(1, "15:00"), ...pos });
    check("another agent cannot log a visit on this case", other.error?.code === "23514", other.error?.code ?? "no error");
    const mgr = await neha.from("visits").insert({ id: randomUUID(), case_id: caseId, agent_id: nehaId, checked_in_at: at(1, "15:00"), ...pos });
    check("a manager cannot log field activity as an agent", mgr.error?.code === "23514", mgr.error?.message ?? "no error");
    check("another agent cannot log a visit on this case", other.error?.code === "23514", other.error?.code ?? "no error");
    const sent = await agentC.from("borrower_notes").insert({
      id: randomUUID(), case_id: caseId, agent_id: me, body: "x", language: "en", source: "typed", sentiment: 1,
    } as never);
    check("a client cannot set note sentiment", sent.error?.code === "42501", sent.error?.code ?? "no error");

    // 5. Daily cap (visit 11:00 + call 12:00 so far)
    const third = await agentC.from("visits").insert({ id: randomUUID(), ...base, checked_in_at: at(1, "18:59") });
    check("a visit at 18:59 is allowed (third contact of the day)", !third.error, third.error?.message ?? "");
    const fourth = await agentC.from("call_logs").insert({
      id: randomUUID(), case_id: caseId, agent_id: me, called_at: at(1, "13:00"), duration_s: 10, outcome: "no_answer",
    });
    check("the fourth contact of the day is blocked by the cap",
      fourth.error?.code === "23514" && /limit/i.test(fourth.error?.message ?? ""), fourth.error?.message ?? "no error");
    const nextDay = await agentC.from("call_logs").insert({
      id: randomUUID(), case_id: caseId, agent_id: me, called_at: at(2, "11:00"), duration_s: 30, outcome: "connected",
    });
    check("the cap is per day (the day before is unaffected)", !nextDay.error, nextDay.error?.message ?? "");

    // 6. Promises to pay
    const tomorrow = istDay(-1);
    const pId = randomUUID();
    const pr = await agentC.from("promises_to_pay").insert({ id: pId, case_id: caseId, promised_date: tomorrow, promised_amount: 1000, created_by: me });
    check("agent can record a promise to pay", !pr.error, pr.error?.message ?? "");
    check("recording a promise sets the case to promise_made", (await attempts())?.status === "promise_made");
    const dup = await agentC.from("promises_to_pay").insert({ id: randomUUID(), case_id: caseId, promised_date: tomorrow, promised_amount: 500, created_by: me });
    check("a second open promise is rejected", dup.error?.code === "23514" && /open promise/i.test(dup.error?.message ?? ""), dup.error?.message ?? "no error");
    const big = await agentC.from("promises_to_pay").insert({ id: randomUUID(), case_id: caseId, promised_date: tomorrow, promised_amount: od + 1, created_by: me });
    check("a promise above the overdue amount is rejected", big.error?.code === "23514" && /exceed/i.test(big.error?.message ?? ""), big.error?.message ?? "no error");
    const past = await agentC.from("promises_to_pay").insert({ id: randomUUID(), case_id: caseId, promised_date: istDay(2), promised_amount: 500, created_by: me });
    check("a promise dated in the past is rejected", past.error?.code === "23514" && /past/i.test(past.error?.message ?? ""), past.error?.message ?? "no error");

    // 7. Broken promise: detection, next action, rescoring
    await admin.from("promises_to_pay").update({ promised_date: istDay(1) }).eq("id", pId);
    const sw1 = (await rpc(admin, "sweep_promises")).data as { kept: number; broken: number };
    check("an overdue unpaid promise is marked broken", sw1?.broken === 1, JSON.stringify(sw1));
    const pStat = await admin.from("promises_to_pay").select("status").eq("id", pId).single();
    check("the promise status is 'broken'", pStat.data?.status === "broken");
    check("the case returns to in_progress for follow-up", (await attempts())?.status === "in_progress");
    const ev = await admin.from("case_events").select("payload").eq("case_id", caseId).eq("event_type", "promise_broken");
    check("the broken promise records a next action", ev.data?.[0]?.payload?.next_action === "follow_up_visit", JSON.stringify(ev.data?.[0]?.payload));
    const lr = await admin.from("risk_scores").select("reasons").eq("case_id", caseId).order("computed_at", { ascending: false }).limit(1).single();
    const bp = (lr.data?.reasons as { factor: string; points: number }[] | undefined)?.find((x) => x.factor === "broken_promises");
    check("the risk score is recomputed and explains the broken promise", !!bp && bp.points > 0, JSON.stringify(bp));
    const sw2 = (await rpc(admin, "sweep_promises")).data as { kept: number; broken: number };
    check("a second sweep changes nothing", sw2?.broken === 0 && sw2?.kept === 0, JSON.stringify(sw2));

    // 8. Kept promise: confirmed payment inside the window
    const p2 = randomUUID();
    const pr2 = await agentC.from("promises_to_pay").insert({ id: p2, case_id: caseId, promised_date: tomorrow, promised_amount: 500, created_by: me });
    check("a new promise can be recorded after the old one resolved", !pr2.error, pr2.error?.message ?? "");
    const stamp = Date.now();
    // confirmed_at is set one minute ahead to avoid clock skew between this machine and the database
    await admin.from("payments").insert({
      case_id: caseId, amount: 500, method: "upi", status: "confirmed",
      gateway_order_id: `order_QAF_${stamp}`, gateway_payment_id: `pay_QAF_${stamp}`,
      confirmed_at: new Date(stamp + 60_000).toISOString(),
    });
    const sw3 = (await rpc(admin, "sweep_promises")).data as { kept: number; broken: number };
    const p2Stat = await admin.from("promises_to_pay").select("status").eq("id", p2).single();
    check("a promise covered by a confirmed payment is marked kept", sw3?.kept === 1 && p2Stat.data?.status === "kept", JSON.stringify(sw3));

    // 9. Disputes
    const dId = randomUUID();
    const d1 = await agentC.from("disputes").insert({ id: dId, case_id: caseId, raised_by: me, reason: "Borrower says the October EMI was already paid" });
    check("agent can raise a dispute", !d1.error, d1.error?.message ?? "");
    const dRow = await admin.from("disputes").select("owner_id,status").eq("id", dId).single();
    check("the dispute is routed to the branch's L2 manager", dRow.data?.owner_id === nehaId, JSON.stringify(dRow.data));
    check("raising a dispute sets the case to dispute", (await attempts())?.status === "dispute");
    const d2 = await agentC.from("disputes").insert({ id: randomUUID(), case_id: caseId, raised_by: me, reason: "Second dispute at the same time" });
    check("a second open dispute is rejected", d2.error?.code === "23505", d2.error?.code ?? "no error");
    const rA = await rpc(agentC, "resolve_dispute", { p_dispute_id: dId, p_outcome: "resolved", p_note: "agent should not do this" });
    check("an agent cannot resolve a dispute", rA.error?.code === "42501", rA.error?.code ?? "no error");
    const rS = await rpc(sanjay, "resolve_dispute", { p_dispute_id: dId, p_outcome: "resolved", p_note: "wrong branch manager" });
    check("a manager of another branch cannot resolve it", rS.error?.code === "42501", rS.error?.code ?? "no error");
    const rN0 = await rpc(neha, "resolve_dispute", { p_dispute_id: dId, p_outcome: "resolved", p_note: "" });
    check("a resolution note is required", !!rN0.error, rN0.error?.message ?? "no error");
    const rN = await rpc(neha, "resolve_dispute", { p_dispute_id: dId, p_outcome: "resolved", p_note: "Receipt checked, EMI was paid on 9 Oct" });
    const after = await admin.from("disputes").select("status").eq("id", dId).single();
    check("the owning manager can resolve it", !rN.error && after.data?.status === "resolved", rN.error?.message ?? "");
    check("resolving returns the case to in_progress", (await attempts())?.status === "in_progress");

    // 10. Worklist and visibility
    const wl = await agentC.from("case_worklist").select("next_action,last_contact_at").eq("id", caseId).single();
    check("the worklist shows last contact and a next action", !!wl.data?.next_action && !!wl.data?.last_contact_at, JSON.stringify(wl.data));
    const vCount = async (c: SupabaseClient) => (await c.from("visits").select("id", { count: "exact", head: true }).eq("case_id", caseId)).count ?? 0;
    check("the L1 manager of the region sees the visits", (await vCount(vikram)) >= 2);
    check("the L1 manager of another region sees none", (await vCount(suresh)) === 0);
        // 11. contacts_today and contact_cap on the worklist
    const wlA = await agentC.from("case_worklist").select("contacts_today,contact_cap").eq("id", caseId).single();
    check("contacts from earlier days do not count toward today",
      wlA.data?.contacts_today === 0 && wlA.data?.contact_cap === 3, JSON.stringify(wlA.data));
    const nowIst = new Date(Date.now() + IST_MS);
    const istHours = nowIst.getUTCHours() + nowIst.getUTCMinutes() / 60;
    if (istHours > 8.1 && istHours < 18.9) {
      const todayVisit = await agentC.from("visits").insert({
        id: randomUUID(), case_id: caseId, agent_id: me,
        checked_in_at: new Date(Date.now() - 60_000).toISOString(), ...pos, outcome: "not_home",
      });
      check("a visit today can be logged inside the window", !todayVisit.error, todayVisit.error?.message ?? "");
      const wlB = await agentC.from("case_worklist").select("contacts_today").eq("id", caseId).single();
      check("contacts_today counts today's visit", wlB.data?.contacts_today === 1, JSON.stringify(wlB.data));
    } else {
      console.log("SKIP  same-day visit check (outside the 08:00-19:00 contact window right now)");
    }
  } finally {
    await cleanup();
  }

  const end = await attempts();
  check("test data cleaned up and the case restored",
    end?.contact_attempts === orig.contact_attempts && end?.status === orig.status, JSON.stringify(end));
  console.log(failed ? "\nSOME CHECKS FAILED" : "\nALL CHECKS PASSED");
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});