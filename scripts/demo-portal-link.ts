// Prints a working borrower link for a demo case.
// Usage:  npm run demo:link -- https://recoveriq-liart.vercel.app
//         npm run demo:link -- https://recoveriq-liart.vercel.app --phone 9876543210
// With --phone, that demo borrower's registered phone is set to YOUR number so the code can reach you.
// Add the same number to DEMO_LIVE_PHONES on Vercel (the demo guard blocks every other number).
import { createClient } from "@supabase/supabase-js";
import { createHash, randomBytes } from "node:crypto";
import { config } from "dotenv";

config({ path: ".env.local" });

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function main() {
  const args = process.argv.slice(2);
  const base = (args.find((a) => a.startsWith("http")) ?? "").replace(/\/$/, "");
  if (!base.startsWith("https://") && !base.startsWith("http://localhost")) {
    console.error("Give the app address first, for example: npm run demo:link -- https://recoveriq-liart.vercel.app");
    process.exit(1);
  }
  const pi = args.indexOf("--phone");
  const rawPhone = pi >= 0 ? (args[pi + 1] ?? "") : "";
  const digits = rawPhone.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
  if (pi >= 0 && !/^[6-9]\d{9}$/.test(digits)) {
    console.error("--phone must be a 10-digit Indian mobile number, for example --phone 9876543210");
    process.exit(1);
  }

  // an open digital case with a clear amount to show
  const { data: cs, error } = await admin.from("cases").select("id, borrower_id, account_masked, overdue_amount, amount_recovered, status")
    .eq("channel", "digital").in("status", ["new", "digital_nudged"])
    .order("overdue_amount", { ascending: false }).limit(1);
  if (error || !cs?.length) { console.error("No open digital case found. Run: npm run seed:activity -- --reset --yes"); process.exit(1); }
  const c = cs[0];

  if (pi >= 0) {
    const full = `+91${digits}`;
    const a = await admin.from("borrower_pii").update({ phone: full }).eq("borrower_id", c.borrower_id);
    const b = await admin.from("borrowers").update({ masked_phone: `******${digits.slice(-4)}` }).eq("id", c.borrower_id);
    if (a.error || b.error) { console.error("Could not set the phone:", a.error?.message ?? b.error?.message); process.exit(1); }
    console.log(`Phone for this demo borrower set to ******${digits.slice(-4)}.`);
    console.log(`Add ${full} to DEMO_LIVE_PHONES on Vercel (same format as the existing entries), then redeploy.`);
  }

  const token = randomBytes(32).toString("base64url");
  const { error: e2 } = await admin.rpc("portal_issue_link", { p_case_id: c.id, p_token_hash: createHash("sha256").update(token).digest("hex") });
  if (e2) { console.error("Could not issue the link:", e2.message); process.exit(1); }

  const remaining = Math.max(Number(c.overdue_amount) - Number(c.amount_recovered), 0);
  console.log(`\nDemo case: account ${c.account_masked}, remaining Rs ${remaining.toLocaleString("en-IN")}`);
  console.log(`Borrower link (valid 7 days):\n\n  ${base}/p/${token}\n`);
  console.log("Open it in a private window. The 6-digit code goes to the borrower's registered phone only if that number is on");
  console.log("the DEMO_LIVE_PHONES allowlist; otherwise the page says no real message was sent.");
}
main().catch((e) => { console.error(e); process.exit(1); });
