import { addDays, weekdayIndex } from "@/lib/dates";

/** How far ahead to look before giving up. */
export const OPEN_DAY_SEARCH_DAYS = 120;

/**
 * The first day after `after` on which confessions are taken: not one of the
 * weekdays that are closed as a rule, and not a day an appointment stops them.
 * `null` when every day in the search window is closed.
 */
export function nextOpenDay(
  after: string,
  closedWeekdays: readonly number[],
  appointmentsByDay: Record<string, ReadonlyArray<{ blocksConfessions: boolean }>>,
): string | null {
  for (let offset = 1; offset <= OPEN_DAY_SEARCH_DAYS; offset += 1) {
    const day = addDays(after, offset);
    if (closedWeekdays.includes(weekdayIndex(day))) continue;
    if ((appointmentsByDay[day] ?? []).some((item) => item.blocksConfessions)) continue;
    return day;
  }
  return null;
}
