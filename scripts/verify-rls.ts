import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";

config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const password = process.env.SEED_PASSWORD!;

const USERS = [
  { email: "rahul.shinde@recoveriq.demo", label: "Agent (Pune)", profiles: 1, seesAudit: false },
  { email: "neha.patil@recoveriq.demo", label: "L2 Manager (Pune)", profiles: 4, seesAudit: false },
  { email: "vikram.joshi@recoveriq.demo", label: "L1 Manager (Maharashtra)", profiles: 8, seesAudit: false },
  { email: "suresh.gowda@recoveriq.demo", label: "L1 Manager (Karnataka)", profiles: 7, seesAudit: false },
  { email: "anita.kulkarni@recoveriq.demo", label: "Executive", profiles: 23, seesAudit: true },
];

let failed = false;
const check = (name: string, ok: boolean, detail = "") => {
  if (!ok) failed = true;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  " + detail : ""}`);
};

async function main() {
  for (const u of USERS) {
    const c = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { error: se } = await c.auth.signInWithPassword({ email: u.email, password });
    if (se) { check(`${u.label}: login`, false, se.message); continue; }

    const prof = await c.from("profiles").select("id", { count: "exact", head: true });
    check(`${u.label}: sees ${u.profiles} profile(s)`, prof.count === u.profiles, `got ${prof.count}`);

    const audit = await c.from("audit_log").select("id", { count: "exact", head: true });
    check(`${u.label}: audit_log ${u.seesAudit ? "visible" : "hidden"}`,
      u.seesAudit ? (audit.count ?? 0) > 0 : (audit.count ?? 0) === 0, `got ${audit.count}`);

    const ins = await c.from("cases").insert({});
    check(`${u.label}: cannot insert cases`, ins.error?.code === "42501", ins.error?.code ?? "no error");

    const upd = await c.from("config").update({ value: 1 }).eq("key", "default_missed_emis");
    check(`${u.label}: cannot edit config`, upd.error?.code === "42501", upd.error?.code ?? "no error");
  }
  console.log(failed ? "\nSOME CHECKS FAILED" : "\nALL CHECKS PASSED");
  process.exit(failed ? 1 : 0);
}
main();