import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/server/db";
import type { TenantContext } from "@/server/auth";
import {
  addBlockedDays,
  listUpcomingBlockedDays,
  MAX_BLOCKED_RANGE_DAYS,
  removeBlockedDay,
} from "@/server/blocked-days";
import { resetDatabase, seedTenant } from "./harness";

const TODAY = "2026-10-21";

let parish: TenantContext;
let otherParish: TenantContext;

beforeEach(async () => {
  await resetDatabase(prisma);
  parish = await seedTenant(prisma, { name: "St. Mark" });
  otherParish = await seedTenant(prisma, { name: "St. George" });
});

afterAll(async () => {
  await resetDatabase(prisma);
});

describe("days with no confessions", () => {
  it("blocks one day, and a range with one reason", async () => {
    expect(await addBlockedDays(parish, { date: "2026-11-01", reason: "Retreat" }, TODAY)).toBe(1);
    expect(
      await addBlockedDays(parish, { date: "2026-12-24", endDate: "2026-12-26", reason: "Feast" }, TODAY),
    ).toBe(3);

    const days = await listUpcomingBlockedDays(parish.tenant.id, TODAY);
    expect(days.map((day) => day.date)).toEqual([
      "2026-11-01",
      "2026-12-24",
      "2026-12-25",
      "2026-12-26",
    ]);
    expect(days[2].reason).toBe("Feast");
  });

  it("keeps one entry per day and takes the newer reason", async () => {
    await addBlockedDays(parish, { date: "2026-11-01", reason: "Travel" }, TODAY);
    await addBlockedDays(parish, { date: "2026-11-01", reason: "Retreat" }, TODAY);
    const days = await listUpcomingBlockedDays(parish.tenant.id, TODAY);
    expect(days).toHaveLength(1);
    expect(days[0].reason).toBe("Retreat");
  });

  it("refuses past days, backwards ranges and ranges that are too long", async () => {
    for (const input of [
      { date: "2026-10-20", reason: "x" },
      { date: "2026-11-05", endDate: "2026-11-01", reason: "x" },
      { date: "2026-11-01", endDate: "2027-03-01", reason: "x" },
    ]) {
      await expect(addBlockedDays(parish, input, TODAY)).rejects.toMatchObject({
        code: "BLOCKED_RANGE_INVALID",
      });
    }
    expect(MAX_BLOCKED_RANGE_DAYS).toBe(60);
  });

  it("hides past days from the list and keeps each parish's days to itself", async () => {
    await addBlockedDays(parish, { date: "2026-10-21", reason: "Today" }, TODAY);
    await addBlockedDays(otherParish, { date: "2026-11-01", reason: "Theirs" }, TODAY);

    expect(await listUpcomingBlockedDays(parish.tenant.id, "2026-10-22")).toEqual([]);
    const mine = await listUpcomingBlockedDays(parish.tenant.id, TODAY);
    expect(mine.map((day) => day.reason)).toEqual(["Today"]);
  });

  it("removes a day, and cannot remove another parish's", async () => {
    await addBlockedDays(parish, { date: "2026-11-01", reason: "Retreat" }, TODAY);
    const [day] = await listUpcomingBlockedDays(parish.tenant.id, TODAY);

    await expect(removeBlockedDay(otherParish, day.id)).rejects.toMatchObject({
      code: "BLOCKED_DAY_NOT_FOUND",
    });
    await removeBlockedDay(parish, day.id);
    expect(await listUpcomingBlockedDays(parish.tenant.id, TODAY)).toEqual([]);
  });
});
