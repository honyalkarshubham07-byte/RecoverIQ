import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";

config({ path: ".env.local" });

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function call(fn: string, args: Record<string, unknown> = {}) {
  const { data, error } = await db.rpc(fn as never, args as never);
  if (error) throw error;
  return data;
}

async function main() {
  console.log("score_cases   ", await call("score_cases"));
  console.log("allocate_cases", await call("allocate_cases"));
  const { data } = await db
    .from("agent_workload")
    .select("full_name,active_cases,max_active_cases,home_pincode")
    .order("full_name");
  console.table(data);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});