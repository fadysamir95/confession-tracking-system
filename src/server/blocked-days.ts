import "server-only";
import { CAPABILITIES } from "@/lib/constants";
import { addDays, differenceInCalendarDays } from "@/lib/dates";
import { canAccess, type TenantContext } from "@/server/auth";
import { withTenant } from "@/server/db";
import { DomainError } from "@/server/errors";

function assertCanManage(context: TenantContext): void {
  if (!canAccess(context, CAPABILITIES.MANAGE_SETTINGS)) throw new DomainError("CANNOT_EDIT");
}

/** The longest run of days that can be blocked in one go. */
export const MAX_BLOCKED_RANGE_DAYS = 60;

export interface BlockedDayView {
  id: string;
  date: string;
  reason: string;
}

/** Days from `today` onwards, soonest first. Past days are of no use to anyone. */
export async function listUpcomingBlockedDays(
  tenantId: string,
  today: string,
): Promise<BlockedDayView[]> {
  return withTenant(tenantId, (db) =>
    db.blockedDay.findMany({
      where: { tenantId, date: { gte: today } },
      orderBy: { date: "asc" },
      select: { id: true, date: true, reason: true },
    }),
  );
}

/**
 * Blocks one day, or every day from `date` to `endDate`, with the same reason.
 * A day that is already blocked keeps one entry and takes the new reason, so
 * entering the same day twice corrects it instead of failing.
 */
export async function addBlockedDays(
  context: TenantContext,
  input: { date: string; endDate?: string; reason: string },
  today: string,
): Promise<number> {
  assertCanManage(context);
  const end = input.endDate ?? input.date;
  const span = differenceInCalendarDays(end, input.date) + 1;
  if (input.date < today || span < 1 || span > MAX_BLOCKED_RANGE_DAYS) {
    throw new DomainError("BLOCKED_RANGE_INVALID", { max: MAX_BLOCKED_RANGE_DAYS });
  }

  const tenantId = context.tenant.id;
  await withTenant(tenantId, async (db) => {
    for (let offset = 0; offset < span; offset += 1) {
      const date = addDays(input.date, offset);
      await db.blockedDay.upsert({
        where: { tenantId_date: { tenantId, date } },
        create: { tenantId, date, reason: input.reason },
        update: { reason: input.reason },
      });
    }
  });
  return span;
}

export async function removeBlockedDay(context: TenantContext, id: string): Promise<void> {
  assertCanManage(context);
  const tenantId = context.tenant.id;
  await withTenant(tenantId, async (db) => {
    const removed = await db.blockedDay.deleteMany({ where: { id, tenantId } });
    if (removed.count === 0) throw new DomainError("BLOCKED_DAY_NOT_FOUND");
  });
}

/** Blocked days from `from` to `to`, both included, for the calendar page. */
export async function listBlockedDaysBetween(
  tenantId: string,
  from: string,
  to: string,
): Promise<BlockedDayView[]> {
  return withTenant(tenantId, (db) =>
    db.blockedDay.findMany({
      where: { tenantId, date: { gte: from, lte: to } },
      orderBy: { date: "asc" },
      select: { id: true, date: true, reason: true },
    }),
  );
}
