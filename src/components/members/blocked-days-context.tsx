"use client";

import { createContext, useContext, type ReactNode } from "react";

/** Upcoming days with no confessions: calendar day to reason. */
const BlockedDaysContext = createContext<Record<string, string>>({});

export function BlockedDaysProvider({
  days,
  children,
}: {
  days: Record<string, string>;
  children: ReactNode;
}) {
  return <BlockedDaysContext.Provider value={days}>{children}</BlockedDaysContext.Provider>;
}

export function useBlockedDays(): Record<string, string> {
  return useContext(BlockedDaysContext);
}
