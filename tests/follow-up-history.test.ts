import { describe, expect, it } from "vitest";
import { AUDIT_ACTIONS } from "@/lib/constants";
import { summarizeFollowUpHistory } from "@/lib/follow-up-history";

const A = AUDIT_ACTIONS;
const log = (...actions: string[]) => actions.map((action) => ({ memberId: "m1", action }));

describe("follow-up history", () => {
  it("marks someone whose extension stood", () => {
    expect(summarizeFollowUpHistory(log(A.MEMBER_EXTENDED)).extendedIds.has("m1")).toBe(true);
  });

  it("leaves no mark when the extension was taken back", () => {
    const { extendedIds } = summarizeFollowUpHistory(log(A.MEMBER_EXTENDED, A.MEMBER_EXTENSION_REMOVED));
    expect(extendedIds.has("m1")).toBe(false);
  });

  it("keeps the mark of an earlier extension that ran its course", () => {
    // Extended, then came back (a confession closes the period); later extended
    // again and took that one back. The first still stood.
    const { extendedIds } = summarizeFollowUpHistory(
      log(A.MEMBER_EXTENDED, A.CONFESSION_RECORDED, A.MEMBER_EXTENDED, A.MEMBER_EXTENSION_REMOVED),
    );
    expect(extendedIds.has("m1")).toBe(true);
  });

  it("counts reminders only since the person last came", () => {
    const { reminderCounts } = summarizeFollowUpHistory(
      log(A.MEMBER_REMINDED, A.MEMBER_REMINDED, A.CONFESSION_RECORDED, A.MEMBER_REMINDED),
    );
    expect(reminderCounts.get("m1")).toBe(1);
  });
});
