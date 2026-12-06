import { createHmac, timingSafeEqual } from "node:crypto";
import { after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { queueReceiptNudges } from "@/lib/nudges/dispatch";
import type { Json } from "@/types/database";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function validSignature(raw: Buffer, signature: string | null, secret: string) {
  if (!signature || !/^[0-9a-f]{64}$/i.test(signature)) return false;
  const expected = createHmac("sha256", secret).update(raw).digest();
  const supplied = Buffer.from(signature, "hex");
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return new Response("webhook not configured", { status: 500 });

  const raw = Buffer.from(await request.arrayBuffer());
  if (!validSignature(raw, request.headers.get("x-razorpay-signature"), secret)) {
    return new Response("invalid signature", { status: 400 });
  }
  const eventId = request.headers.get("x-razorpay-event-id");
  if (!eventId) return new Response("missing event id", { status: 400 });

  let event: Json;
  try {
    event = JSON.parse(raw.toString("utf8")) as Json;
  } catch {
    return new Response("invalid body", { status: 400 });
  }

  const { data, error } = await createAdminClient().rpc("apply_payment_event", {
    p_event_id: eventId,
    p_event: event,
  });
  if (error) {
    console.error("apply_payment_event failed", eventId, error.message);
    return new Response("processing failed", { status: 500 });
  }

  const result = data as unknown as { result?: string; receipt_no?: string } | null;
  if (result?.result === "confirmed" && result.receipt_no) {
    const receiptNo = result.receipt_no;
    after(async () => {
      try {
        await queueReceiptNudges(receiptNo);
      } catch (e) {
        console.error("receipt nudge failed", e instanceof Error ? e.message : e);
      }
    });
  }
  return Response.json(data);
}