import { createClient } from "@/lib/supabase/client";
import type { Json } from "@/types/database";
import { offlineDb } from "./db";

export interface SyncBatchResultItem {
  id: string;
  kind: string;
  status: "accepted" | "duplicate" | "rejected";
  error?: string;
}

export async function syncOfflineQueue(): Promise<{
  syncedCount: number;
  rejectedCount: number;
}> {
  if (!offlineDb) {
    return { syncedCount: 0, rejectedCount: 0 };
  }

  const pending = await offlineDb.queue
    .where("status")
    .equals("pending")
    .sortBy("recorded_at");

  if (pending.length === 0) {
    return { syncedCount: 0, rejectedCount: 0 };
  }

  const batch = pending.slice(0, 200);
  const p_items = batch.map((item) => ({
    kind: item.kind,
    id: item.id,
    case_id: item.case_id,
    ...item.payload,
  }));

  const supabase = createClient();
  const { data, error } = await supabase.rpc("sync_agent_batch", {
    p_items: p_items as unknown as Json,
  });

  if (error) {
    throw new Error(error.message);
  }

  const results = Array.isArray(data)
    ? (data as unknown as SyncBatchResultItem[])
    : [];

  let syncedCount = 0;
  let rejectedCount = 0;

  for (const res of results) {
    if (res.status === "accepted" || res.status === "duplicate") {
      await offlineDb.queue.delete(res.id);
      syncedCount += 1;
    } else if (res.status === "rejected") {
      await offlineDb.queue.update(res.id, {
        status: "rejected",
        error: res.error ?? "Rejected by server",
      });
      rejectedCount += 1;
    }
  }

  return { syncedCount, rejectedCount };
}
