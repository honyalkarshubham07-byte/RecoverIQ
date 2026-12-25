import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const json = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// Last imports. Row-level security scopes it: an executive sees all, an L1 manager sees their own.
export async function GET() {
  const p = await getProfile();
  if (!p) return json({ error: "unauthorized" }, 401);
  if (p.role !== "executive" && p.role !== "l1_manager") return json({ error: "forbidden" }, 403);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("import_runs")
    .select("id, filename, rows_total, inserted, updated, unchanged, rejected, skipped_invalid, created_at")
    .order("created_at", { ascending: false })
    .limit(10);
  if (error) return json({ error: "unavailable" }, 503);
  return json({ runs: data ?? [] });
}
