import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma, withTenant } from "@/server/db";
import { AUDIT_ACTIONS } from "@/lib/constants";
import { DomainError } from "@/server/errors";
import { deleteConfessionRecord, recordConfession, undoConfession, updateMember } from "@/server/member-service";
import type { TenantContext } from "@/server/auth";
import { resetDatabase, seedTenant } from "./harness";

const TODAY = "2026-10-21";

let parish: TenantContext;
let otherParish: TenantContext;

async function seedMember(context: TenantContext, last: string | null): Promise<string> {
  return withTenant(context.tenant.id, async (db) => {
    const member = await db.member.create({
      data: {
        tenantId: context.tenant.id,
        name: "Member",
        nameNormalized: "member",
        lastConfessionDate: last,
      },
    });
    if (last) {
      await db.confessionRecord.create({
        data: {
          tenantId: context.tenant.id,
          memberId: member.id,
          confessionDate: last,
          recordedById: context.user.id,
        },
      });
    }
    return member.id;
  });
}

const lastDate = (context: TenantContext, id: string) =>
  withTenant(context.tenant.id, async (db) =>
    (await db.member.findUniqueOrThrow({
      where: { tenantId_id: { tenantId: context.tenant.id, id } },
    })).lastConfessionDate,
  );

beforeEach(async () => {
  await resetDatabase(prisma);
  parish = await seedTenant(prisma, { name: "St. Mark" });
  otherParish = await seedTenant(prisma, { name: "St. George" });
});

afterAll(async () => {
  await resetDatabase(prisma);
});

describe("deleteConfessionRecord", () => {
  const recordIds = (context: TenantContext, id: string) =>
    withTenant(context.tenant.id, async (db) =>
      (await db.confessionRecord.findMany({
        where: { memberId: id },
        orderBy: { confessionDate: "asc" },
      })).map((r) => ({ id: r.id, date: r.confessionDate })),
    );

  it("removes an old entry and keeps the latest date", async () => {
    const id = await seedMember(parish, null);
    await recordConfession(parish, id, "2026-09-10", TODAY);
    await recordConfession(parish, id, "2026-10-20", TODAY);
    const [older] = await recordIds(parish, id);

    await deleteConfessionRecord(parish, id, older.id);

    expect(await lastDate(parish, id)).toBe("2026-10-20");
    expect((await recordIds(parish, id)).map((r) => r.date)).toEqual(["2026-10-20"]);
  });

  it("puts the last date back to the one before when the latest is removed", async () => {
    const id = await seedMember(parish, null);
    await recordConfession(parish, id, "2026-09-10", TODAY);
    await recordConfession(parish, id, "2026-10-20", TODAY);
    const records = await recordIds(parish, id);

    await deleteConfessionRecord(parish, id, records[1].id);
    expect(await lastDate(parish, id)).toBe("2026-09-10");

    await deleteConfessionRecord(parish, id, records[0].id);
    expect(await lastDate(parish, id)).toBeNull();
  });

  it("cannot reach another parish's record", async () => {
    const theirs = await seedMember(otherParish, "2026-10-01");
    const [record] = await recordIds(otherParish, theirs);
    await expect(deleteConfessionRecord(parish, theirs, record.id)).rejects.toBeInstanceOf(
      DomainError,
    );
    expect(await lastDate(otherParish, theirs)).toBe("2026-10-01");
  });
});

