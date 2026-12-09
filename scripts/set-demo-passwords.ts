import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";

config({ path: ".env.local" });

const password = process.env.NEW_DEMO_PASSWORD;
if (!password || password.length < 14) throw new Error("Set NEW_DEMO_PASSWORD (14+ characters) for this run only.");
const confirmed = process.argv.includes("--yes");

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function main() {
  const { data, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
  if (error) throw error;
  const demo = data.users.filter((u) => (u.email ?? "").endsWith("@recoveriq.demo"));
  console.log(`${demo.length} demo accounts found.`);
  if (!confirmed) { console.log("Dry run. Re-run with --yes to change their passwords."); return; }
  let done = 0;
  for (const u of demo) {
    const { error: e } = await admin.auth.admin.updateUserById(u.id, { password: password! });
    if (e) console.error(`FAILED ${u.email}: ${e.message}`); else done++;
  }
  console.log(`Passwords updated for ${done} of ${demo.length} accounts.`);
}

main().catch((e) => { console.error(e); process.exit(1); });