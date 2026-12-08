import { describe, expect, it } from "vitest";
import { monthlyTrend, recencySplit, trendMonths } from "@/lib/attendance-stats";

describe("attendance stats", () => {
  it("lists twelve months ending in the current one, across a year boundary", () => {
    const months = trendMonths("2026-03-15");
    expect(months).toHaveLength(12);
    expect(months[0]).toBe("2025-04");
    expect(months[11]).toBe("2026-03");
  });

  it("counts per month and keeps empty months as zero", () => {
    const trend = monthlyTrend(["2026-03-01", "2026-03-20", "2026-01-05", "2024-01-01"], "2026-03-15");
    expect(trend.find((t) => t.month === "2026-03")?.count).toBe(2);
    expect(trend.find((t) => t.month === "2026-02")?.count).toBe(0);
    expect(trend.find((t) => t.month === "2026-01")?.count).toBe(1);
    expect(trend.reduce((n, t) => n + t.count, 0)).toBe(3);
  });

  it("splits by 90 days and ignores members with no date", () => {
    // 2026-10-21 minus 90 days is 2026-07-23, which still counts as recent.
    const split = recencySplit(["2026-07-23", "2026-07-22", null, "2026-10-01"], "2026-10-21");
    expect(split).toEqual({ recent: 2, lapsed: 1 });
  });
});
