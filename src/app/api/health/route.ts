import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const { error } = await createAdminClient().from("regions").select("id", { count: "exact", head: true });
  return Response.json(
    { status: error ? "degraded" : "ok", database: error ? "down" : "ok", time: new Date().toISOString() },
    { status: error ? 503 : 200, headers: { "Cache-Control": "no-store" } },
  );
}