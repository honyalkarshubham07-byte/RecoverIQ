import "server-only";

export class SendError extends Error {
  constructor(
    public retryable: boolean,
    public code: string,
  ) {
    super(code);
  }
}

export async function sendSms(args: { to: string; body: string }): Promise<{ id: string | null }> {
  const provider = process.env.SMS_PROVIDER ?? (process.env.TEXTBEE_API_KEY ? "textbee" : "console");
  if (provider === "console") {
    console.log(`[sms:console] to=******${args.to.slice(-4)} chars=${args.body.length}`);
    return { id: `console-${Date.now()}` };
  }
  if (provider !== "textbee") throw new SendError(false, "unknown_sms_provider");

  const key = process.env.TEXTBEE_API_KEY;
  if (!key) throw new SendError(false, "sms_not_configured");

  let res: Response;
  try {
    res = await fetch("https://api.textbee.dev/api/v1/gateway/send-sms", {
      method: "POST",
      headers: { "x-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({
        recipients: [args.to],
        message: args.body,
        ...(process.env.TEXTBEE_DEVICE_ID ? { deviceId: process.env.TEXTBEE_DEVICE_ID } : {}),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new SendError(true, "sms_network_error");
  }

  const body = (await res.json().catch(() => null)) as { data?: { success?: boolean; smsBatchId?: string } } | null;
  if (res.ok && body?.data?.success !== false) return { id: body?.data?.smsBatchId ?? null };

  console.error("textbee error", res.status); // status only, never content
  if (res.status === 429) throw new SendError(false, "sms_quota_exhausted"); // daily/monthly limit: retrying now won't help
  if (res.status === 401 || res.status === 403) throw new SendError(false, "sms_auth_error");
  if (res.status >= 500) throw new SendError(true, "sms_provider_error");
  throw new SendError(false, "sms_rejected");
}

export async function sendEmail(args: {
  to: string;
  subject: string;
  text: string;
  html: string;
  idempotencyKey: string;
}): Promise<{ id: string | null }> {
  const provider = process.env.EMAIL_PROVIDER ?? (process.env.RESEND_API_KEY ? "resend" : "console");
  if (provider === "console") {
    console.log(`[email:console] to=***@${args.to.split("@")[1] ?? "?"} subject="${args.subject}"`);
    return { id: `console-${Date.now()}` };
  }
  if (provider !== "resend") throw new SendError(false, "unknown_email_provider");

  const key = process.env.RESEND_API_KEY;
  if (!key) throw new SendError(false, "email_not_configured");

  let res: Response;
  try {
    res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "Idempotency-Key": args.idempotencyKey, // a retry can never send the same email twice
        "User-Agent": "recoveriq/1.0",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM ?? "RecoverIQ <onboarding@resend.dev>",
        to: [args.to],
        subject: args.subject,
        text: args.text,
        html: args.html,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new SendError(true, "email_network_error");
  }

  const body = (await res.json().catch(() => null)) as { id?: string } | null;
  if (res.ok) return { id: body?.id ?? null };

  console.error("resend error", res.status);
  if (res.status === 429 || res.status >= 500) throw new SendError(true, "email_provider_error");
  if (res.status === 401) throw new SendError(false, "email_auth_error");
  throw new SendError(false, "email_rejected"); // includes the sandbox "own address only" restriction
}