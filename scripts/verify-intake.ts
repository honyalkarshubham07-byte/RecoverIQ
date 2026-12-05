import { createClient } from "@supabase/supabase-js";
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

async function as(email: string) {
  const c = createClient(url, anon, opts);
  const { error } = await c.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`login failed for ${email}`);
  return c;
}

const countCases = async (col?: string, val?: string) => {
  let q = admin.from("cases").select("id", { count: "exact", head: true });
  if (col && val) q = q.eq(col, val);
  return (await q).count ?? 0;
};

async function cleanup() {
  const { data: accts } = await admin.from("loan_accounts").select("id,borrower_id").like("account_number", "QA-TEST-%");
  if (!accts?.length) return;
  const accountIds = accts.map((a) => a.id);
  const borrowerIds = accts.map((a) => a.borrower_id);
  const { data: cs } = await admin.from("cases").select("id").in("account_id", accountIds);
  const caseIds = (cs ?? []).map((c) => c.id);
  if (caseIds.length) {
    await admin.from("payments").delete().in("case_id", caseIds);
    await admin.from("cases").delete().in("id", caseIds);
  }
  await admin.from("loan_accounts").delete().in("id", accountIds);
  await admin.from("borrower_pii").delete().in("borrower_id", borrowerIds);
  await admin.from("borrowers").delete().in("id", borrowerIds);
}

const QA_ROW = {
  account_number: "QA-TEST-000001", borrower_ref: "B-QA-1", full_name: "Test Borrower",
  phone: "+910000099999", email: "qa@example.com", address: "1 QA Lane", city: "Pune",
  state: "Maharashtra", pincode: "411005", language: "en", branch_name: "Pune - Shivajinagar",
  product: "QA", emi_amount: 1000, outstanding_amount: 20000, overdue_amount: 3000,
  missed_emis: 3, overdue_since: "2026-09-01",
};

