import { addDays } from "@/lib/dates";

/** The kinds of appointment the diary keeps, in the order the form lists them. */
export const APPOINTMENT_KINDS = [
  "MEETING",
  "VISIT",
  "BAPTISM",
  "WEDDING",
  "VESPERS",
  "REVIVAL",
  "PASTORAL",
  "CONFERENCE",
  "TRAVEL",
  "RETREAT",
  "OCCASION",
  "SPECIAL",
  "OTHER",
] as const;
export type AppointmentKind = (typeof APPOINTMENT_KINDS)[number];

/** The longest appointment, in days. */
export const MAX_APPOINTMENT_DAYS = 366;

export interface AppointmentSpan {
  date: string;
  endDate: string | null;
  blocksConfessions: boolean;
  blockFrom: string | null;
  blockTo: string | null;
}

export function lastDayOf(item: Pick<AppointmentSpan, "date" | "endDate">): string {
  return item.endDate ?? item.date;
}

export function coversDay(item: Pick<AppointmentSpan, "date" | "endDate">, day: string): boolean {
  return item.date <= day && day <= lastDayOf(item);
}

/** True when confessions are not taken on `day` because of this appointment. */
export function blocksDay(item: AppointmentSpan, day: string): boolean {
  if (!item.blocksConfessions || !coversDay(item, day)) return false;
  return item.blockFrom && item.blockTo ? item.blockFrom <= day && day <= item.blockTo : true;
}

/** The days of the appointment that fall between `from` and `to`, both included. */
export function daysWithin(
  item: Pick<AppointmentSpan, "date" | "endDate">,
  from: string,
  to: string,
): string[] {
  const days: string[] = [];
  const end = lastDayOf(item) < to ? lastDayOf(item) : to;
  for (let day = item.date > from ? item.date : from; day <= end; day = addDays(day, 1)) {
    days.push(day);
  }
  return days;
}
