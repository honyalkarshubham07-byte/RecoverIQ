// Types, wording and small helpers for the borrower page. No secrets, no server code.

export type SummaryStatus = "payment_due" | "promise_recorded" | "dispute_under_review" | "paid" | "closed";

export type Summary = {
  lender_name: string | null;
  status: SummaryStatus;
  case_open: boolean;
  account_masked: string | null;
  masked_name: string | null;
  language: string | null;
  product: string | null;
  emi_amount: number | null;
  outstanding_amount: number | null;
  overdue_amount: number;
  amount_recovered: number;
  amount_remaining: number;
  missed_emis: number | null;
  overdue_since: string | null;
  days_past_due: number;
  open_promise: { date: string; amount: number } | null;
  dispute: { status: string; raised_at: string; resolved_at: string | null } | null;
  pending_payment: { amount: number; created_at: string; url: string } | null;
  requests: { kind: string; status: string; created_at: string; resolved_at: string | null }[];
  contact_window: { start: string | null; end: string | null; tz: string };
  reminder_limits: { per_day: number | null; per_week: number | null };
};
export type PaymentRow = { ref: string; amount: number; method: string | null; status: "confirmed" | "initiated"; receipt_no: string | null; at: string };
export type MessageRow = { at: string; channel: string; kind: string };
export type Receipt = { receipt_no: string | null; amount: number; method: string | null; paid_at: string; account_masked: string | null; lender_name: string | null };
export type MeData = { summary: Summary; payments: PaymentRow[]; messages: MessageRow[] };

// Navigation goes through one function so tests can replace it.
export const nav = { go: (url: string) => window.location.assign(url) };

export const money = (n: number | null | undefined) =>
  n == null ? "-" : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(n);

const IST = "Asia/Kolkata";
export function day(iso: string | null | undefined) {
  if (!iso) return "-";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "-" : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: IST });
}
export function dateTime(iso: string | null | undefined) {
  if (!iso) return "-";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? "-"
    : d.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: IST });
}

export const STATUS_LABEL: Record<SummaryStatus, { text: string; tone: "warn" | "info" | "good" | "muted" }> = {
  payment_due: { text: "Payment due", tone: "warn" },
  promise_recorded: { text: "Promise to pay recorded", tone: "info" },
  dispute_under_review: { text: "Dispute under review", tone: "info" },
  paid: { text: "Paid in full", tone: "good" },
  closed: { text: "Account closed", tone: "muted" },
};

export const REQUEST_KINDS: { value: string; label: string; hint: string }[] = [
  { value: "callback", label: "Call me back", hint: "Ask for a call at a time that suits you." },
  { value: "hardship", label: "I am facing financial difficulty", hint: "Tell us what changed, for example a job loss or illness." },
  { value: "extension", label: "I need more time to pay", hint: "Say when you expect to be able to pay." },
  { value: "settlement", label: "I want to discuss a settlement", hint: "Ask to talk about a one-time settlement." },
];
export const kindLabel = (k: string) => REQUEST_KINDS.find((x) => x.value === k)?.label ?? k;
export const REQUEST_STATUS: Record<string, string> = { open: "Received", in_progress: "Being looked at", resolved: "Resolved", declined: "Not approved" };
export const DISPUTE_STATUS: Record<string, string> = { open: "Received", under_review: "Under review", resolved: "Resolved", rejected: "Closed" };
export const CHANNEL_LABEL: Record<string, string> = { sms: "SMS", email: "Email" };
export const MESSAGE_KIND: Record<string, string> = { payment_link: "Payment reminder", receipt: "Payment receipt" };
const METHODS: Record<string, string> = { upi: "UPI", card: "Card", netbanking: "Net banking", wallet: "Wallet", payment_link: "Payment link", emandate: "E-mandate" };
export const methodLabel = (m: string | null) => (m ? METHODS[m] ?? m : "-");

const mins = (s?: number | null) => Math.max(1, Math.ceil((s ?? 1800) / 60));
export function linkMessage(status: string, retryAfter?: number | null) {
  switch (status) {
    case "expired": return "This link has expired. Please use the link in your latest message, or contact your lender.";
    case "revoked": return "This link is no longer active. If you have paid in full, nothing more is needed.";
    case "locked": return `Too many wrong codes. Please try again in about ${mins(retryAfter)} minutes.`;
    default: return "This link is not valid. Please use the link from your latest message.";
  }
}
export function otpRequestMessage(reason: string | undefined, retryAfter?: number | null) {
  switch (reason) {
    case "rate_limited": return `Please wait ${Math.max(1, retryAfter ?? 30)} seconds before asking for a new code.`;
    case "no_contact": return "We have no phone number or email on file for this account. Please contact your lender.";
    case "send_failed": return "We could not send the code. Please try again in a minute.";
    case "locked": return linkMessage("locked", retryAfter);
    default: return linkMessage(reason ?? "invalid", retryAfter);
  }
}
export function verifyMessage(reason: string | undefined, attemptsLeft?: number | null, retryAfter?: number | null) {
  switch (reason) {
    case "wrong_code": return `That code is not right. ${attemptsLeft ?? 0} ${attemptsLeft === 1 ? "try" : "tries"} left.`;
    case "no_active_code": return "That code has expired. Please ask for a new one.";
    case "locked": return linkMessage("locked", retryAfter);
    case "invalid": return "Enter the 6-digit code.";
    default: return linkMessage(reason ?? "invalid", retryAfter);
  }
}
export const httpMessage = (status: number) =>
  status === 429 ? "Too many attempts. Please wait a few minutes and try again."
  : status === 0 ? "We could not reach the service. Check your connection and try again."
  : "The service is busy. Please try again shortly.";
export function disputeMessage(reason?: string) {
  switch (reason) {
    case "invalid_reason": return "Please describe the problem in 5 to 500 characters.";
    case "already_open": return "You already have an open dispute on this account.";
    case "case_closed": return "This account is already settled, so this cannot be submitted.";
    default: return "We could not submit this right now. Please try again shortly.";
  }
}
export function requestMessage(reason?: string) {
  switch (reason) {
    case "invalid_kind": return "Please choose what you need help with.";
    case "invalid_note": return "Notes can be up to 300 characters.";
    case "invalid_window": return "Please choose a valid time of day.";
    case "already_open": return "You already have an open request of this kind.";
    case "rate_limited": return "You have made several requests today. Please try again tomorrow.";
    case "case_closed": return "This account is already settled, so this cannot be submitted.";
    default: return "We could not submit this right now. Please try again shortly.";
  }
}
