import { FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DemoDataBadgeProps {
  className?: string;
  label?: string;
}

/**
 * Small, honest indicator shown when config key `demo_data` is true
 * or when a demo/mock provider is active (e.g. mock speech transcription).
 */
export function DemoDataBadge({
  className,
  label = "Demo data",
}: DemoDataBadgeProps) {
  return (
    <span
      data-slot="demo-badge"
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-warning/40 bg-warning-soft px-2.5 py-0.5 text-caption font-medium text-warning-ink whitespace-nowrap",
        className
      )}
    >
      <FlaskConical className="size-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
