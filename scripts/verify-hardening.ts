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

type Chain = { ok: boolean; rows_total: number; legacy_rows: number; chain_rows: number; content_mismatches: number; broken_links: number; forks: number; genesis_rows: number; tail_matches_head: boolean };
const IST_MS = 5.5 * 3600 * 1000;
const istDay = (d: number) => new Date(Date.now() + IST_MS - d * 86400000).toISOString().slice(0, 10);

async function main() {
  const exec = await login("anita.kulkarni@recoveriq.demo");
  const neha = await login("neha.patil@recoveriq.demo");
  const rahul = await login("rahul.shinde@recoveriq.demo");
  const stamp = Date.now();

  // 1. Chain verification
  const v0 = (await rpc(exec.client, "verify_audit_chain")).data as Chain;
  check("the audit chain verifies for the executive", v0?.ok === true, JSON.stringify(v0));
  check("legacy and chained rows are counted separately", v0.rows_total === v0.legacy_rows + v0.chain_rows);
  check("an L2 manager cannot run the verifier", (await rpc(neha.client, "verify_audit_chain")).error?.code === "42501");

  // 2. Concurrent writers cannot fork the chain
  const probes = Array.from({ length: 25 }, (_, i) => ({ key: `qa_probe_${stamp}_${i}`, value: i, description: "qa" }));
  await Promise.all(probes.map((p) => admin.from("config").upsert(p)));
  await Promise.all(probes.map((p) => admin.from("config").delete().eq("key", p.key)));
  const v1 = (await rpc(admin, "verify_audit_chain")).data as Chain;
  check("50 concurrent audited writes leave the chain intact",
    v1.ok && v1.forks === 0 && v1.broken_links === 0 && v1.chain_rows >= v0.chain_rows + 50, JSON.stringify(v1));

  // 3. Free text never enters the audit log
  const { data: rc } = await admin.from("cases").select("id").eq("assigned_agent_id", rahul.id).in("status", ["assigned", "in_progress"]).limit(1);
  if (!rc?.length) { check("rahul has an open case for the redaction test", false); process.exit(1); }
  const caseId = rc[0].id as string;
  const { data: ev0 } = await admin.from("case_events").select("id").eq("case_id", caseId);
  const ev0Ids = new Set((ev0 ?? []).map((r: { id: string }) => r.id));
  const noteId = randomUUID();
  const secret = `TOP-SECRET-STATEMENT-${stamp}`;
  await admin.from("borrower_notes").insert({ id: noteId, case_id: caseId, agent_id: rahul.id, body: secret, language: "en", source: "typed" });
  const aud = await admin.from("audit_log").select("new_data").eq("entity", "borrower_notes").eq("entity_id", noteId);
  check("the audit log records a note without its text",
    (aud.data ?? []).length === 1 && aud.data![0].new_data.body === "[redacted]" && !JSON.stringify(aud.data).includes(secret));
  check("the note itself keeps its text", (await admin.from("borrower_notes").select("body").eq("id", noteId).single()).data?.body === secret);
  await admin.from("borrower_notes").delete().eq("id", noteId);
  const { data: ev1 } = await admin.from("case_events").select("id").eq("case_id", caseId);
  const evDel = (ev1 ?? []).map((r: { id: string }) => r.id).filter((id: string) => !ev0Ids.has(id));
  if (evDel.length) await admin.from("case_events").delete().in("id", evDel);

  // 4. Retention on a QA case
  const cfgRow = (await admin.from("config").select("value").eq("key", "retention").single()).data!.value as Record<string, number>;
  const row = {
    account_number: `QA-RET-${stamp}`, borrower_ref: `B-QA-RET-${stamp}`, full_name: "Retention Test", phone: "+910000099991",
    email: "ret@example.com", address: "1 QA Lane", city: "Pune", state: "Maharashtra", pincode: "411005", language: "en",
    branch_name: "Pune - Shivajinagar", product: "QA", emi_amount: 1000, outstanding_amount: 20000, overdue_amount: 3000,
    missed_emis: 3, overdue_since: istDay(60),
  };
  let qaCase: string | undefined, qaBorrower: string | undefined, qaAccount: string | undefined;
  try {
    const intake = (await rpc(admin, "intake_overdue_accounts", { p_rows: [row], p_actor: null })).data as { inserted: number };
    check("a QA case is created for the retention test", intake?.inserted === 1);
    const acct = (await admin.from("loan_accounts").select("id,borrower_id").eq("account_number", row.account_number).single()).data!;
    qaAccount = acct.id; qaBorrower = acct.borrower_id;
    qaCase = (await admin.from("cases").select("id").eq("account_id", acct.id).single()).data!.id as string;
    await admin.from("cases").update({ assigned_agent_id: rahul.id, status: "assigned" }).eq("id", qaCase);
    await admin.from("borrower_notes").insert({ id: randomUUID(), case_id: qaCase, agent_id: rahul.id, body: "Borrower will pay next week", language: "en", source: "typed" });
    await admin.from("payments").insert({ case_id: qaCase, amount: 3000, method: "upi", status: "confirmed",
      gateway_order_id: `plink_QA_RET_${stamp}`, gateway_payment_id: `pay_QA_RET_${stamp}`, receipt_no: `RIQ-QA-RET-${stamp}`, confirmed_at: new Date().toISOString() });
    const paid = await admin.from("cases").update({ status: "paid" }).eq("id", qaCase);
    check("the QA case is paid", !paid.error, paid.error?.message ?? "");

    const { data: open } = await admin.from("cases").select("id,borrower_id").eq("status", "new").neq("id", qaCase).limit(1);
    const openPii = (await admin.from("borrower_pii").select("phone").eq("borrower_id", open![0].borrower_id).single()).data?.phone;
    const countAnon = async () => (await admin.from("borrower_pii").select("borrower_id", { count: "exact", head: true }).not("anonymised_at", "is", null)).count ?? 0;
          const setZero = await admin.from("config").update({ value: { ...cfgRow, closed_case_days: 0 } }).eq("key", "retention");
    check("a structured config value can be updated", !setZero.error, setZero.error?.message ?? "");
    const refused = await rpc(admin, "apply_retention");
    check("a full retention run refuses a period below the safety floor", /safety floor/.test(refused.error?.message ?? ""), refused.error?.message ?? "no error");

    const before = await countAnon();
    const r1 = (await rpc(admin, "apply_retention", { p_case_ids: [qaCase] })).data as { pii_anonymised: number; notes_cleared: number };
    check("retention anonymises the closed borrower", r1?.pii_anonymised === 1 && r1.notes_cleared >= 1, JSON.stringify(r1));
    const pii = (await admin.from("borrower_pii").select("full_name,phone,email,address,anonymised_at").eq("borrower_id", qaBorrower!).single()).data;
    check("name, phone, email and address are removed",
      pii?.full_name === "Anonymised" && pii.phone === null && pii.email === null && pii.address === null && !!pii.anonymised_at, JSON.stringify(pii));
    const nb = await admin.from("borrower_notes").select("body").eq("case_id", qaCase);
    check("note text is cleared", (nb.data ?? []).every((n: { body: string }) => n.body === "[removed by retention policy]"));
    check("masked data survives for reporting", !!(await admin.from("borrowers").select("masked_name").eq("id", qaBorrower!).single()).data?.masked_name);
    check("exactly one borrower was anonymised", (await countAnon()) === before + 1);
    const r2 = (await rpc(admin, "apply_retention", { p_case_ids: [qaCase] })).data as { pii_anonymised: number };
    check("running retention again changes nothing", r2?.pii_anonymised === 0);
    const r3 = (await rpc(admin, "apply_retention", { p_case_ids: [open![0].id] })).data as { pii_anonymised: number };
    const openPiiAfter = (await admin.from("borrower_pii").select("phone").eq("borrower_id", open![0].borrower_id).single()).data?.phone;
    check("an open case keeps its borrower's data", r3?.pii_anonymised === 0 && openPiiAfter === openPii);
  } finally {
    await admin.from("config").update({ value: cfgRow }).eq("key", "retention");
    if (qaCase) { await admin.from("payments").delete().eq("case_id", qaCase); await admin.from("cases").delete().eq("id", qaCase); }
    if (qaAccount) await admin.from("loan_accounts").delete().eq("id", qaAccount);
    if (qaBorrower) { await admin.from("borrower_pii").delete().eq("borrower_id", qaBorrower); await admin.from("borrowers").delete().eq("id", qaBorrower); }
  }

  // 5. Old gateway payloads and transcription logs are purged by the scheduled run
  const old = new Date(Date.now() - 120 * 86400000).toISOString();
  const evtId = `evt_qa_old_${stamp}`;
  await admin.from("payment_events").insert({ gateway_event_id: evtId, payload: { x: 1, contact: "a@b.c" }, received_at: old });
  await admin.from("transcriptions").insert({ user_id: rahul.id, provider: "mock", audio_bytes: 1, status: "ok", created_at: old });
  const g = (await rpc(admin, "apply_retention")).data as { gateway_payloads_cleared: number; transcription_logs_deleted: number };
  const pe = (await admin.from("payment_events").select("payload").eq("gateway_event_id", evtId).single()).data;
  check("old gateway payloads are emptied", g.gateway_payloads_cleared >= 1 && JSON.stringify(pe?.payload) === "{}");
  check("old transcription logs are deleted", g.transcription_logs_deleted >= 1);
  await admin.from("payment_events").delete().eq("gateway_event_id", evtId);

  const vEnd = (await rpc(admin, "verify_audit_chain")).data as Chain;
  check("the chain is still intact after everything above", vEnd.ok === true, JSON.stringify(vEnd));
  console.log(failed ? "\nSOME CHECKS FAILED" : "\nALL CHECKS PASSED");
  process.exit(failed ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });