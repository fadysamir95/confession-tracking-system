import { AUDIT_ACTIONS } from "@/lib/constants";

export interface FollowUpLogRow {
  memberId: string | null;
  action: string;
}

/**
 * What the audit log says about each person's follow-up, read oldest first.
 *
 * - `reminderCounts`: reminders opened since the person last came — a recorded
 *   confession starts a new period, so it resets the count.
 * - `extendedIds`: people who have had extra time that was *not* taken back. An
 *   extension that was later removed leaves no mark, but one that simply ran its
 *   course (or was ended by the person coming back) does. Removing an extension
 *   removes the whole grace in force, so it clears only the current period's.
 *
 * Pure, so it can be tested without a database.
 */
export function summarizeFollowUpHistory(log: FollowUpLogRow[]): {
  reminderCounts: Map<string, number>;
  extendedIds: Set<string>;
} {
  const reminderCounts = new Map<string, number>();
  const extendedBefore = new Set<string>(); // an earlier period had one that stood
  const extendedNow = new Set<string>(); // the current period has one in force

  for (const { memberId, action } of log) {
    if (!memberId) continue;
    switch (action) {
      case AUDIT_ACTIONS.MEMBER_REMINDED:
        reminderCounts.set(memberId, (reminderCounts.get(memberId) ?? 0) + 1);
        break;
      case AUDIT_ACTIONS.MEMBER_EXTENDED:
        extendedNow.add(memberId);
        break;
      case AUDIT_ACTIONS.MEMBER_EXTENSION_REMOVED:
        extendedNow.delete(memberId);
        break;
      case AUDIT_ACTIONS.CONFESSION_RECORDED:
        reminderCounts.set(memberId, 0);
        if (extendedNow.delete(memberId)) extendedBefore.add(memberId);
        break;
    }
  }

  return {
    reminderCounts,
    extendedIds: new Set([...extendedBefore, ...extendedNow]),
  };
}
