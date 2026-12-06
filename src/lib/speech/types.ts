export type SttLanguage = "hi-IN" | "mr-IN" | "kn-IN" | "gu-IN" | "en-IN" | "unknown";

export type SttInput = { audio: Blob; filename: string; language: SttLanguage };
export type SttResult = { text: string; language: string | null };

export class SttError extends Error {
  constructor(
    public kind: "rejected" | "busy" | "unavailable" | "no_speech",
    message: string,
  ) {
    super(message);
  }
}

export type SpeechProvider = {
  name: string;
  transcribe(input: SttInput): Promise<SttResult>;
};