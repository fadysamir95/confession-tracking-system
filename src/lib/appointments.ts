/** The kinds of appointment the diary keeps. */
export const APPOINTMENT_KINDS = ["BAPTISM", "HOME_VISIT", "OTHER"] as const;
export type AppointmentKind = (typeof APPOINTMENT_KINDS)[number];
