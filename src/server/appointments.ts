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
  /** Free text about who it is for, when it is not for someone in the list. */
  notes: string | null;
  memberId: string | null;
  memberName: string | null;
  memberPhone: string | null;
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
  memberId: true,
  member: { select: { name: true, phone: true } },
} as const;

interface AppointmentInput {
  kind: AppointmentKind;
  date: string;
  endDate?: string;
  time?: string;
  name: string;
  memberId?: string;
  notes?: string;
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
    memberId: input.memberId || null,
    // The note only stands in for a person who is not in the list.
    notes: input.memberId ? null : input.notes || null,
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
  return rows.map(({ member, ...row }) => ({
    ...row,
    kind: row.kind as AppointmentKind,
    memberName: member?.name ?? null,
    memberPhone: member?.phone ?? null,
  }));
}

/** A linked person has to be an active one of this account's own list. */
async function assertMemberIsOurs(
  db: Parameters<Parameters<typeof withTenant>[1]>[0],
  tenantId: string,
  memberId: string | undefined,
): Promise<void> {
  if (!memberId) return;
  const found = await db.member.findFirst({
    where: { id: memberId, tenantId, archivedAt: null },
    select: { id: true },
  });
  if (!found) throw new DomainError("MEMBER_NOT_FOUND");
}

export async function addAppointment(
  context: TenantContext,
  input: AppointmentInput,
): Promise<void> {
  assertCanManage(context);
  const tenantId = context.tenant.id;
  await withTenant(tenantId, async (db) => {
    await assertMemberIsOurs(db, tenantId, input.memberId);
    await db.appointment.create({ data: { tenantId, ...toData(input) } });
  });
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
    await assertMemberIsOurs(db, tenantId, input.memberId);
    const updated = await db.appointment.updateMany({ where: { id, tenantId }, data: toData(input) });
    if (updated.count === 0) throw new DomainError("APPOINTMENT_NOT_FOUND");
  });
}

export interface MemberOption {
  id: string;
  name: string;
}

/** The active people of this account, by name, for choosing who an appointment is for. */
export async function listMemberOptions(tenantId: string): Promise<MemberOption[]> {
  return withTenant(tenantId, (db) =>
    db.member.findMany({
      where: { tenantId, archivedAt: null },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  );
}
