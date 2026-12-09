import { describe, expect, it } from "vitest";
import { copticEaster, copticOccasions, toCopticDate } from "@/lib/coptic";

const ids = (iso: string) => copticOccasions(iso).map((entry) => entry.id);

describe("Coptic date", () => {
  it("starts the year on 11 September, or 12 in the year before a leap year", () => {
    expect(toCopticDate("2026-09-11")).toEqual({ year: 1743, month: 1, day: 1 });
    expect(toCopticDate("2026-09-10")).toEqual({ year: 1742, month: 13, day: 5 });
    expect(toCopticDate("2023-09-12")).toEqual({ year: 1740, month: 1, day: 1 });
    expect(toCopticDate("2023-09-11")).toEqual({ year: 1739, month: 13, day: 6 });
  });

  it("converts ordinary days", () => {
    expect(toCopticDate("2026-12-10")).toEqual({ year: 1743, month: 4, day: 1 });
    expect(toCopticDate("2027-01-07")).toEqual({ year: 1743, month: 4, day: 29 });
    expect(toCopticDate("2027-01-19")).toEqual({ year: 1743, month: 5, day: 11 });
  });
});

describe("Coptic Easter", () => {
  it("follows the Julian reckoning", () => {
    expect(copticEaster(2025)).toBe("2025-04-20");
    expect(copticEaster(2026)).toBe("2026-04-12");
    expect(copticEaster(2027)).toBe("2027-05-02");
    expect(copticEaster(2024)).toBe("2024-05-05");
  });
});

describe("occasions", () => {
  it("names fixed feasts", () => {
    expect(ids("2027-01-07")).toContain("nativity");
    expect(ids("2027-01-19")).toContain("epiphany");
    expect(ids("2026-09-11")).toContain("nayrouz");
    expect(ids("2026-09-27")).toContain("crossFeast");
    expect(ids("2026-08-22")).toContain("assumption");
    expect(ids("2026-11-21")).toContain("michael");
  });

  it("names the moveable feasts from Easter", () => {
    expect(ids("2026-04-12")).toContain("easter");
    expect(ids("2026-04-05")).toContain("palmSunday");
    expect(ids("2026-04-10")).toContain("goodFriday");
    expect(ids("2026-05-21")).toContain("ascension");
    expect(ids("2026-05-31")).toContain("pentecost");
  });

  it("names the fasts", () => {
    expect(ids("2026-02-02")).toContain("jonahFast");
    expect(ids("2026-02-16")).toContain("greatLent");
    expect(ids("2026-04-11")).toContain("greatLent");
    expect(ids("2026-04-12")).not.toContain("greatLent");
    expect(ids("2026-12-20")).toContain("nativityFast");
    expect(ids("2027-01-06")).toContain("nativityFast");
    expect(ids("2027-01-07")).not.toContain("nativityFast");
    expect(ids("2026-08-10")).toContain("assumptionFast");
    expect(ids("2026-06-15")).toContain("apostlesFast");
    expect(ids("2026-07-12")).not.toContain("apostlesFast");
  });

  it("is empty on an ordinary day", () => {
    expect(ids("2026-10-21")).toEqual([]);
  });
});

describe("weekly fast", () => {
  it("falls on Wednesday and Friday, but not in the fifty days after Easter", async () => {
    const { isWeeklyFast } = await import("@/lib/coptic");
    expect(isWeeklyFast("2026-12-09")).toBe(true); // Wednesday
    expect(isWeeklyFast("2026-12-11")).toBe(true); // Friday
    expect(isWeeklyFast("2026-12-10")).toBe(false); // Thursday
    expect(isWeeklyFast("2026-03-20")).toBe(true); // Friday in Great Lent
    expect(isWeeklyFast("2026-04-22")).toBe(false); // Wednesday after Easter 2026 (12 April)
  });
});