describe("undoConfession", () => {
  it("removes the record and restores the previous date", async () => {
    const id = await seedMember(parish, "2026-09-01");
    await recordConfession(parish, id, "2026-10-20", TODAY);

    await undoConfession(parish, id, "2026-10-20");

    expect(await lastDate(parish, id)).toBe("2026-09-01");
    const audit = await withTenant(parish.tenant.id, (db) =>
      db.auditLog.count({ where: { action: AUDIT_ACTIONS.CONFESSION_UNDONE } }),
    );
    expect(audit).toBe(1);
  });

  it("returns to no date when it was the first confession", async () => {
    const id = await seedMember(parish, null);
    await recordConfession(parish, id, "2026-10-20", TODAY);
    await undoConfession(parish, id, "2026-10-20");
    expect(await lastDate(parish, id)).toBeNull();
  });

  it("refuses once the window has passed", async () => {
    const id = await seedMember(parish, null);
    await recordConfession(parish, id, "2026-10-20", TODAY);
    const later = new Date(Date.now() + 11 * 60_000);
    await expect(undoConfession(parish, id, "2026-10-20", later)).rejects.toBeInstanceOf(
      DomainError,
    );
    expect(await lastDate(parish, id)).toBe("2026-10-20");
  });

  it("refuses a record that is not the latest", async () => {
    const id = await seedMember(parish, null);
    await recordConfession(parish, id, "2026-10-10", TODAY);
    await recordConfession(parish, id, "2026-10-20", TODAY);
    await expect(undoConfession(parish, id, "2026-10-10")).rejects.toBeInstanceOf(
      DomainError,
    );
  });

  it("cannot reach another parish's member", async () => {
    const id = await seedMember(otherParish, null);
    await recordConfession(otherParish, id, "2026-10-20", TODAY);
    await expect(undoConfession(parish, id, "2026-10-20")).rejects.toBeInstanceOf(
      DomainError,
    );
    expect(await lastDate(otherParish, id)).toBe("2026-10-20");
  });
});

describe("next confession date chosen when recording", () => {
  const nextDate = (context: TenantContext, id: string) =>
    withTenant(context.tenant.id, async (db) =>
      (await db.member.findUniqueOrThrow({
        where: { tenantId_id: { tenantId: context.tenant.id, id } },
      })).nextConfessionDate,
    );

  it("is stored with the visit, and refused when it is not after the visit", async () => {
    const id = await seedMember(parish, "2026-08-01");
    await expect(
      recordConfession(parish, id, "2026-10-20", TODAY, "2026-10-20"),
    ).rejects.toMatchObject({ code: "NEXT_DATE_NOT_AFTER" });

    await recordConfession(parish, id, "2026-10-20", TODAY, "2026-11-05");
    expect(await nextDate(parish, id)).toBe("2026-11-05");
  });

  it("is replaced by the next visit, and goes away when that visit is taken back", async () => {
    const id = await seedMember(parish, "2026-08-01");
    await recordConfession(parish, id, "2026-10-19", TODAY, "2026-11-05");
    await recordConfession(parish, id, "2026-10-20", TODAY);
    expect(await nextDate(parish, id)).toBeNull();

    await recordConfession(parish, id, "2026-10-21", TODAY, "2026-12-01");
    await undoConfession(parish, id, "2026-10-21");
    expect(await nextDate(parish, id)).toBeNull();
  });
});

describe("editing the next confession date of a person", () => {
  const read = (context: TenantContext, id: string) =>
    withTenant(context.tenant.id, async (db) =>
      (await db.member.findUniqueOrThrow({
        where: { tenantId_id: { tenantId: context.tenant.id, id } },
      })).nextConfessionDate,
    );

  it("sets, changes and clears it, and refuses a date that is not after the last visit", async () => {
    const id = await seedMember(parish, "2026-10-01");
    const base = { id, name: "Member" };

    await updateMember(parish, { ...base, nextConfessionDate: "2026-11-15" });
    expect(await read(parish, id)).toBe("2026-11-15");

    await expect(
      updateMember(parish, { ...base, nextConfessionDate: "2026-10-01" }),
    ).rejects.toMatchObject({ code: "NEXT_DATE_NOT_AFTER" });
    expect(await read(parish, id)).toBe("2026-11-15");

    await updateMember(parish, base);
    expect(await read(parish, id)).toBeNull();
  });

  it("ignores a date for someone who has never been recorded", async () => {
    const id = await seedMember(parish, null);
    await updateMember(parish, { id, name: "Member", nextConfessionDate: "2026-11-15" });
    expect(await read(parish, id)).toBeNull();
  });
});
