"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { AppointmentKind } from "@/lib/appointments";

export interface DayAppointment {
  kind: AppointmentKind;
  name: string;
  memberName: string | null;
  notes: string | null;
  blocksConfessions: boolean;
}

interface DiaryValue {
  /** The diary from today on: calendar day to its appointments. */
  days: Record<string, DayAppointment[]>;
  /** Weekdays with no confessions as a rule, 0 (Sunday) to 6. */
  closedWeekdays: number[];
}

const DiaryContext = createContext<DiaryValue>({ days: {}, closedWeekdays: [] });

export function AppointmentsProvider({
  days,
  closedWeekdays,
  children,
}: DiaryValue & { children: ReactNode }) {
  return <DiaryContext.Provider value={{ days, closedWeekdays }}>{children}</DiaryContext.Provider>;
}

export function useAppointments(): Record<string, DayAppointment[]> {
  return useContext(DiaryContext).days;
}

export function useClosedWeekdays(): number[] {
  return useContext(DiaryContext).closedWeekdays;
}
