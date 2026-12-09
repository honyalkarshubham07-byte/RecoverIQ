"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CloudOff, RefreshCw, Wifi } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useOnlineStatus } from "@/hooks/use-online-status";
import { offlineDb, type OfflineQueueItem } from "@/lib/offline/db";
import { syncOfflineQueue } from "@/lib/offline/sync";

export function OfflineQueueBanner() {
  const isOnline = useOnlineStatus();
  const router = useRouter();
  const { toast } = useToast();
  const [items, setItems] = React.useState<OfflineQueueItem[]>([]);
  const [syncing, setSyncing] = React.useState(false);

  const loadItems = React.useCallback(async () => {
    if (!offlineDb) return;
    const all = await offlineDb.queue.toArray();
    setItems(all);
  }, []);

  React.useEffect(() => {
    void loadItems();
  }, [loadItems]);

  const handleSync = React.useCallback(async () => {
    setSyncing(true);
    try {
      const res = await syncOfflineQueue();
      await loadItems();
      if (res.syncedCount > 0) {
        toast({
          title: `Synced ${res.syncedCount} offline item(s)`,
          tone: "success",
        });
        router.refresh();
      }
      if (res.rejectedCount > 0) {
        toast({
          title: `${res.rejectedCount} item(s) rejected`,
          description: "Review the error details below.",
          tone: "error",
        });
      }
    } catch (err) {
      toast({
        title: "Sync failed",
        description: err instanceof Error ? err.message : "Try again when online.",
        tone: "error",
      });
    } finally {
      setSyncing(false);
    }
  }, [loadItems, router, toast]);

  const pendingCount = items.filter((i) => i.status === "pending").length;
  const rejectedItems = items.filter((i) => i.status === "rejected");

  if (isOnline && pendingCount === 0 && rejectedItems.length === 0) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3.5 text-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {isOnline ? (
            <Wifi className="size-4 text-primary" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <CloudOff className="size-4 text-warning-ink" strokeWidth={1.75} aria-hidden="true" />
          )}
          <span className="font-medium">
            {isOnline
              ? `${pendingCount} pending offline item(s)`
              : "You are offline. Changes are queued locally."}
          </span>
        </div>

        {isOnline && pendingCount > 0 ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={syncing}
            onClick={handleSync}
          >
            <RefreshCw className="size-4" strokeWidth={1.75} aria-hidden="true" />
            <span>{syncing ? "Syncing..." : "Sync now"}</span>
          </Button>
        ) : null}
      </div>

      {rejectedItems.length > 0 ? (
        <ul className="space-y-1 border-t border-border pt-2 text-caption text-danger-ink">
          {rejectedItems.map((item) => (
            <li key={item.id}>
              {item.kind}: {item.error ?? "Rejected by server"}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
