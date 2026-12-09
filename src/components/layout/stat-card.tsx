import { type LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface StatCardProps {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon?: LucideIcon;
  className?: string;
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  className,
}: StatCardProps) {
  return (
    <Card className={cn("flex flex-col justify-between gap-2", className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="label-caps text-muted-foreground">{label}</span>
        {Icon ? (
          <Icon className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
        ) : null}
      </div>
      <div className="text-kpi text-foreground tabular-nums">{value}</div>
      {hint ? (
        <p className="text-caption text-muted-foreground">{hint}</p>
      ) : null}
    </Card>
  );
}
