"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select";
import { buildQueryHref, type SearchParamInput } from "@/lib/ui/search-params";

interface WorklistFiltersBarProps {
  basePath: string;
  currentParams: SearchParamInput;
  dpdBucket?: string;
  nextAction?: string;
  status?: string;
}

const ALL_VALUE = "__all__";

export function WorklistFiltersBar({
  basePath,
  currentParams,
  dpdBucket,
  nextAction,
  status,
}: WorklistFiltersBarProps) {
  const router = useRouter();
  const hasFilters = Boolean(dpdBucket || nextAction || status);

  const updateFilter = (key: string, value: string) => {
    const next = value === ALL_VALUE ? undefined : value;
    router.push(
      buildQueryHref(basePath, currentParams, { [key]: next, page: 1 })
    );
  };

  return (
    <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-3 sm:grid-cols-3 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
      <SelectField
        label="DPD bucket"
        value={dpdBucket ?? ALL_VALUE}
        onValueChange={(v) => updateFilter("dpd_bucket", v)}
        options={[
          { value: ALL_VALUE, label: "All buckets" },
          { value: "0-30", label: "0–30 days" },
          { value: "31-60", label: "31–60 days" },
          { value: "61-90", label: "61–90 days" },
          { value: "90+", label: "90+ days" },
        ]}
      />

      <SelectField
        label="Next action"
        value={nextAction ?? ALL_VALUE}
        onValueChange={(v) => updateFilter("next_action", v)}
        options={[
          { value: ALL_VALUE, label: "All actions" },
          { value: "resolve_dispute", label: "Resolve dispute" },
          { value: "follow_up_promise", label: "Follow up promise" },
          { value: "first_contact", label: "First contact" },
          { value: "revisit", label: "Revisit" },
          { value: "monitor", label: "Monitor" },
        ]}
      />

      <SelectField
        label="Status"
        value={status ?? ALL_VALUE}
        onValueChange={(v) => updateFilter("status", v)}
        options={[
          { value: ALL_VALUE, label: "All statuses" },
          { value: "assigned", label: "Assigned" },
          { value: "in_progress", label: "In progress" },
          { value: "promise_made", label: "Promise made" },
          { value: "dispute", label: "Dispute" },
          { value: "escalated", label: "Escalated" },
          { value: "paid", label: "Paid" },
        ]}
      />

      {hasFilters ? (
        <Button
          variant="outline"
          size="field"
          onClick={() => router.push(basePath)}
          className="w-full lg:w-auto"
        >
          <RotateCcw className="size-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Reset</span>
        </Button>
      ) : null}
    </div>
  );
}
