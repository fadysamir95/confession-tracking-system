import { addDays } from "@/lib/dates";

export const TREND_MONTHS = 12;
/** A member who has not been recorded for this long has drifted away, whatever their own limit says. */
export const LAPSED_AFTER_DAYS = 90;

export interface MonthlyCount {
  /** `YYYY-MM`. */
  month: string;
  count: number;
}

/** The `YYYY-MM` of each of the last `months` months, oldest first, ending with `today`'s month. */
export function trendMonths(today: string, months: number = TREND_MONTHS): string[] {
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7)) - 1;
  return Array.from({ length: months }, (_, i) => {
    const d = new Date(Date.UTC(year, month - (months - 1 - i), 1));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  });
}

/** First day of the oldest month in the window, for the database query. */
export function trendStart(today: string, months: number = TREND_MONTHS): string {
  return `${trendMonths(today, months)[0]}-01`;
}

/** Confession dates → one count per month, zeros included so a quiet month is a visible gap. */
export function monthlyTrend(
  dates: readonly string[],
  today: string,
  months: number = TREND_MONTHS,
): MonthlyCount[] {
  const counts = new Map(trendMonths(today, months).map((m) => [m, 0]));
  for (const date of dates) {
    const key = date.slice(0, 7);
    if (counts.has(key)) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts].map(([month, count]) => ({ month, count }));
}

/**
 * Members split by how recently they were last recorded. Members with no date at
 * all are not counted in either: "never recorded" already has its own card, and
 * calling them lapsed would claim they once attended.
 */
export function recencySplit(
  lastDates: ReadonlyArray<string | null>,
  today: string,
): { recent: number; lapsed: number } {
  const cutoff = addDays(today, -LAPSED_AFTER_DAYS);
  let recent = 0;
  let lapsed = 0;
  for (const date of lastDates) {
    if (!date) continue;
    if (date >= cutoff) recent += 1;
    else lapsed += 1;
  }
  return { recent, lapsed };
}