async function main() {
  await cleanup();

  const { data: branches } = await admin.from("branches").select("id,name");
  const { data: regions } = await admin.from("regions").select("id,name");
  const pune = branches!.find((b) => b.name === "Pune - Shivajinagar")!.id;
  const regionId = (n: string) => regions!.find((r) => r.name === n)!.id;

  // 1. One case per account
  const accounts = (await admin.from("loan_accounts").select("id", { count: "exact", head: true })).count ?? 0;
  const baseline = await countCases();
  check("cases equal accounts", accounts === baseline && baseline >= 150, `accounts=${accounts} cases=${baseline}`);

  try {
    // 2. Duplicates and idempotency
    const r1 = await admin.rpc("intake_overdue_accounts", { p_rows: [QA_ROW, QA_ROW], p_actor: null });
    check("same account twice in one batch gives 1 case", r1.data?.inserted === 1 && r1.data?.rejected === 0, JSON.stringify(r1.data));
    const r2 = await admin.rpc("intake_overdue_accounts", { p_rows: [QA_ROW], p_actor: null });
    check("re-import creates no new case", r2.data?.inserted === 0 && r2.data?.rejected === 0, JSON.stringify(r2.data));
    const bad = await admin.rpc("intake_overdue_accounts", {
      p_rows: [{ ...QA_ROW, account_number: "QA-TEST-BAD", borrower_ref: "B-QA-BAD", pincode: "123" }],
      p_actor: null,
    });
    check("invalid row is rejected, not stored", bad.data?.rejected === 1 && bad.data?.inserted === 0, JSON.stringify(bad.data?.errors?.[0]?.error));

    const { data: acct } = await admin.from("loan_accounts").select("id").eq("account_number", "QA-TEST-000001").single();
    const { data: caseRows } = await admin.from("cases").select("id,is_default").eq("account_id", acct!.id);
    check("exactly one case for the test account", caseRows?.length === 1);
    const caseId = caseRows![0].id;

    // 3. Configurable default rule
    check("3 missed EMIs flagged default (threshold 3)", caseRows![0].is_default === true);
    await admin.from("config").update({ value: 4 }).eq("key", "default_missed_emis");
    const c4 = await admin.from("cases").select("is_default").eq("id", caseId).single();
    check("raising threshold to 4 clears the flag", c4.data?.is_default === false);
    await admin.from("config").update({ value: 3 }).eq("key", "default_missed_emis");
    const c3 = await admin.from("cases").select("is_default").eq("id", caseId).single();
    check("restoring threshold to 3 sets the flag again", c3.data?.is_default === true);

    // 4. Paid / closed only after gateway confirmation
    const p1 = await admin.from("cases").update({ status: "paid" }).eq("id", caseId);
    check("cannot mark paid with no payment", p1.error?.code === "23514", p1.error?.code ?? "no error");
    const p2 = await admin.from("cases").update({ status: "closed" }).eq("id", caseId);
    check("cannot mark closed with no payment", p2.error?.code === "23514", p2.error?.code ?? "no error");
    await admin.from("payments").insert({ case_id: caseId, amount: 3000, method: "upi", status: "initiated", gateway_order_id: "order_QA_1" });
    const p3 = await admin.from("cases").update({ status: "paid" }).eq("id", caseId);
    check("an initiated payment is not enough", p3.error?.code === "23514", p3.error?.code ?? "no error");
    await admin.from("payments").insert({
      case_id: caseId, amount: 3000, method: "upi", status: "confirmed",
      gateway_order_id: "order_QA_2", gateway_payment_id: "pay_QA_1", confirmed_at: new Date().toISOString(),
    });
    const dup = await admin.from("payments").insert({
      case_id: caseId, amount: 3000, method: "upi", status: "confirmed",
      gateway_order_id: "order_QA_3", gateway_payment_id: "pay_QA_1",
    });
    check("duplicate gateway payment id is rejected", dup.error?.code === "23505", dup.error?.code ?? "no error");
    const p4 = await admin.from("cases").update({ status: "paid" }).eq("id", caseId);
    check("paid allowed after a confirmed payment", !p4.error, p4.error?.message ?? "");

    // 5. Visibility by role
    const total = await countCases();
    const puneCount = await countCases("branch_id", pune);
    const mahCount = await countCases("region_id", regionId("Maharashtra"));
    const karCount = await countCases("region_id", regionId("Karnataka"));

    const agent = await as("rahul.shinde@recoveriq.demo");
    const me = (await agent.auth.getUser()).data.user!.id;
    const a = await agent.from("cases").select("assigned_agent_id");
    check("agent sees only cases assigned to them", (a.data ?? []).every((c) => c.assigned_agent_id === me), `got ${a.data?.length}`);

    const l2 = await as("neha.patil@recoveriq.demo");
    const l2c = await l2.from("cases").select("branch_id");
    check("L2 Pune sees only Pune cases", l2c.data?.length === puneCount && l2c.data.every((c) => c.branch_id === pune), `got ${l2c.data?.length}, expected ${puneCount}`);
    const l2p = await l2.from("borrower_pii").select("borrower_id", { count: "exact", head: true });
    check("L2 Pune can read PII for its own cases", l2p.count === puneCount, `got ${l2p.count}`);

    const l1 = await as("vikram.joshi@recoveriq.demo");
    const l1c = await l1.from("cases").select("id", { count: "exact", head: true });
    check("L1 Maharashtra sees Maharashtra cases", l1c.count === mahCount, `got ${l1c.count}, expected ${mahCount}`);
    const l1p = await l1.from("borrower_pii").select("borrower_id", { count: "exact", head: true });
    check("L1 cannot read raw PII", l1p.count === 0, `got ${l1p.count}`);
    const ov = await l1.from("case_overview").select("masked_name,account_masked").limit(20);
    check("L1 sees masked names and accounts only", !!ov.data?.length && ov.data.every((r) => r.masked_name.includes("*") && r.account_masked.startsWith("XXXX")));

    const l1k = await as("suresh.gowda@recoveriq.demo");
    const kc = await l1k.from("cases").select("id", { count: "exact", head: true });
    check("L1 Karnataka sees Karnataka cases", kc.count === karCount, `got ${kc.count}, expected ${karCount}`);

    const exec = await as("anita.kulkarni@recoveriq.demo");
    const ec = await exec.from("cases").select("id", { count: "exact", head: true });
    check("Executive sees all cases", ec.count === total, `got ${ec.count}, expected ${total}`);
  } finally {
    await cleanup();
  }

  const after = await countCases();
  check("test data cleaned up", after === baseline, `before=${baseline} after=${after}`);
  console.log(failed ? "\nSOME CHECKS FAILED" : "\nALL CHECKS PASSED");
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});