import "server-only";
import { SttError, type SpeechProvider } from "./types";

const ENDPOINT = "https://api.sarvam.ai/speech-to-text";

export const sarvamProvider: SpeechProvider = {
  name: "sarvam",
  async transcribe({ audio, filename, language }) {
    const key = process.env.SARVAM_API_KEY;
    if (!key) throw new SttError("unavailable", "SARVAM_API_KEY is not set");

    const form = new FormData();
    form.append("file", audio, filename);
    form.append("language_code", language);
    // No model or mode sent: the API defaults give a plain transcript in the speaker's own language and script.

    let res: Response;
    try {
      res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "api-subscription-key": key },
        body: form,
        cache: "no-store",
        signal: AbortSignal.timeout(25_000),
      });
    } catch {
      throw new SttError("unavailable", "Speech service did not respond");
    }

    const body = (await res.json().catch(() => null)) as {
      transcript?: string;
      language_code?: string | null;
      error?: { code?: string };
    } | null;

    if (!res.ok) {
      const code = body?.error?.code ?? "";
      console.error("sarvam stt error", res.status, code); // status and code only, never content
      if (res.status === 400 || res.status === 422) throw new SttError("rejected", "Audio could not be processed");
      if (res.status === 429 || code === "rate_limit_exceeded_error" || code === "insufficient_quota_error") {
        throw new SttError("busy", "Speech service is busy");
      }
      throw new SttError("unavailable", "Speech service error");
    }

    const text = (body?.transcript ?? "").trim();
    if (!text) throw new SttError("no_speech", "No speech detected");
    return { text, language: body?.language_code ?? null };
  },
};