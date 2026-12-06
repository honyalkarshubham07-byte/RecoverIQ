const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const istDatePartsFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

/**
 * Formats an INR amount with zero decimal places using Indian digit grouping.
 */
export function formatINR(amount: number): string {
  if (!Number.isFinite(amount)) {
    return inrFormatter.format(0);
  }
  return inrFormatter.format(amount);
}

/**
 * Formats a timestamp in Asia/Kolkata as "05 Jan 2027, 4:30 pm".
 */
export function formatDateTimeIST(value: Date | string | number): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  const parts = istDatePartsFormatter.formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";

  const day = get("day");
  const month = get("month");
  const year = get("year");
  const hour = get("hour");
  const minute = get("minute");
  const dayPeriod = get("dayPeriod").toLowerCase();

  return `${day} ${month} ${year}, ${hour}:${minute} ${dayPeriod}`;
}

/**
 * Displays a backend-provided masked value verbatim without reconstructing hidden characters.
 */
export function formatMaskedValue(value: string | null | undefined): string {
  if (!value) {
    return "—";
  }
  return value;
}
