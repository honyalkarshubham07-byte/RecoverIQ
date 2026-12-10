import { createClient } from "@supabase/supabase-js";
import { createHmac } from "node:crypto";
import { config } from "dotenv";

config({ path: ".env.local" });

const id = process.argv[2];
if (!id) throw new Error("Usage: npm run simulate:payment -- <payment-id>");
const BASE = process.env.VERIFY_BASE_URL ?? "http://localhost:3000";
const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
if (!secret) throw new Error("RAZORPAY_WEBHOOK_SECRET is not set");

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function main() {
  const { data: p } = await admin.from("payments").select("id,amount,status,gateway_order_id").eq("id", id).single();
  if (!p) throw new Error("No such payment");
  if (p.status !== "initiated") throw new Error(`Payment is already ${p.status}`);
  if (p.gateway_order_id.startsWith("pending:")) throw new Error("This payment has no gateway link yet");

  const paise = Math.round(Number(p.amount) * 100);
  const event = {
    event: "payment_link.paid",
    payload: {
      payment_link: { entity: { id: p.gateway_order_id, reference_id: p.id, amount: paise, amount_paid: paise, status: "paid" } },
      payment: { entity: { id: `pay_SIM_${Date.now()}`, amount: paise, status: "captured", captured: true, method: "upi" } },
    },
  };
  const raw = JSON.stringify(event);
  const res = await fetch(`${BASE}/api/webhooks/razorpay`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-razorpay-signature": createHmac("sha256", secret!).update(raw).digest("hex"),
      "x-razorpay-event-id": `evt_sim_${Date.now()}`,
    },
    body: raw,
  });
  console.log(res.status, await res.text());
}

main().catch((e) => { console.error(e); process.exit(1); });