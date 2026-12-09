"use client";

import * as React from "react";
import { createClient } from "@/lib/supabase/client";
import type {
  RealtimeChannel,
  RealtimePostgresChangesPayload,
} from "@supabase/supabase-js";

export type RealtimeEvent = "INSERT" | "UPDATE" | "DELETE" | "*";

export interface UseRealtimeTableOptions<T extends Record<string, unknown>> {
  table: string;
  schema?: string;
  event?: RealtimeEvent;
  filter?: string;
  enabled?: boolean;
  onChange: (payload: RealtimePostgresChangesPayload<T>) => void;
}

/**
 * Subscribes to Supabase Realtime postgres_changes for a single table
 * using the signed-in browser session and cleans up on unmount.
 */
export function useRealtimeTable<T extends Record<string, unknown>>({
  table,
  schema = "public",
  event = "*",
  filter,
  enabled = true,
  onChange,
}: UseRealtimeTableOptions<T>): void {
  const onChangeRef = React.useRef(onChange);

  React.useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  React.useEffect(() => {
    if (!enabled) {
      return;
    }

    const supabase = createClient();
    const channelName = `realtime:${schema}:${table}:${filter ?? "all"}:${crypto.randomUUID()}`;
    const baseChannel: RealtimeChannel = supabase.channel(channelName);

    const pgFilter = filter
      ? { event, schema, table, filter }
      : { event, schema, table };

    const channel = baseChannel
      .on(
        "postgres_changes",
        pgFilter as {
          event: "*";
          schema: string;
          table: string;
          filter?: string;
        },
        (payload: RealtimePostgresChangesPayload<T>) => {
          onChangeRef.current(payload);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [table, schema, event, filter, enabled]);
}
