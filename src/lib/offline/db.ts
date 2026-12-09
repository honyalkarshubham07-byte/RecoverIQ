import Dexie, { type EntityTable } from "dexie";

export type OfflineQueueKind = "visit" | "call" | "note" | "promise";

export interface OfflineQueueItem {
  id: string;
  kind: OfflineQueueKind;
  case_id: string;
  recorded_at: string;
  payload: Record<string, unknown>;
  status: "pending" | "rejected";
  error?: string;
}

export interface OfflineVoiceClip {
  id: string;
  case_id: string;
  blob: Blob;
  language: string;
  recorded_at: string;
  status: "pending_transcription" | "transcribed" | "failed";
  transcript?: string;
  provider?: string;
  error?: string;
}

export interface CachedCaseItem {
  id: string;
  cachedAt: number;
  data: Record<string, unknown>;
}

class RecoverIQOfflineDB extends Dexie {
  cases!: EntityTable<CachedCaseItem, "id">;
  queue!: EntityTable<OfflineQueueItem, "id">;
  voiceClips!: EntityTable<OfflineVoiceClip, "id">;

  constructor() {
    super("recoveriq_offline");
    this.version(1).stores({
      cases: "id, cachedAt",
      queue: "id, kind, case_id, recorded_at, status",
      voiceClips: "id, case_id, recorded_at, status",
    });
  }
}

export const offlineDb =
  typeof window !== "undefined" ? new RecoverIQOfflineDB() : null;

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

export async function pruneExpiredCachedCases(): Promise<void> {
  if (!offlineDb) return;
  const cutoff = Date.now() - TWENTY_FOUR_HOURS_MS;
  await offlineDb.cases.where("cachedAt").below(cutoff).delete();
}

export async function clearOfflineStore(): Promise<void> {
  if (!offlineDb) return;
  await Promise.all([
    offlineDb.cases.clear(),
    offlineDb.queue.clear(),
    offlineDb.voiceClips.clear(),
  ]);
}
