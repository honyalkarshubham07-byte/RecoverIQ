import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Info,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const statusBadgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold leading-none whitespace-nowrap",
  {
    variants: {
      tone: {
        "risk-low":
          "border-[oklch(0.52_0.12_150_/_0.25)] bg-[oklch(0.52_0.12_150_/_0.12)] text-[oklch(0.32_0.10_150)]",
        "risk-medium":
          "border-[oklch(0.68_0.14_80_/_0.30)] bg-[oklch(0.68_0.14_80_/_0.14)] text-[oklch(0.38_0.11_75)]",
        "risk-high":
          "border-[oklch(0.60_0.16_50_/_0.28)] bg-[oklch(0.60_0.16_50_/_0.12)] text-[oklch(0.38_0.13_45)]",
        "risk-critical":
          "border-[oklch(0.52_0.19_27_/_0.28)] bg-[oklch(0.52_0.19_27_/_0.12)] text-[oklch(0.38_0.16_27)]",
        info:
          "border-[oklch(0.50_0.03_250_/_0.25)] bg-[oklch(0.50_0.03_250_/_0.10)] text-[oklch(0.34_0.03_250)]",
        paid:
          "border-[oklch(0.52_0.12_150_/_0.28)] bg-[oklch(0.52_0.12_150_/_0.12)] text-[oklch(0.32_0.10_150)]",
      },
    },
    defaultVariants: {
      tone: "info",
    },
  }
);

export type StatusTone = NonNullable<
  VariantProps<typeof statusBadgeVariants>["tone"]
>;

const DEFAULT_ICONS: Record<StatusTone, LucideIcon> = {
  "risk-low": ShieldCheck,
  "risk-medium": AlertTriangle,
  "risk-high": AlertTriangle,
  "risk-critical": AlertOctagon,
  info: Info,
  paid: CheckCircle2,
};

export interface StatusBadgeProps extends React.ComponentProps<"span"> {
  tone: StatusTone;
  label: string;
  icon?: LucideIcon;
}

/**
 * Semantic status/risk pill. Always renders an icon and visible text label.
 */
function StatusBadge({
  tone,
  label,
  icon,
  className,
  ...props
}: StatusBadgeProps) {
  const Icon = icon ?? DEFAULT_ICONS[tone];

  return (
    <span
      data-slot="status-badge"
      data-tone={tone}
      className={cn(statusBadgeVariants({ tone }), className)}
      {...props}
    >
      <Icon className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export { StatusBadge, statusBadgeVariants };
