import "server-only";
import { mockProvider } from "./mock";
import { sarvamProvider } from "./sarvam";
import { SttError, type SpeechProvider } from "./types";

export function getSpeechProvider(): SpeechProvider {
  const explicit = process.env.SPEECH_PROVIDER;
  const chosen = explicit ?? (process.env.SARVAM_API_KEY ? "sarvam" : "mock");
  if (chosen === "sarvam") return sarvamProvider;
  if (chosen === "mock") {
    // The mock can only run in production if someone sets it on purpose.
    if (process.env.NODE_ENV === "production" && explicit !== "mock") {
      throw new SttError("unavailable", "No speech provider configured");
    }
    return mockProvider;
  }
  throw new SttError("unavailable", `Unknown speech provider: ${chosen}`);
}