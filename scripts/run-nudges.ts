import { config } from "dotenv";

config({ path: ".env.local" });

const BASE = process.env.VERIFY_BASE_URL ?? "http://localhost:3000";
const secret = process.env.CRON_SECRET;
if (!secret) throw new Error("Set CRON_SECRET (16+ characters) in .env.local");

async function main() {
  const qs = process.argv.slice(2).map((id) => `caseId=${encodeURIComponent(id)}`).join("&");
  const res = await fetch(`${BASE}/api/cron/nudges${qs ? `?${qs}` : ""}`, {
    method: "POST",
    headers: { authorization: `Bearer ${secret}` },
  });
  console.log(res.status, await res.text());
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});