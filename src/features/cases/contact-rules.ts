export interface ContactAvailability {
  allowed: boolean;
  reason?: string;
}

const istHourFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  hour: "numeric",
  hour12: false,
});

export function getIstHour(date = new Date()): number {
  const hourStr = istHourFormatter.format(date);
  const parsed = Number.parseInt(hourStr, 10);
  return Number.isFinite(parsed) ? parsed : 12;
}

export function getContactAvailability({
  status,
  contactsToday,
  contactCap,
  now = new Date(),
}: {
  status: string | null | undefined;
  contactsToday: number;
  contactCap: number;
  now?: Date;
}): ContactAvailability {
  if (status === "paid" || status === "closed") {
    return {
      allowed: false,
      reason: `Case is already ${status}.`,
    };
  }

  if (contactsToday >= contactCap) {
    return {
      allowed: false,
      reason: `Daily contact limit (${contactCap}) reached for this case.`,
    };
  }

  const hour = getIstHour(now);
  if (hour < 8 || hour >= 19) {
    return {
      allowed: false,
      reason: "Contact is not permitted between 19:00 and 08:00 (Asia/Kolkata).",
    };
  }

  return { allowed: true };
}
