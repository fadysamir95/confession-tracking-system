import "server-only";
import {
  AUDIT_ACTIONS,
  CAPABILITIES,
  UNDO_CONFESSION_WINDOW_MINUTES,
} from "@/lib/constants";
import { addDays, isValidIsoDate } from "@/lib/dates";
import type { MemberCreateInput, MemberUpdateInput } from "@/lib/validation";
import { normalizeName, normalizePhone } from "@/lib/utils";
import { DomainError } from "@/server/errors";
import { canAccess, type TenantContext } from "@/server/auth";
import { verifyPassword } from "@/server/password";
import { withTenant, type TenantDb } from "@/server/db";
import type { ErrorCode } from "@/lib/error-codes";

function validateConfessionDate(date: string, today: string): void {
  if (!isValidIsoDate(date)) {
    throw new DomainError("INVALID_DATE");
  }
  if (date > today) {
    throw new DomainError("FUTURE_DATE");
  }
}

/**
 * Authorization is expressed as a capability check against the caller's
 * membership role and throws rather than redirecting, because these functions
 * are reached from server actions that need to surface a message to the user.
 *
 * The third argument is an `ErrorCode` rather than a sentence, because the
 * refusal differs per operation: a priest who cannot record is in a different
 * position from a priest who cannot erase, and only the action layer knows the
 * language to explain either in.
 */
function assertCapability(
  context: TenantContext,
  capability: (typeof CAPABILITIES)[keyof typeof CAPABILITIES],
  code: ErrorCode,
): void {
  if (!canAccess(context, capability)) {
    throw new DomainError(code);
  }
}

type MemberTransaction = Pick<TenantDb, "member">;

