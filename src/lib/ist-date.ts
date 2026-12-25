const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/**
 * Returns the UTC Date bounds for the current calendar day in Asia/Kolkata (UTC+05:30).
 */
export function getIstDayBounds(now = new Date()): {
  startOfTodayUtc: Date;
  endOfTodayUtc: Date;
} {
  const istMs = now.getTime() + IST_OFFSET_MS;
  const istDate = new Date(istMs);
  const year = istDate.getUTCFullYear();
  const month = istDate.getUTCMonth();
  const day = istDate.getUTCDate();

  const startOfTodayIstMs = Date.UTC(year, month, day, 0, 0, 0, 0);
  const endOfTodayIstMs = Date.UTC(year, month, day, 23, 59, 59, 999);

  return {
    startOfTodayUtc: new Date(startOfTodayIstMs - IST_OFFSET_MS),
    endOfTodayUtc: new Date(endOfTodayIstMs - IST_OFFSET_MS),
  };
}

export type FollowUpBucket = "done" | "overdue" | "today" | "upcoming" | "needs_date";

/**
 * Classifies a follow-up into its server-computed bucket in Asia/Kolkata.
 * Never trusts a stored "overdue" string; computes overdue from dueAt < startOfTodayUtc (or < now).
 */
export function classifyFollowUpBucket(
  dueAt: Date | null | undefined,
  status: string,
  needsDate = false,
  now = new Date(),
): FollowUpBucket {
  if (status === "done") return "done";
  if (needsDate || !dueAt || Number.isNaN(dueAt.getTime())) {
    return "needs_date";
  }

  const { startOfTodayUtc, endOfTodayUtc } = getIstDayBounds(now);
  if (dueAt.getTime() < startOfTodayUtc.getTime()) {
    return "overdue";
  }
  if (dueAt.getTime() <= endOfTodayUtc.getTime()) {
    return "today";
  }
  return "upcoming";
}

/**
 * Parses an ISO-8601 datetime string (or datetime-local string interpreted in IST).
 * Returns null for unparseable or legacy free-text values.
 */
export function parseDueAtInput(input: unknown): Date | null {
  if (input instanceof Date) {
    return Number.isNaN(input.getTime()) ? null : input;
  }
  if (typeof input !== "string") return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Handle HTML datetime-local format "YYYY-MM-DDTHH:mm" without timezone as IST (+05:30)
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(trimmed)) {
    const parsed = new Date(`${trimmed}+05:30`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  // Require full date-like ISO string
  if (!/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    return null;
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatIstDateTime(date: Date | null | undefined): string {
  if (!date || Number.isNaN(date.getTime())) return "Needs date";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}
