import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/server/db";
import type { TenantContext } from "@/server/auth";
import { addAppointment, listAppointmentsBetween, removeAppointment } from "@/server/appointments";
import { appointmentSchema } from "@/lib/validation";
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
    await addAppointment(parish, { kind: "HOME_VISIT", date: "2026-12-20", name: "Family A" });
    await addAppointment(parish, { kind: "BAPTISM", date: "2026-12-12", time: "10:30", name: "Mina" });
    await addAppointment(parish, { kind: "BAPTISM", date: "2027-01-02", name: "Outside the month" });

    const list = await listAppointmentsBetween(parish.tenant.id, "2026-12-01", "2026-12-31");
    expect(list.map((item) => item.name)).toEqual(["Mina", "Family A"]);
    expect(list[0].time).toBe("10:30");
  });

  it("removes one appointment, and only from its own account", async () => {
    await addAppointment(parish, { kind: "OTHER", date: "2026-12-12", name: "Meeting" });
    const [item] = await listAppointmentsBetween(parish.tenant.id, "2026-12-01", "2026-12-31");

    await expect(removeAppointment(otherParish, item.id)).rejects.toThrow();
    expect(await listAppointmentsBetween(otherParish.tenant.id, "2026-12-01", "2026-12-31")).toEqual([]);
    await removeAppointment(parish, item.id);
    expect(await listAppointmentsBetween(parish.tenant.id, "2026-12-01", "2026-12-31")).toEqual([]);
  });

  it("validates the form", () => {
    expect(appointmentSchema.safeParse({ kind: "BAPTISM", date: "2026-12-12", time: "", name: "Mina", notes: "" }).success).toBe(true);
    expect(appointmentSchema.safeParse({ kind: "BAPTISM", date: "2026-12-12", name: " " }).success).toBe(false);
    expect(appointmentSchema.safeParse({ kind: "WEDDING", date: "2026-12-12", name: "A" }).success).toBe(false);
    expect(appointmentSchema.safeParse({ kind: "OTHER", date: "2026-12-12", time: "25:00", name: "A" }).success).toBe(false);
  });
});