function duplicateMemberError(archived: boolean): DomainError {
  return new DomainError(archived ? "ARCHIVED_DUPLICATE" : "DUPLICATE_MEMBER");
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

/**
 * Duplicate detection is scoped to the tenant as well as the member.
 *
 * Uniqueness is a per-tenant rule, enforced by the composite constraint
 * (tenantId, nameNormalized, phoneNormalized). Two different tenants may hold
 * the same person, so this must not be treated as a global collision.
 */
async function assertNoDuplicate(
  db: MemberTransaction,
  tenantId: string,
  nameNormalized: string,
  phoneNormalized: string | null,
  excludeMemberId?: string,
): Promise<void> {
  if (!phoneNormalized) return;

  const duplicate = await db.member.findFirst({
    where: {
      tenantId,
      nameNormalized,
      phoneNormalized,
      ...(excludeMemberId ? { id: { not: excludeMemberId } } : {}),
    },
    select: { archivedAt: true },
  });

  if (duplicate) {
    throw duplicateMemberError(Boolean(duplicate.archivedAt));
  }
}

export async function createMember(
  context: TenantContext,
  input: MemberCreateInput,
  today: string,
): Promise<string> {
  assertCapability(context, CAPABILITIES.MANAGE_MEMBERS, "CANNOT_ADD");

  if (input.lastConfessionDate) {
    validateConfessionDate(input.lastConfessionDate, today);
  }

  const tenantId = context.tenant.id;
  const nameNormalized = normalizeName(input.name);
  const phoneNormalized = input.phone ? normalizePhone(input.phone) : null;

  try {
    return await withTenant(tenantId, async (db) => {
      await assertNoDuplicate(db, tenantId, nameNormalized, phoneNormalized);

      const member = await db.member.create({
        data: {
          tenantId,
          name: input.name,
          nameNormalized,
          phone: input.phone ?? null,
          phoneNormalized,
          lastConfessionDate: input.lastConfessionDate ?? null,
          confessionIntervalDays: input.customIntervalDays ?? null,
          administrativeNote: input.administrativeNote ?? null,
        },
      });

      if (input.lastConfessionDate) {
        // The composite foreign key on ConfessionRecord also requires the
        // recordedById to be a member of this tenant, so the attribution is
        // checked by the database and not merely by this call site.
        await db.confessionRecord.create({
          data: {
            tenantId,
            memberId: member.id,
            confessionDate: input.lastConfessionDate,
            recordedById: context.user.id,
          },
        });
      }

      await db.auditLog.create({
        data: {
          tenantId,
          action: AUDIT_ACTIONS.MEMBER_CREATED,
          userId: context.user.id,
          memberId: member.id,
        },
      });

      return member.id;
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw duplicateMemberError(false);
    }
    throw error;
  }
}

export async function updateMember(
  context: TenantContext,
  input: MemberUpdateInput,
): Promise<void> {
  assertCapability(context, CAPABILITIES.MANAGE_MEMBERS, "CANNOT_EDIT");

  const tenantId = context.tenant.id;
  const nameNormalized = normalizeName(input.name);
  const phoneNormalized = input.phone ? normalizePhone(input.phone) : null;

  try {
    await withTenant(tenantId, async (db) => {
      // Looked up by the composite key rather than by bare id. If the id
      // belongs to another tenant the lookup simply finds nothing, and the
      // caller is told the member does not exist without learning that it does.
      const existing = await db.member.findUnique({
        where: { tenantId_id: { tenantId, id: input.id } },
        select: { id: true, archivedAt: true, lastConfessionDate: true },
      });

      if (!existing || existing.archivedAt) {
        throw new DomainError("MEMBER_NOT_FOUND");
      }

      // A next date only means something after a visit, and has to come after it.
      const nextConfessionDate =
        existing.lastConfessionDate ? (input.nextConfessionDate ?? null) : null;
      if (nextConfessionDate && nextConfessionDate <= existing.lastConfessionDate!) {
        throw new DomainError("NEXT_DATE_NOT_AFTER");
      }

      await assertNoDuplicate(db, tenantId, nameNormalized, phoneNormalized, input.id);

      await db.member.update({
        where: { tenantId_id: { tenantId, id: input.id } },
        data: {
          name: input.name,
          nameNormalized,
          phone: input.phone ?? null,
          phoneNormalized,
          confessionIntervalDays: input.customIntervalDays ?? null,
          administrativeNote: input.administrativeNote ?? null,
          nextConfessionDate,
        },
      });
      await db.auditLog.create({
        data: {
          tenantId,
          action: AUDIT_ACTIONS.MEMBER_UPDATED,
          userId: context.user.id,
          memberId: input.id,
        },
      });
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw duplicateMemberError(false);
    }
    throw error;
  }
}

export async function recordConfession(
  context: TenantContext,
  memberId: string,
  confessionDate: string,
  today: string,
  nextConfessionDate?: string | null,
): Promise<void> {
  assertCapability(context, CAPABILITIES.MANAGE_MEMBERS, "CANNOT_RECORD");
  validateConfessionDate(confessionDate, today);
  // Optional: a date the priest chose for the next visit. It has to come after
  // this one, or it would describe a due date that is already behind the member.
  if (nextConfessionDate && nextConfessionDate <= confessionDate) {
    throw new DomainError("NEXT_DATE_NOT_AFTER");
  }
  const tenantId = context.tenant.id;

  await withTenant(tenantId, async (db) => {
    const member = await db.member.findUnique({
      where: { tenantId_id: { tenantId, id: memberId } },
      select: {
        id: true,
        name: true,
        lastConfessionDate: true,
        archivedAt: true,
      },
    });

    if (!member || member.archivedAt) {
      throw new DomainError("MEMBER_NOT_FOUND");
    }

    if (confessionDate === member.lastConfessionDate) {
      throw new DomainError("DUPLICATE_DATE");
    }

    if (member.lastConfessionDate && confessionDate < member.lastConfessionDate) {
      throw new DomainError("DATE_OUT_OF_ORDER");
    }

    const existingRecord = await db.confessionRecord.findUnique({
      where: {
        tenantId_memberId_confessionDate: {
          tenantId,
          memberId,
          confessionDate,
        },
      },
      select: { id: true },
    });

    if (existingRecord) {
      throw new DomainError("DUPLICATE_DATE");
    }

    await db.confessionRecord.create({
      data: {
        tenantId,
        memberId,
        confessionDate,
        recordedById: context.user.id,
      },
    });
    await db.member.update({
      where: { tenantId_id: { tenantId, id: memberId } },
      data: {
        lastConfessionDate: confessionDate,
        // A new date opens a new period, and both of these belong to the one
        // that just closed. Left in place, a member who came back would go on
        // carrying a "reminded" marker about a limit that no longer applies and
        // an extension that was never meant to survive their return — so they
        // would silently skip the next round of follow-up, which is the one
        // failure mode of a reminder marker that actually costs something.
        //
        // Clearing an interval edit is deliberately *not* done here, and the
        // reason is that it would be invisible. Fixing a mistyped limit should
        // do exactly what it says; a grace that turns out to be longer than the
        // corrected limit is visible in the drawer and can be taken back there.
        reminderSentAt: null,
        extendedUntil: null,
        // Belongs to the period that just closed; this visit may set a new one.
        nextConfessionDate: nextConfessionDate ?? null,
      },
    });
    await db.auditLog.create({
      data: {
        tenantId,
        action: AUDIT_ACTIONS.CONFESSION_RECORDED,
        userId: context.user.id,
        memberId,
      },
    });
  });
}

/**
 * Take back the confession date that was just recorded.
 *
 * Narrow on purpose. This exists for the slip of the thumb — the wrong person
 * tapped, the wrong day picked — not for rewriting history, so it refuses unless
 * the record is the member's *latest* and was created within
 * `UNDO_CONFESSION_WINDOW_MINUTES`. Anything older is a correction to the
 * attendance history and stays out of reach of a button.
 *
 * The member goes back to the previous record's date (or to none). The reminder
 * marker and extension that recording cleared are not restored: they belonged to
 * a period that no longer exists, and guessing them back would be worse than
 * leaving the member plainly due.
 */
export async function undoConfession(
  context: TenantContext,
  memberId: string,
  confessionDate: string,
  now: Date = new Date(),
): Promise<void> {
  assertCapability(context, CAPABILITIES.MANAGE_MEMBERS, "CANNOT_RECORD");
  const tenantId = context.tenant.id;

  await withTenant(tenantId, async (db) => {
    const member = await db.member.findUnique({
      where: { tenantId_id: { tenantId, id: memberId } },
      select: { archivedAt: true, lastConfessionDate: true },
    });
    if (!member || member.archivedAt) {
      throw new DomainError("MEMBER_NOT_FOUND");
    }

    const record = await db.confessionRecord.findUnique({
      where: {
        tenantId_memberId_confessionDate: { tenantId, memberId, confessionDate },
      },
      select: { id: true, createdAt: true },
    });
    const windowMs = UNDO_CONFESSION_WINDOW_MINUTES * 60_000;
    if (
      !record ||
      member.lastConfessionDate !== confessionDate ||
      now.getTime() - record.createdAt.getTime() > windowMs
    ) {
      throw new DomainError("UNDO_UNAVAILABLE", {
        minutes: UNDO_CONFESSION_WINDOW_MINUTES,
      });
    }

    await db.confessionRecord.delete({ where: { id: record.id } });
    const previous = await db.confessionRecord.findFirst({
      where: { tenantId, memberId },
      orderBy: { confessionDate: "desc" },
      select: { confessionDate: true },
    });
    await db.member.update({
      where: { tenantId_id: { tenantId, id: memberId } },
      data: {
        lastConfessionDate: previous?.confessionDate ?? null,
        // The date chosen at that visit goes with it.
        nextConfessionDate: null,
      },
    });
    await db.auditLog.create({
      data: {
        tenantId,
        action: AUDIT_ACTIONS.CONFESSION_UNDONE,
        userId: context.user.id,
        memberId,
      },
    });
  });
}

/**
 * Remove one entry from a member's history — for the attendance recorded by
 * mistake that is no longer within the undo window.
 *
 * Unlike `undoConfession`, which is for the slip of the thumb and refuses
 * anything old, this is the deliberate correction, so it is reachable only from
 * the history itself, behind a confirmation. It removes exactly the record named
 * (found by id *within this tenant and this member*, so another parish's record
 * reads as absent), then puts the member's "last confession" back to the latest
 * date that remains, or to none. The audit log notes it as a taking-back.
 */
export async function deleteConfessionRecord(
  context: TenantContext,
  memberId: string,
  recordId: string,
): Promise<void> {
  assertCapability(context, CAPABILITIES.MANAGE_MEMBERS, "CANNOT_RECORD");
  const tenantId = context.tenant.id;

  await withTenant(tenantId, async (db) => {
    const record = await db.confessionRecord.findFirst({
      where: { id: recordId, tenantId, memberId },
      select: { id: true },
    });
    if (!record) throw new DomainError("RECORD_NOT_FOUND");

    await db.confessionRecord.delete({ where: { id: record.id } });
    const latest = await db.confessionRecord.findFirst({
      where: { tenantId, memberId },
      orderBy: { confessionDate: "desc" },
      select: { confessionDate: true },
    });
    const current = await db.member.findUnique({
      where: { tenantId_id: { tenantId, id: memberId } },
      select: { lastConfessionDate: true },
    });
    const latestChanged = current?.lastConfessionDate !== (latest?.confessionDate ?? null);
    await db.member.update({
      where: { tenantId_id: { tenantId, id: memberId } },
      data: {
        lastConfessionDate: latest?.confessionDate ?? null,
        // Only when the latest visit went: a date chosen at that visit goes with
        // it, while removing an older entry leaves the current period alone.
        ...(latestChanged ? { nextConfessionDate: null } : {}),
      },
    });
    await db.auditLog.create({
      data: {
        tenantId,
        action: AUDIT_ACTIONS.CONFESSION_UNDONE,
        userId: context.user.id,
        memberId,
      },
    });
  });
}

/**
 * Note that the reminder link was opened for a member.
 *
 * Called from the click on the link rather than from any confirmation of
 * delivery, because there is nothing to confirm: the link points at WhatsApp,
 * and nothing in this system can see whether the message was sent, read, or
 * answered. Recording "opened" as though it were "received" would put a claim in
 * the audit log that no evidence supports, and a priest deciding whether to
 * follow up again deserves to know the difference.
 *
 * Idempotent by nature — it is a timestamp being set, not a count being
 * incremented — so a double click, a re-render, or a retry writes the same
 * thing twice over and costs nothing but a row.
 */
export async function markReminderSent(
  context: TenantContext,
  memberId: string,
): Promise<void> {
  assertCapability(context, CAPABILITIES.MANAGE_MEMBERS, "CANNOT_RECORD");
  const tenantId = context.tenant.id;

  await withTenant(tenantId, async (db) => {
    const result = await db.member.updateMany({
      where: { tenantId, id: memberId, archivedAt: null },
      data: { reminderSentAt: new Date() },
    });

    if (result.count === 0) {
      throw new DomainError("MEMBER_NOT_FOUND");
    }

    await db.auditLog.create({
      data: {
        tenantId,
        action: AUDIT_ACTIONS.MEMBER_REMINDED,
        userId: context.user.id,
        memberId,
      },
    });
  });
}

/**
 * Give a member more time, until a date the priest chose.
 *
 * Counted from today rather than from the date they were due, and that is the
 * only way this can be the operation a priest means by it. They are looking at
 * somebody who is already late — by two days or by two hundred — and "extend
 * the duration" means give them time from *now*. Counting from the old due date
 * would leave the badly-overdue cases exactly as late as they were, or worse,
 * and the control would appear to have done nothing.
 *
 * Only ever extends. A second extension of a member who already has a longer one
 * takes the later of the two dates, so this cannot be used to shorten a grace
 * back down; `undoExtension` is the only way to take one away, and it is a
 * single click.
 */
export async function extendMember(
  context: TenantContext,
  memberId: string,
  days: number,
  today: string,
): Promise<void> {
  await extendMemberTo(context, memberId, addDays(today, days));
}

/** The furthest a grace may be set, from today. */
const MAX_EXTENSION_DAYS = 365;

/**
 * The same grace, ending on a day the priest chose rather than a preset length.
 *
 * Held to the same rules as the presets — only ever extends, never shortens —
 * plus two of its own: the day must be after today (a grace that ends today or
 * earlier changes nothing and would read as a mistake), and no more than a year
 * out (a typo in the year would otherwise silence a member's follow-up for
 * decades).
 */
export async function extendMemberUntil(
  context: TenantContext,
  memberId: string,
  until: string,
  today: string,
): Promise<void> {
  if (!isValidIsoDate(until)) throw new DomainError("INVALID_DATE");
  if (until <= today) throw new DomainError("EXTENSION_NOT_FUTURE");
  if (until > addDays(today, MAX_EXTENSION_DAYS)) {
    throw new DomainError("EXTENSION_TOO_FAR");
  }
  await extendMemberTo(context, memberId, until);
}

async function extendMemberTo(
  context: TenantContext,
  memberId: string,
  requested: string,
): Promise<void> {
  assertCapability(context, CAPABILITIES.MANAGE_MEMBERS, "CANNOT_RECORD");
  const tenantId = context.tenant.id;

  await withTenant(tenantId, async (db) => {
    // Read-then-write, both sides carrying the tenant. The read is scoped to
    // this tenant so a member id belonging to a parish that is not ours reads as
    // absent rather than as somebody else's extension to compare against, and
    // the write repeats the predicate so that the check and the change cannot
    // come apart.
    const member = await db.member.findUnique({
      where: { tenantId_id: { tenantId, id: memberId } },
      select: { id: true, extendedUntil: true, archivedAt: true },
    });

    if (!member || member.archivedAt) {
      throw new DomainError("MEMBER_NOT_FOUND");
    }

    await db.member.updateMany({
      where: { tenantId, id: memberId, archivedAt: null },
      data: {
        extendedUntil:
          member.extendedUntil && member.extendedUntil > requested
            ? member.extendedUntil
            : requested,
      },
    });

    await db.auditLog.create({
      data: {
        tenantId,
        action: AUDIT_ACTIONS.MEMBER_EXTENDED,
        userId: context.user.id,
        memberId,
      },
    });
  });
}

/**
 * Take back an extension.
 *
 * Separate from "extend by less", because the honest thing to do when a priest
 * changes their mind is to return the member to where the calendar said they
 * were, and there is no number of days that expresses that. A negative
 * extension would be the same operation wearing a disguise, and it would need
 * the member's original due date to be even possible.
 */
export async function undoExtension(
  context: TenantContext,
  memberId: string,
): Promise<void> {
  assertCapability(context, CAPABILITIES.MANAGE_MEMBERS, "CANNOT_RECORD");
  const tenantId = context.tenant.id;

  await withTenant(tenantId, async (db) => {
    const result = await db.member.updateMany({
      where: { tenantId, id: memberId, archivedAt: null, extendedUntil: { not: null } },
      data: { extendedUntil: null },
    });

    if (result.count === 0) {
      // Either there is no such member in this tenant, or the member has no
      // extension to take back. The first is a refusal and the second is a
      // no-op the caller reports as "nothing to undo", and neither should be
      // told apart by guessing: a member that is not there must not be reported
      // as merely unextended, because the two mean very different things to a
      // caller deciding whether it acted on a real member.
      const exists = await db.member.count({
        where: { tenantId, id: memberId, archivedAt: null },
      });
      throw new DomainError(exists === 0 ? "MEMBER_NOT_FOUND" : "NO_EXTENSION_TO_UNDO");
    }

    await db.auditLog.create({
      data: {
        tenantId,
        action: AUDIT_ACTIONS.MEMBER_EXTENSION_REMOVED,
        userId: context.user.id,
        memberId,
      },
    });
  });
}

export async function archiveMember(
  context: TenantContext,
  memberId: string,
): Promise<void> {
  assertCapability(context, CAPABILITIES.MANAGE_MEMBERS, "CANNOT_ARCHIVE");
  const tenantId = context.tenant.id;

  await withTenant(tenantId, async (db) => {
    // updateMany with a tenant predicate is what makes this safe: a member id
    // from another tenant matches no row, so the archive is a no-op that the
    // caller reports as "not found" rather than a cross-tenant write.
    const result = await db.member.updateMany({
      where: { tenantId, id: memberId, archivedAt: null },
      data: { archivedAt: new Date() },
    });

    if (result.count === 0) {
      throw new DomainError("MEMBER_NOT_FOUND");
    }

    await db.auditLog.create({
      data: {
        tenantId,
        action: AUDIT_ACTIONS.MEMBER_ARCHIVED,
        userId: context.user.id,
        memberId,
      },
    });
  });
}

export async function restoreMember(
  context: TenantContext,
  memberId: string,
): Promise<void> {
  assertCapability(context, CAPABILITIES.MANAGE_MEMBERS, "CANNOT_RESTORE");
  const tenantId = context.tenant.id;

  await withTenant(tenantId, async (db) => {
    const result = await db.member.updateMany({
      where: { tenantId, id: memberId, archivedAt: { not: null } },
      data: { archivedAt: null },
    });

    if (result.count === 0) {
      throw new DomainError("MEMBER_NOT_FOUND");
    }

    await db.auditLog.create({
      data: {
        tenantId,
        action: AUDIT_ACTIONS.MEMBER_RESTORED,
        userId: context.user.id,
        memberId,
      },
    });
  });
}

export async function permanentlyDeleteMember(
  context: TenantContext,
  memberId: string,
  currentPassword: string,
): Promise<void> {
  assertCapability(context, CAPABILITIES.DELETE_MEMBERS, "ADMIN_ONLY_DELETE");
  if (typeof currentPassword !== "string" || currentPassword.length === 0) {
    throw new DomainError("PASSWORD_REQUIRED");
  }
  if (currentPassword.length > 200) {
    throw new DomainError("INVALID_PASSWORD");
  }

  const tenantId = context.tenant.id;

  await withTenant(tenantId, async (db) => {
    const [member, actorRecord] = await Promise.all([
      db.member.findUnique({
        where: { tenantId_id: { tenantId, id: memberId } },
        select: { id: true, archivedAt: true },
      }),
      // User is a global identity table and is not under RLS; it is read here
      // only to re-verify the actor's own password for step-up confirmation.
      db.user.findUnique({
        where: { id: context.user.id },
        select: { passwordHash: true, isActive: true },
      }),
    ]);

    if (!member || !member.archivedAt) {
      throw new DomainError("ARCHIVED_MEMBER_NOT_FOUND");
    }

    if (
      !actorRecord?.isActive ||
      !(await verifyPassword(actorRecord.passwordHash, currentPassword))
    ) {
      throw new DomainError("INVALID_PASSWORD");
    }

    await db.auditLog.create({
      data: {
        tenantId,
        action: AUDIT_ACTIONS.MEMBER_PERMANENTLY_DELETED,
        userId: context.user.id,
        // The member is being erased; do not retain its identifier in the audit trail.
        memberId: null,
      },
    });
    await db.member.delete({ where: { tenantId_id: { tenantId, id: memberId } } });
  });
}
