"use client";

import { RouteErrorView } from "@/components/layout/route-boundaries";

export default function ExecutiveError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <RouteErrorView reset={reset} />;
}
