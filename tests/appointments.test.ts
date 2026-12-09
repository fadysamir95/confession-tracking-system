import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/server/db";
import type { TenantContext } from "@/server/auth";
import {
  addAppointment,
  listAppointmentsBetween,
  removeAppointment,
  updateAppointment,
} from "@/server/appointments";
import { appointmentSchema } from "@/lib/validation";
import { blocksDay, daysWithin } from "@/lib/appointments";
import { createMember } from "@/server/member-service";
import { resetDatabase, seedTenant } from "./harness";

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

describe("the priest's diary", () => {
  it("lists a month's appointments in date and time order", async () => {
    await addAppointment(parish, { kind: "VISIT", date: "2026-12-20", name: "Family A" });
    await addAppointment(parish, { kind: "BAPTISM", date: "2026-12-12", time: "10:30", name: "Mina" });
    await addAppointment(parish, { kind: "BAPTISM", date: "2027-01-02", name: "Outside the month" });

    const list = await listAppointmentsBetween(parish.tenant.id, "2026-12-01", "2026-12-31");
    expect(list.map((item) => item.name)).toEqual(["Mina", "Family A"]);
    expect(list[0].time).toBe("10:30");
  });

  it("removes one appointment, and only from its own account", async () => {
    await addAppointment(parish, { kind: "SPECIAL", date: "2026-12-12", name: "Meeting" });
    const [item] = await listAppointmentsBetween(parish.tenant.id, "2026-12-01", "2026-12-31");

    await expect(removeAppointment(otherParish, item.id)).rejects.toThrow();
    expect(await listAppointmentsBetween(otherParish.tenant.id, "2026-12-01", "2026-12-31")).toEqual([]);
    await removeAppointment(parish, item.id);
    expect(await listAppointmentsBetween(parish.tenant.id, "2026-12-01", "2026-12-31")).toEqual([]);
  });

  it("edits an appointment, and not another account's", async () => {
    await addAppointment(parish, { kind: "SPECIAL", date: "2026-12-12", time: "09:00", name: "Meeting" });
    const [item] = await listAppointmentsBetween(parish.tenant.id, "2026-12-01", "2026-12-31");
    const change = { kind: "BAPTISM" as const, date: "2026-12-15", name: "Mina" };

    await expect(updateAppointment(otherParish, item.id, change)).rejects.toThrow();
    await updateAppointment(parish, item.id, change);
    const [after] = await listAppointmentsBetween(parish.tenant.id, "2026-12-01", "2026-12-31");
    expect(after).toMatchObject({ id: item.id, kind: "BAPTISM", date: "2026-12-15", name: "Mina", time: null });
  });

  it("remembers whether the day takes no confessions", async () => {
    await addAppointment(parish, { kind: "TRAVEL", date: "2026-12-12", name: "Trip", blocksConfessions: true });
    await addAppointment(parish, { kind: "VISIT", date: "2026-12-13", name: "Family" });
    const list = await listAppointmentsBetween(parish.tenant.id, "2026-12-01", "2026-12-31");
    expect(list.map((item) => item.blocksConfessions)).toEqual([true, false]);

    expect(appointmentSchema.parse({ kind: "TRAVEL", date: "2026-12-12", name: "Trip", blocksConfessions: "on" }).blocksConfessions).toBe(true);
    expect(appointmentSchema.parse({ kind: "TRAVEL", date: "2026-12-12", name: "Trip" }).blocksConfessions).toBe(false);
  });

  it("finds an appointment that starts before the month but reaches into it", async () => {
    await addAppointment(parish, { kind: "TRAVEL", date: "2026-11-28", endDate: "2026-12-03", name: "" });
    await addAppointment(parish, { kind: "TRAVEL", date: "2026-10-01", endDate: "2026-10-05", name: "" });
    const list = await listAppointmentsBetween(parish.tenant.id, "2026-12-01", "2026-12-31");
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ date: "2026-11-28", endDate: "2026-12-03" });
  });

  it("stops confessions for the whole span, or for a stretch inside it", () => {
    const whole = { date: "2026-12-10", endDate: "2026-12-14", blocksConfessions: true, blockFrom: null, blockTo: null };
    const part = { ...whole, blockFrom: "2026-12-12", blockTo: "2026-12-13" };
    expect(["2026-12-09", "2026-12-10", "2026-12-14", "2026-12-15"].map((day) => blocksDay(whole, day))).toEqual([false, true, true, false]);
    expect(["2026-12-11", "2026-12-12", "2026-12-13", "2026-12-14"].map((day) => blocksDay(part, day))).toEqual([false, true, true, false]);
    expect(blocksDay({ ...whole, blocksConfessions: false }, "2026-12-11")).toBe(false);
    expect(daysWithin(whole, "2026-12-12", "2026-12-31")).toEqual(["2026-12-12", "2026-12-13", "2026-12-14"]);
  });

  it("checks the dates of a span and of the stretch without confessions", () => {
    const base = { kind: "RETREAT", date: "2026-12-10", endDate: "2026-12-14", blocksConfessions: "on" };
    expect(appointmentSchema.safeParse(base).success).toBe(true);
    expect(appointmentSchema.safeParse({ ...base, endDate: "2026-12-09" }).success).toBe(false);
    expect(appointmentSchema.safeParse({ ...base, endDate: "2028-12-09" }).success).toBe(false);
    const part = { ...base, blockScope: "part", blockFrom: "2026-12-11", blockTo: "2026-12-12" };
    expect(appointmentSchema.parse(part)).toMatchObject({ blockFrom: "2026-12-11", blockTo: "2026-12-12" });
    expect(appointmentSchema.safeParse({ ...part, blockTo: "2026-12-20" }).success).toBe(false);
    expect(appointmentSchema.safeParse({ ...part, blockFrom: "" }).success).toBe(false);
    // The stretch is dropped when the whole span is chosen.
    expect(appointmentSchema.parse({ ...part, blockScope: "all" }).blockFrom).toBeUndefined();
  });

  it("validates the form", () => {
    expect(appointmentSchema.safeParse({ kind: "BAPTISM", date: "2026-12-12", time: "", name: "Mina", notes: "" }).success).toBe(true);
    // The note is optional.
    expect(appointmentSchema.safeParse({ kind: "BAPTISM", date: "2026-12-12" }).success).toBe(true);
    expect(appointmentSchema.safeParse({ kind: "CONFERENCE", date: "2026-12-12" }).success).toBe(true);
    expect(appointmentSchema.safeParse({ kind: "WEDDING", date: "2026-12-12" }).success).toBe(true);
    // "Other" needs its own kind written; every other kind drops any text sent with it.
    expect(appointmentSchema.safeParse({ kind: "OTHER", date: "2026-12-12" }).success).toBe(false);
    expect(appointmentSchema.parse({ kind: "OTHER", date: "2026-12-12", name: " Funeral " }).name).toBe("Funeral");
    expect(appointmentSchema.parse({ kind: "VESPERS", date: "2026-12-12", name: "ignored" }).name).toBe("");
    expect(appointmentSchema.safeParse({ kind: "MEETING", date: "2026-12-12", time: "10:30" }).success).toBe(true);
    expect(appointmentSchema.safeParse({ kind: "BIRTHDAY", date: "2026-12-12", name: "A" }).success).toBe(false);
    expect(appointmentSchema.safeParse({ kind: "SPECIAL", date: "2026-12-12", time: "25:00", name: "A" }).success).toBe(false);
  });
});

