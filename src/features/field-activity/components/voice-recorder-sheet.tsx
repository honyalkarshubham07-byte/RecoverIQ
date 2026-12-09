"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Mic, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DemoDataBadge } from "@/components/ui/demo-badge";
import { SelectField } from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { TextareaField } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { useOnlineStatus } from "@/hooks/use-online-status";
import { noteSchema } from "@/features/cases/schemas";
import { offlineDb } from "@/lib/offline/db";
import { createClient } from "@/lib/supabase/client";

const MAX_RECORD_SECONDS = 29;
const MAX_AUDIO_BYTES = 2 * 1024 * 1024;

interface VoiceRecorderSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caseId: string;
  agentId: string;
  preferredLanguage: string;
  onTypeInstead: () => void;
}

export function VoiceRecorderSheet({
  open,
  onOpenChange,
  caseId,
  agentId,
  preferredLanguage,
  onTypeInstead,
}: VoiceRecorderSheetProps) {
  const router = useRouter();
  const { toast } = useToast();
  const isOnline = useOnlineStatus();

  const [recording, setRecording] = React.useState(false);
  const [seconds, setSeconds] = React.useState(0);
  const [transcribing, setTranscribing] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [transcript, setTranscript] = React.useState("");
  const [language, setLanguage] = React.useState(
    ["en", "hi", "mr", "kn", "gu"].includes(preferredLanguage)
      ? preferredLanguage
      : "en"
  );
  const [provider, setProvider] = React.useState<string | null>(null);
  const [recordedAt, setRecordedAt] = React.useState<string | null>(null);

  const mediaRecorderRef = React.useRef<MediaRecorder | null>(null);
  const chunksRef = React.useRef<BlobPart[]>([]);
  const timerRef = React.useRef<number | null>(null);

  const stopRecording = React.useCallback(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  }, []);

  React.useEffect(() => {
    return () => {
      stopRecording();
    };
  }, [stopRecording]);

  const startRecording = async () => {
    setError(null);
    setProvider(null);
    setTranscript("");

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setError("Audio recording is not supported on this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      const startedIso = new Date().toISOString();
      setRecordedAt(startedIso);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });

        if (blob.size === 0) {
          setError("No audio was captured. Try again or type instead.");
          return;
        }
        if (blob.size > MAX_AUDIO_BYTES) {
          setError("Audio clip exceeds 2 MB limit. Record a shorter clip.");
          return;
        }

        if (!isOnline && offlineDb) {
          await offlineDb.voiceClips.add({
            id: crypto.randomUUID(),
            case_id: caseId,
            blob,
            language,
            recorded_at: startedIso,
            status: "pending_transcription",
          });
          toast({
            title: "Transcription pending",
            description: "Clip saved offline and will transcribe when online.",
            tone: "info",
          });
          onOpenChange(false);
          return;
        }

        setTranscribing(true);
        try {
          const fd = new FormData();
          fd.append("audio", blob, "note.webm");
          fd.append("language", language);

          const res = await fetch("/api/notes/transcribe", {
            method: "POST",
            body: fd,
          });
          const json = (await res.json()) as {
            text?: string;
            language?: string;
            provider?: string;
            error?: string;
          };

          if (!res.ok || !json.text) {
            setError(
              json.error
                ? `Transcription unavailable (${json.error}). You can type instead.`
                : "Transcription failed. You can type instead."
            );
            return;
          }

          setTranscript(json.text);
          setProvider(json.provider ?? null);
          if (json.language) {
            const shortLang = json.language.split("-")[0];
            if (["en", "hi", "mr", "kn", "gu"].includes(shortLang)) {
              setLanguage(shortLang);
            }
          }
        } catch {
          setError("Network error while transcribing. You can type instead.");
        } finally {
          setTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setSeconds(0);

      timerRef.current = window.setInterval(() => {
        setSeconds((prev) => {
          if (prev + 1 >= MAX_RECORD_SECONDS) {
            stopRecording();
            return MAX_RECORD_SECONDS;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      setError("Microphone permission denied. Allow access or type instead.");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = noteSchema.safeParse({
      body: transcript,
      language,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Review the transcript before saving.");
      return;
    }

    setSaving(true);
    const supabase = createClient();
    const { error: dbError } = await supabase.from("borrower_notes").insert({
      id: crypto.randomUUID(),
      case_id: caseId,
      agent_id: agentId,
      body: parsed.data.body,
      language: parsed.data.language,
      source: "voice",
      recorded_at: recordedAt ?? new Date().toISOString(),
    });
    setSaving(false);

    if (dbError) {
      setError(dbError.message);
      return;
    }

    toast({ title: "Voice note saved", tone: "success" });
    setTranscript("");
    setProvider(null);
    onOpenChange(false);
    router.refresh();
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Voice note</SheetTitle>
          <SheetDescription>
            Record up to 29 seconds. Review and edit the transcript before saving.
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-4">
          <SelectField
            label="Language"
            value={language}
            onValueChange={setLanguage}
            disabled={recording || transcribing}
            options={[
              { value: "en", label: "English" },
              { value: "hi", label: "Hindi" },
              { value: "mr", label: "Marathi" },
              { value: "kn", label: "Kannada" },
              { value: "gu", label: "Gujarati" },
            ]}
          />

          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 p-3">
            <span className="text-sm font-medium tabular-nums">
              {recording
                ? `Recording: ${seconds}s / ${MAX_RECORD_SECONDS}s`
                : transcribing
                  ? "Transcribing audio..."
                  : "Ready to record"}
            </span>
            {recording ? (
              <Button
                type="button"
                variant="destructive"
                size="field"
                onClick={stopRecording}
              >
                <Square className="size-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Stop</span>
              </Button>
            ) : (
              <Button
                type="button"
                size="field"
                disabled={transcribing}
                onClick={startRecording}
              >
                <Mic className="size-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Record</span>
              </Button>
            )}
          </div>

          {error ? (
            <div className="space-y-2 rounded-lg border border-danger/30 bg-danger-soft p-3 text-sm text-danger-ink">
              <p role="alert">{error}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onOpenChange(false);
                  onTypeInstead();
                }}
              >
                Type instead
              </Button>
            </div>
          ) : null}

          {transcript ? (
            <form onSubmit={handleSave} className="space-y-3">
              {provider === "mock" ? <DemoDataBadge label="Demo transcript" /> : null}
              <TextareaField
                label="Editable transcript"
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                maxLength={4000}
                required
              />
              <SheetFooter>
                <Button type="submit" size="field" disabled={saving}>
                  {saving ? "Saving..." : "Save voice note"}
                </Button>
              </SheetFooter>
            </form>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
