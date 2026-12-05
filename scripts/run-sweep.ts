import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";

config({ path: ".env.local" });

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function main() {
  const { data, error } = await db.rpc("sweep_promises" as never, {} as never);
  if (error) throw error;
  console.log("sweep_promises", data);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});