"use client";

import { RouteErrorView } from "@/components/layout/route-boundaries";

export default function AgentError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <RouteErrorView reset={reset} />;
}
