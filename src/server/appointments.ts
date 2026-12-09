import "server-only";
import { CAPABILITIES } from "@/lib/constants";
import type { AppointmentKind } from "@/lib/appointments";
import { canAccess, type TenantContext } from "@/server/auth";
import { withTenant } from "@/server/db";
import { DomainError } from "@/server/errors";

export interface AppointmentView {
  id: string;
  kind: AppointmentKind;
  date: string;
  time: string | null;
  name: string;
  notes: string | null;
}

function assertCanManage(context: TenantContext): void {
  if (!canAccess(context, CAPABILITIES.MANAGE_MEMBERS)) throw new DomainError("CANNOT_EDIT");
}

const SELECT = { id: true, kind: true, date: true, time: true, name: true, notes: true } as const;

/** Appointments from `from` to `to`, both included, earliest first. */
export async function listAppointmentsBetween(
  tenantId: string,
  from: string,
  to: string,
): Promise<AppointmentView[]> {
  const rows = await withTenant(tenantId, (db) =>
    db.appointment.findMany({
      where: { tenantId, date: { gte: from, lte: to } },
      orderBy: [{ date: "asc" }, { time: "asc" }, { createdAt: "asc" }],
      select: SELECT,
    }),
  );
  return rows as AppointmentView[];
}

export async function addAppointment(
  context: TenantContext,
  input: {
    kind: AppointmentKind;
    date: string;
    time?: string;
    name: string;
    notes?: string;
  },
): Promise<void> {
  assertCanManage(context);
  const tenantId = context.tenant.id;
  await withTenant(tenantId, (db) =>
    db.appointment.create({
      data: {
        tenantId,
        kind: input.kind,
        date: input.date,
        time: input.time || null,
        name: input.name,
        notes: input.notes || null,
      },
    }),
  );
}

export async function removeAppointment(context: TenantContext, id: string): Promise<void> {
  assertCanManage(context);
  const tenantId = context.tenant.id;
  await withTenant(tenantId, async (db) => {
    const removed = await db.appointment.deleteMany({ where: { id, tenantId } });
    if (removed.count === 0) throw new DomainError("APPOINTMENT_NOT_FOUND");
  });
}
