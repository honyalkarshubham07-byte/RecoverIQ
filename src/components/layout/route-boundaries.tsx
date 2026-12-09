"use client";

import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, SkeletonBlock } from "@/components/ui/states";

export function RouteLoadingView() {
  return (
    <div className="flex flex-col gap-4 p-4 md:p-6" aria-busy="true" aria-label="Loading">
      <div className="flex flex-col gap-2">
        <SkeletonBlock className="h-8 w-56" />
        <SkeletonBlock className="h-4 w-72" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SkeletonBlock className="h-28 w-full" />
        <SkeletonBlock className="h-28 w-full" />
        <SkeletonBlock className="h-28 w-full" />
        <SkeletonBlock className="h-28 w-full" />
      </div>
      <SkeletonBlock className="h-64 w-full" />
    </div>
  );
}

export function RouteErrorView({
  reset,
  message = "Something went wrong while loading this page. Please try again.",
}: {
  reset: () => void;
  message?: string;
}) {
  return (
    <div className="mx-auto max-w-xl p-4 md:p-6">
      <ErrorState message={message} onRetry={reset} />
    </div>
  );
}

export function RouteNotFoundView({
  homeHref = "/",
  homeLabel = "Go to home",
  message = "The requested page or record could not be found.",
}: {
  homeHref?: string;
  homeLabel?: string;
  message?: string;
}) {
  return (
    <div className="mx-auto max-w-xl p-4 md:p-6">
      <EmptyState
        icon={FileQuestion}
        message={message}
        action={
          <Button asChild variant="outline">
            <Link href={homeHref}>{homeLabel}</Link>
          </Button>
        }
      />
    </div>
  );
}
