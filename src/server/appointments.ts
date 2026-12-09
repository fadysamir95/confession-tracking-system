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
  endDate: string | null;
  blockFrom: string | null;
  blockTo: string | null;
  name: string;
  notes: string | null;
  blocksConfessions: boolean;
}

function assertCanManage(context: TenantContext): void {
  if (!canAccess(context, CAPABILITIES.MANAGE_MEMBERS)) throw new DomainError("CANNOT_EDIT");
}

const SELECT = {
  id: true,
  kind: true,
  date: true,
  endDate: true,
  time: true,
  name: true,
  notes: true,
  blocksConfessions: true,
  blockFrom: true,
  blockTo: true,
} as const;

interface AppointmentInput {
  kind: AppointmentKind;
  date: string;
  endDate?: string;
  time?: string;
  name: string;
  blocksConfessions?: boolean;
  blockFrom?: string;
  blockTo?: string;
}

function toData(input: AppointmentInput) {
  return {
    kind: input.kind,
    date: input.date,
    endDate: input.endDate || null,
    time: input.time || null,
    name: input.name,
    blocksConfessions: input.blocksConfessions ?? false,
    blockFrom: input.blockFrom || null,
    blockTo: input.blockTo || null,
  };
}

/** Appointments that fall, even partly, between `from` and `to`, earliest first. */
export async function listAppointmentsBetween(
  tenantId: string,
  from: string,
  to: string,
): Promise<AppointmentView[]> {
  const rows = await withTenant(tenantId, (db) =>
    db.appointment.findMany({
      where: {
        tenantId,
        OR: [
          { endDate: null, date: { gte: from, lte: to } },
          { endDate: { gte: from }, date: { lte: to } },
        ],
      },
      orderBy: [{ date: "asc" }, { time: "asc" }, { createdAt: "asc" }],
      select: SELECT,
    }),
  );
  return rows as AppointmentView[];
}

export async function addAppointment(
  context: TenantContext,
  input: AppointmentInput,
): Promise<void> {
  assertCanManage(context);
  const tenantId = context.tenant.id;
  await withTenant(tenantId, (db) => db.appointment.create({ data: { tenantId, ...toData(input) } }));
}

export async function removeAppointment(context: TenantContext, id: string): Promise<void> {
  assertCanManage(context);
  const tenantId = context.tenant.id;
  await withTenant(tenantId, async (db) => {
    const removed = await db.appointment.deleteMany({ where: { id, tenantId } });
    if (removed.count === 0) throw new DomainError("APPOINTMENT_NOT_FOUND");
  });
}

export async function updateAppointment(
  context: TenantContext,
  id: string,
  input: AppointmentInput,
): Promise<void> {
  assertCanManage(context);
  const tenantId = context.tenant.id;
  await withTenant(tenantId, async (db) => {
    const updated = await db.appointment.updateMany({ where: { id, tenantId }, data: toData(input) });
    if (updated.count === 0) throw new DomainError("APPOINTMENT_NOT_FOUND");
  });
}
