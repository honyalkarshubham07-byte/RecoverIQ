import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";

config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const password = process.env.SEED_PASSWORD!;
const BASE = process.env.VERIFY_BASE_URL ?? "http://localhost:3000";
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, service, opts);

let failed = false;
const check = (name: string, ok: boolean, detail = "") => {
  if (!ok) failed = true;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  " + detail : ""}`);
};

async function login(email: string) {
  const c = createClient(url, anon, opts);
  const { data, error } = await c.auth.signInWithPassword({ email, password });
  if (error || !data.session) throw new Error(`login failed for ${email}`);
  return { client: c, token: data.session.access_token, id: data.user.id };
}

const blob = (bytes: number, type = "audio/webm") => new Blob([new Uint8Array(bytes)], { type });

async function post(token: string | null, f: { audio?: Blob | null; language?: string }) {
  const form = new FormData();
  if (f.audio) form.append("audio", f.audio, "note.webm");
  if (f.language !== undefined) form.append("language", f.language);
  const res = await fetch(`${BASE}/api/notes/transcribe`, {
    method: "POST",
    headers: token ? { authorization: `Bearer ${token}` } : {},
    body: form,
  });
  let body: { text?: string; language?: string; provider?: string; error?: string } | null = null;
  try { body = await res.json(); } catch { /* not JSON */ }
  return { status: res.status, body };
}

async function main() {
  try { await fetch(BASE, { method: "HEAD" }); } catch {
    console.error(`Cannot reach ${BASE}. Start the app with "npm run dev" in another terminal.`);
    process.exit(1);
  }

  const rahul = await login("rahul.shinde@recoveriq.demo");
  const neha = await login("neha.patil@recoveriq.demo");

  const { data: prior } = await admin.from("transcriptions").select("id").eq("user_id", rahul.id);
  const before = new Set((prior ?? []).map((r: { id: string }) => r.id));

  try {
    check("a request with no credentials is refused", (await post(null, { audio: blob(1000), language: "mr" })).status === 401);
    check("a manager cannot use voice transcription", (await post(neha.token, { audio: blob(1000), language: "mr" })).status === 403);
    const ok = await post(rahul.token, { audio: blob(4000), language: "mr" });
    if (ok.body?.provider !== "mock") {
      // Throw (not process.exit) so the cleanup in "finally" still runs.
      throw new Error('The dev server is not using the mock provider. Set SPEECH_PROVIDER=mock in .env.local and restart "npm run dev".');
    }
    check("an agent gets a transcript back", ok.status === 200 && !!ok.body?.text, JSON.stringify(ok.body));
    check("short language codes are accepted and normalised", ok.body?.language === "mr-IN", ok.body?.language ?? "");

    const kn = await post(rahul.token, { audio: blob(4000, "audio/mp4"), language: "kn-IN" });
    check("Kannada and MP4/AAC audio are accepted", kn.status === 200 && kn.body?.language === "kn-IN", JSON.stringify(kn.body));

    check("a missing audio file is rejected", (await post(rahul.token, { language: "hi" })).status === 400);
    check("an unsupported language is rejected", (await post(rahul.token, { audio: blob(1000), language: "fr" })).status === 400);
    check("an oversized upload is rejected", (await post(rahul.token, { audio: blob(3 * 1024 * 1024), language: "hi" })).status === 413);
    check("a non-audio file is rejected", (await post(rahul.token, { audio: blob(1000, "text/plain"), language: "hi" })).status === 415);

      const logged = await admin.from("transcriptions").select("id,provider,audio_bytes,chars,status")
      .eq("user_id", rahul.id).eq("audio_bytes", 4000);
    const mine = (logged.data ?? []).filter((r: { id: string }) => !before.has(r.id)); // only rows created by this run
    check("each request is logged with metadata only",
      mine.length === 2 && mine.every((r: { provider: string; status: string; chars: number | null }) =>
        r.provider === "mock" && r.status === "ok" && (r.chars ?? 0) > 0), JSON.stringify(mine[0]));
    const peek = await rahul.client.from("transcriptions").select("id").limit(1);
    check("an agent cannot read the transcription log directly", peek.error?.code === "42501", peek.error?.code ?? "no error");

    await admin.from("transcriptions").insert(
      Array.from({ length: 30 }, () => ({ user_id: rahul.id, provider: "mock", audio_bytes: 1, status: "ok" })),
    );
    check("too many requests in ten minutes are rate limited", (await post(rahul.token, { audio: blob(1000), language: "hi" })).status === 429);
  } finally {
    const { data: after } = await admin.from("transcriptions").select("id").eq("user_id", rahul.id);
    const del = (after ?? []).map((r: { id: string }) => r.id).filter((id: string) => !before.has(id));
    if (del.length) await admin.from("transcriptions").delete().in("id", del);
  }

  console.log(failed ? "\nSOME CHECKS FAILED" : "\nALL CHECKS PASSED");
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});