export type NudgeChannel = "sms" | "email";

const last10 = (s: string) => s.replace(/\D/g, "").slice(-10);

export function demoAllows(
  channel: NudgeChannel,
  destination: string,
  env: Record<string, string | undefined> = process.env,
): { allowed: true } | { allowed: false; reason: string } {
  // Phone numbers from the demo dataset can never receive a real message, in any mode.
  if (channel === "sms" && /^\+?9100000/.test(destination.replace(/[\s-]/g, ""))) {
    return { allowed: false, reason: "fake_number" };
  }
  const demoOn = (env.DEMO_MODE ?? "true").toLowerCase() !== "false";
  if (!demoOn) return { allowed: true };

  if (channel === "sms") {
    const list = (env.DEMO_LIVE_PHONES ?? "").split(",").map((s) => last10(s.trim())).filter((s) => s.length === 10);
    return list.includes(last10(destination)) ? { allowed: true } : { allowed: false, reason: "demo_not_allowlisted" };
  }
  const emails = (env.DEMO_LIVE_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  return emails.includes(destination.trim().toLowerCase())
    ? { allowed: true }
    : { allowed: false, reason: "demo_not_allowlisted" };
}