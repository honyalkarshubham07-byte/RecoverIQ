import { createClient, type SupabaseClient } from "@supabase/supabase-js";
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
const call = async (fn: string, args: object = {}) => {
  const { data, error } = await rpc(admin, fn, args);
  if (error) throw error;
  return data as unknown as Record<string, number>;
};

async function as(email: string) {
  const c = createClient(url, anon, opts);
  const { error } = await c.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`login failed for ${email}`);
  return c;
}

async function main() {
  const { data: thrRow } = await admin.from("config").select("value").eq("key", "field_risk_threshold").single();
  const thr = Number(thrRow!.value);

  // 1. Engine is idempotent
  await call("score_cases");
  await call("allocate_cases");
  const again = await call("score_cases");
  const again2 = await call("allocate_cases");
  check("a second engine run changes nothing", again.scored === 0 && again2.allocated === 0, JSON.stringify({ again, again2 }));

  // 2. Scoring and routing
  const { data: rows } = await admin
    .from("cases")
    .select("id,status,channel,risk_score,assigned_agent_id,branch_id")
    .not("status", "in", "(paid,closed)")
    .limit(5000);
  const open = rows ?? [];
  check("every open case is scored 0-100",
    open.length > 0 && open.every((r) => r.risk_score !== null && r.risk_score >= 0 && r.risk_score <= 100), `open=${open.length}`);
  check("channel follows the threshold",
    open.every((r) => r.channel === (r.risk_score! >= thr ? "field" : "digital")), `threshold=${thr}`);

  const field = open.filter((r) => r.channel === "field");
  check("every field case has an agent", field.length > 0 && field.every((r) => r.assigned_agent_id), `field=${field.length}`);
  check("digital cases have no agent", open.filter((r) => r.channel === "digital").every((r) => !r.assigned_agent_id));

  const { data: agents } = await admin.from("profiles").select("id,branch_id").eq("role", "agent");
  const { data: aps } = await admin.from("agent_profiles").select("agent_id,max_active_cases");
  const branchOf = new Map(agents!.map((a) => [a.id, a.branch_id]));
  const maxOf = new Map(aps!.map((a) => [a.agent_id, a.max_active_cases]));
  check("agents only receive cases from their own branch",
    field.every((r) => branchOf.get(r.assigned_agent_id!) === r.branch_id));
  const load = new Map<string, number>();
  for (const r of open) if (r.assigned_agent_id) load.set(r.assigned_agent_id, (load.get(r.assigned_agent_id) ?? 0) + 1);
  check("no agent is over capacity", [...load].every(([id, n]) => n <= (maxOf.get(id) ?? 0)));

  // 3. Explainability: score equals the sum of its stored reasons
  const sample = open.slice(0, 25).map((r) => r.id);
  const { data: rs } = await admin.from("risk_scores")
    .select("case_id,score,reasons,computed_at").in("case_id", sample).order("computed_at", { ascending: false });
  const latest = new Map<string, { score: number; reasons: unknown }>();
  for (const s of rs ?? []) if (!latest.has(s.case_id)) latest.set(s.case_id, s);
  const sumOk = [...latest.values()].every((s) => {
    const pts = (s.reasons as unknown as { points: number }[]).reduce((a, x) => a + x.points, 0);
    return Math.round(pts) === s.score;
  });
  check("score equals the sum of its stored reasons", latest.size === sample.length && sumOk, `${latest.size}/${sample.length}`);

  // 4. Learning inputs move the score, and it recovers
  const { data: nonAgent } = await admin
  .from("profiles")
  .select("id")
  .in("role", ["l2_manager", "l1_manager", "executive"])
  .limit(1)
  .single();
const creatorId = nonAgent?.id ?? agents![0].id;
  const target = open.find((r) => r.channel === "digital" && r.status === "new");
  if (!target) {
    check("a digital case exists for the broken-promise test", false);
  } else {
    const before = target.risk_score!;
    try {
      // --- CHANGE ONLY THIS BLOCK ---
      const futureDate = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
let insError: string | null = null;
for (let i = 0; i < 3; i++) {
  const ins = await admin
    .from("promises_to_pay")
    .insert({
      case_id: target.id,
      promised_date: futureDate,
      promised_amount: 1000,
      created_by: creatorId,
    })
    .select("id")
    .single();
  if (ins.error) {
    insError = ins.error.message;
    break;
  }
  const upd = await admin
    .from("promises_to_pay")
    .update({ status: "broken" })
    .eq("id", ins.data.id);
  if (upd.error) {
    insError = upd.error.message;
    break;
  }
}
check("test promises inserted", !insError, insError ?? "");
      // --- END OF CHANGE ---

      await call("score_cases", { p_case_ids: [target.id] });
      const { data: t2 } = await admin.from("cases").select("risk_score").eq("id", target.id).single();
      check("broken promises raise the score", t2!.risk_score! > before, `before=${before} after=${t2?.risk_score}`);
      const { data: lr } = await admin.from("risk_scores").select("reasons")
        .eq("case_id", target.id).order("computed_at", { ascending: false }).limit(1).single();
      const bp = (lr!.reasons as unknown as { factor: string; points: number }[]).find((x) => x.factor === "broken_promises");
      check("the new score explains why", !!bp && bp.points > 0, JSON.stringify(bp));
    } finally {
      await admin.from("promises_to_pay").delete().eq("case_id", target.id);
      await call("score_cases", { p_case_ids: [target.id] });
    }
    const { data: t3 } = await admin.from("cases").select("risk_score,channel,assigned_agent_id").eq("id", target.id).single();
    check("score recovers once the promises are gone",
      t3!.risk_score === before && t3!.channel === "digital" && !t3!.assigned_agent_id);
  }
  // 5. Reassignment rules
  const { data: br } = await admin.from("branches").select("id,name");
  const puneId = br!.find((b) => b.name === "Pune - Shivajinagar")!.id;
  const nagpurId = br!.find((b) => b.name === "Nagpur - Sitabuldi")!.id;
  const puneCase = field.find((r) => r.branch_id === puneId);
  const nagpurCase = open.find((r) => r.branch_id === nagpurId);
  const nagpurAgent = agents!.find((a) => a.branch_id === nagpurId);
  const otherPuneAgent = puneCase && agents!.find((a) => a.branch_id === puneId && a.id !== puneCase.assigned_agent_id);

  if (!puneCase || !nagpurCase || !nagpurAgent || !otherPuneAgent) {
    check("test data for reassignment exists (a Pune field case, a Nagpur case, agents)", false);
  } else {
    const agentC = await as("rahul.shinde@recoveriq.demo");
    const l2 = await as("neha.patil@recoveriq.demo");
    const args = { p_case_id: puneCase.id, p_agent_id: otherPuneAgent.id, p_reason: "Workload rebalancing" };

    const r1 = await rpc(agentC, "reassign_case", args);
    check("an agent cannot reassign", r1.error?.code === "42501", r1.error?.code ?? "no error");
    const r2 = await rpc(l2, "reassign_case", { ...args, p_reason: "" });
    check("a reason is required", !!r2.error, r2.error?.message ?? "no error");
    const r3 = await rpc(l2, "reassign_case", { p_case_id: nagpurCase.id, p_agent_id: nagpurAgent.id, p_reason: "Out of scope test" });
    check("L2 cannot touch another branch's case", r3.error?.code === "42501", r3.error?.code ?? "no error");
    const r4 = await rpc(l2, "reassign_case", { ...args, p_agent_id: nagpurAgent.id });
    check("L2 cannot assign an agent from another branch", !!r4.error, r4.error?.message ?? "no error");
    const r5 = await rpc(l2, "reassign_case", args);
    const { data: moved } = await admin.from("cases").select("assigned_agent_id").eq("id", puneCase.id).single();
    check("L2 can reassign within the branch", !r5.error && moved?.assigned_agent_id === otherPuneAgent.id, r5.error?.message ?? "");
    const { data: ev } = await admin.from("case_events").select("event_type,actor_id")
      .eq("case_id", puneCase.id).eq("event_type", "reassigned");
    check("the reassignment is recorded with the actor", !!ev?.length && ev.every((e) => e.actor_id));
    await rpc(l2, "reassign_case", { p_case_id: puneCase.id, p_agent_id: puneCase.assigned_agent_id, p_reason: "Restore after test" });
  }

  // 6. Visibility
  const agentC = await as("rahul.shinde@recoveriq.demo");
  const me = (await agentC.auth.getUser()).data.user!.id;
  const mine = await agentC.from("cases").select("assigned_agent_id");
  const expected = (await admin.from("cases").select("id", { count: "exact", head: true }).eq("assigned_agent_id", me)).count ?? 0;
  check("an agent sees exactly their own cases",
    (mine.data?.length ?? 0) === expected && (mine.data ?? []).every((c) => c.assigned_agent_id === me), `got ${mine.data?.length}, expected ${expected}`);

  const exec = await as("anita.kulkarni@recoveriq.demo");
  const wl = await exec.from("agent_workload").select("agent_id", { count: "exact", head: true });
  check("the executive sees every agent's workload", wl.count === agents!.length, `got ${wl.count}, expected ${agents!.length}`);

  console.log(failed ? "\nSOME CHECKS FAILED" : "\nALL CHECKS PASSED");
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});