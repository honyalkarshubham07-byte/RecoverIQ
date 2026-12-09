import type { StatusTone } from "@/components/ui/badge";

export function getRiskBadgeMeta(band: string | null | undefined): {
  tone: StatusTone;
  label: string;
} {
  switch (band) {
    case "critical":
      return { tone: "risk-critical", label: "Critical risk" };
    case "high":
      return { tone: "risk-high", label: "High risk" };
    case "medium":
      return { tone: "risk-medium", label: "Medium risk" };
    case "low":
      return { tone: "risk-low", label: "Low risk" };
    default:
      return { tone: "info", label: "Unscored" };
  }
}

export function getCaseStatusMeta(status: string | null | undefined): {
  tone: StatusTone;
  label: string;
} {
  switch (status) {
    case "paid":
      return { tone: "paid", label: "Paid" };
    case "closed":
      return { tone: "paid", label: "Closed" };
    case "escalated":
      return { tone: "risk-critical", label: "Escalated" };
    case "dispute":
      return { tone: "risk-high", label: "Dispute" };
    case "promise_made":
      return { tone: "risk-medium", label: "Promise made" };
    case "in_progress":
      return { tone: "info", label: "In progress" };
    case "digital_nudged":
      return { tone: "info", label: "Digital nudged" };
    case "assigned":
      return { tone: "info", label: "Assigned" };
    case "new":
      return { tone: "info", label: "New" };
    default:
      return { tone: "info", label: status ?? "Unknown" };
  }
}

export function getNextActionLabel(nextAction: string | null | undefined): string {
  switch (nextAction) {
    case "resolve_dispute":
      return "Resolve dispute";
    case "follow_up_promise":
      return "Follow up promise";
    case "first_contact":
      return "First contact";
    case "revisit":
      return "Revisit";
    case "monitor":
      return "Monitor";
    default:
      return "—";
  }
}

export function getNudgeBlockedReasonLabel(reason: string | null | undefined): string {
  switch (reason) {
    case "quiet_hours":
      return "Outside contact hours (08:00-19:00)";
    case "daily_cap":
      return "Daily limit reached";
    case "weekly_cap":
      return "Weekly limit reached";
    case "no_consent":
      return "Borrower opted out";
    case "dispute_open":
      return "Paused: open dispute";
    case "case_closed":
      return "Case already paid or closed";
    case "no_contact_channel":
      return "No contact details";
    case "channel_unavailable":
      return "Channel not available yet";
    case "demo_not_allowlisted":
      return "Demo mode: not sent";
    case "fake_number":
      return "Demo number: not sent";
    case "no_payment_link":
    case "link_unavailable":
      return "Payment link not available";
    default:
      return reason ?? "Blocked";
  }
}
