"use client";

import { RouteErrorView } from "@/components/layout/route-boundaries";

export default function ManagerError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <RouteErrorView reset={reset} />;
}