describe("who an appointment is for", () => {
  it("links a person from the list and reads their name and phone back", async () => {
    const person = await createMember(parish, { name: "Mina Samir", phone: "01001234567" }, "2026-09-01");
    await addAppointment(parish, {
      kind: "BAPTISM",
      date: "2026-12-12",
      name: "",
      memberId: person,
      notes: "dropped when a person is linked",
    });
    const [item] = await listAppointmentsBetween(parish.tenant.id, "2026-12-01", "2026-12-31");
    expect(item).toMatchObject({ memberId: person, memberName: "Mina Samir", memberPhone: "01001234567", notes: null });
  });

  it("keeps a note when the person is not in the list", async () => {
    await addAppointment(parish, { kind: "VISIT", date: "2026-12-12", name: "", notes: "The Abu George family" });
    const [item] = await listAppointmentsBetween(parish.tenant.id, "2026-12-01", "2026-12-31");
    expect(item).toMatchObject({ memberId: null, memberName: null, notes: "The Abu George family" });
  });

  it("refuses a person who belongs to another account", async () => {
    const stranger = await createMember(otherParish, { name: "Not Ours", phone: "01009876543" }, "2026-09-01");
    await expect(
      addAppointment(parish, { kind: "VISIT", date: "2026-12-12", name: "", memberId: stranger }),
    ).rejects.toThrow();
    expect(await listAppointmentsBetween(parish.tenant.id, "2026-12-01", "2026-12-31")).toEqual([]);
  });

  it("keeps the appointment when the person is removed for good", async () => {
    const person = await createMember(parish, { name: "To Remove", phone: "01005550000" }, "2026-09-01");
    await addAppointment(parish, { kind: "VISIT", date: "2026-12-12", name: "", memberId: person });
    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.tenant_id', ${parish.tenant.id}, true)`;
      await tx.member.delete({ where: { id: person } });
    });
    const [item] = await listAppointmentsBetween(parish.tenant.id, "2026-12-01", "2026-12-31");
    expect(item).toMatchObject({ memberId: null, memberName: null });
  });

  it("reads the form: a linked person wins over the note", () => {
    const parsed = appointmentSchema.parse({
      kind: "VISIT",
      date: "2026-12-12",
      memberId: "cabcdefghijklmnopqrstuvwx",
      notes: "ignored",
    });
    expect(parsed).toMatchObject({ memberId: "cabcdefghijklmnopqrstuvwx", notes: undefined });
    expect(appointmentSchema.parse({ kind: "VISIT", date: "2026-12-12", notes: "A family" }).notes).toBe("A family");
    expect(appointmentSchema.safeParse({ kind: "VISIT", date: "2026-12-12", memberId: "not-an-id" }).success).toBe(false);
  });
});

describe("showing the time", () => {
  it("writes the hour in twelve-hour form with the day-part marker", async () => {
    const { appointmentTime } = await import("@/lib/appointment-labels");
    const { default: ar } = await import("@/lib/dictionaries/ar");
    expect(appointmentTime("00:05", ar)).toBe("12:05 ص");
    expect(appointmentTime("09:30", ar)).toBe("9:30 ص");
    expect(appointmentTime("12:00", ar)).toBe("12:00 م");
    expect(appointmentTime("14:30", ar)).toBe("2:30 م");
  });
});
