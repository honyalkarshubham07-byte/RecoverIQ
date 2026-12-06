import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { runNudgeCycle } from "@/lib/nudges/dispatch";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorised(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) return false;
  const supplied = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1] ?? "";
  const a = Buffer.from(supplied);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function handle(request: Request) {
  if (!authorised(request)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const ids = new URL(request.url).searchParams.getAll("caseId");
  const parsed = z.array(z.string().uuid()).max(50).safeParse(ids);
  if (!parsed.success) return Response.json({ error: "invalid_case_id" }, { status: 400 });
  try {
    const result = await runNudgeCycle({ caseIds: parsed.data.length ? parsed.data : undefined });
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("nudge cycle failed", e instanceof Error ? e.message : e);
    return Response.json({ error: "cycle_failed" }, { status: 500 });
  }
}

export const GET = handle;  // Vercel Cron calls GET
export const POST = handle;