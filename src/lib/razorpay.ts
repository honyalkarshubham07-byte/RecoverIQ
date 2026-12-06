import "server-only";

export type PaymentLink = { id: string; short_url: string; status: string };

export async function createPaymentLink(args: {
  amountRupees: number;
  referenceId: string;
  description: string;
  expireInHours?: number;
}): Promise<PaymentLink> {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) throw new Error("Razorpay is not configured");

  const res = await fetch("https://api.razorpay.com/v1/payment_links", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64"),
    },
    body: JSON.stringify({
      amount: Math.round(args.amountRupees * 100), // paise
      currency: "INR",
      accept_partial: false,
      reference_id: args.referenceId, // our payment id; lets the webhook match even if our update failed
      description: args.description,
      expire_by: Math.floor(Date.now() / 1000) + (args.expireInHours ?? 48) * 3600,
      // We send all messages ourselves so quiet hours, caps and consent always apply.
      notify: { sms: false, email: false },
      reminder_enable: false,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });

  const body = (await res.json().catch(() => null)) as
    | { id?: string; short_url?: string; status?: string; error?: { description?: string } }
    | null;
  if (!res.ok || !body?.id || !body?.short_url) {
    throw new Error(body?.error?.description ?? `Razorpay error ${res.status}`);
  }
  return { id: body.id, short_url: body.short_url, status: body.status ?? "created" };
}