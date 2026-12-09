import { describe, expect, it } from "vitest";
import { settingsSchema } from "@/lib/validation";
import { weekdayIndex } from "@/lib/dates";

const base = {
  defaultIntervalDays: "30",
  dueSoonThresholdDays: "7",
  timezone: "Africa/Cairo",
  dateFormat: "DD/MM/YYYY",
  whatsappCountryCode: "20",
  whatsappTemplate: "Hello {{name}}",
};

describe("weekdays with no confessions", () => {
  it("reads a checkbox group, sorted and without repeats", () => {
    const parsed = settingsSchema.parse({ ...base, noConfessionWeekdays: ["5", "0", "5"] });
    expect(parsed.noConfessionWeekdays).toEqual([0, 5]);
  });

  it("is empty when nothing is ticked, and refuses a day that does not exist", () => {
    expect(settingsSchema.parse({ ...base, noConfessionWeekdays: [] }).noConfessionWeekdays).toEqual([]);
    expect(settingsSchema.safeParse({ ...base, noConfessionWeekdays: ["7"] }).success).toBe(false);
  });

  it("numbers the days from Sunday", () => {
    expect(weekdayIndex("2026-12-13")).toBe(0);
    expect(weekdayIndex("2026-12-18")).toBe(5);
  });
});
