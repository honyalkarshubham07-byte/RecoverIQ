"use client";

import { CloudOff, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <EmptyState
          icon={CloudOff}
          message="You are currently offline. Reconnect to load new cases or sync queued field activity."
          action={
            <Button
              type="button"
              size="field"
              onClick={() => window.location.reload()}
            >
              <RefreshCw className="size-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Try again</span>
            </Button>
          }
        />
      </div>
    </main>
  );
}
