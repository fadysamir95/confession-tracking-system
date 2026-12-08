"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/lib/action-state";
import { CAPABILITIES } from "@/lib/constants";
import { addDays, formatDate, getTodayInTimeZone } from "@/lib/dates";
import { getRequestDictionary, getRequestLocale } from "@/lib/i18n-server";
import { buildWhatsAppAppointmentUrl } from "@/lib/whatsapp";
import { withTenant } from "@/server/db";
import {
  extendMemberSchema,
  extendUntilSchema,
  firstValidationFailure,
  formDataToObject,
  memberCreateSchema,
  memberIdSchema,
  memberUpdateSchema,
  deleteRecordSchema,
  recordConfessionSchema,
  undoConfessionSchema,
} from "@/lib/validation";
import { requireCapability } from "@/server/auth";
import {
  archiveMember,
  createMember,
  deleteConfessionRecord,
  extendMember,
  extendMemberUntil,
  markReminderSent,
  permanentlyDeleteMember,
  recordConfession,
  restoreMember,
  undoConfession,
  undoExtension,
  updateMember,
} from "@/server/member-service";
import { getSettings } from "@/server/settings";
import {
  confirmationState,
  failureState,
  refusalState,
  validationFailure,
} from "@/app/actions/error-response";

/**
 * `today` is the tenant's calendar day, not the server's.
 *
 * Every date rule in this file — refusing a future confession, refusing one
 * earlier than the last — is relative to the parish's own today. Deriving it
 * from the server clock would let a confession dated tomorrow through for a few
 * hours a day depending on where the database happens to run.
 */
async function tenantToday(tenantId: string): Promise<string> {
  const locale = await getRequestLocale();
  const settings = await getSettings(tenantId, locale);
  return getTodayInTimeZone(settings.timezone);
}

/**
 * The appointment that follows a just-recorded confession, and a WhatsApp link
 * carrying it. The date is the one the priest chose, or else the visit plus the
 * person's allowed interval. Nothing here can fail the recording: it has already
 * been saved, so any trouble just means no link is offered.
 */
async function nextAppointment(
  tenantId: string,
  memberId: string,
  confessionDate: string,
  chosen: string | undefined,
): Promise<Pick<ActionState, "appointmentUrl" | "nextDate">> {
  try {
    const locale = await getRequestLocale();
    const [settings, member] = await Promise.all([
      getSettings(tenantId, locale),
      withTenant(tenantId, (db) =>
        db.member.findUnique({
          where: { tenantId_id: { tenantId, id: memberId } },
          select: { name: true, phone: true, confessionIntervalDays: true },
        }),
      ),
    ]);
    if (!member) return {};

    const nextDate =
      chosen ??
      addDays(confessionDate, member.confessionIntervalDays ?? settings.defaultIntervalDays);
    const url = buildWhatsAppAppointmentUrl(member, nextDate, {
      countryCode: settings.whatsappCountryCode,
      dateFormat: settings.dateFormat,
      locale,
      dict: await getRequestDictionary(),
    });
    return { nextDate, ...(url ? { appointmentUrl: url } : {}) };
  } catch {
    return {};
  }
}

function refreshMemberViews(): void {
  revalidatePath("/");
  revalidatePath("/settings/archived");
}

export async function createMemberAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const context = await requireCapability(CAPABILITIES.MANAGE_MEMBERS);
  const parsed = memberCreateSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) {
    return validationFailure(firstValidationFailure(parsed.error));
  }

  try {
    await createMember(context, parsed.data, await tenantToday(context.tenant.id));
    refreshMemberViews();
  } catch (error) {
    return failureState(error, "saveMember");
  }

  redirect("/?created=1");
}

/**
 * The full add-person form, submitted from the side panel.
 *
 * Identical to `createMemberAction` — same schema, same service, same duplicate
 * check — except that it answers instead of redirecting: the panel is on the very
 * page the redirect would land on, so it needs to be told it worked in order to
 * close itself.
 */
export async function createMemberPanelAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const context = await requireCapability(CAPABILITIES.MANAGE_MEMBERS);
  const parsed = memberCreateSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) {
    return validationFailure(firstValidationFailure(parsed.error));
  }

  try {
    await createMember(context, parsed.data, await tenantToday(context.tenant.id));
    refreshMemberViews();
    return { ok: true, message: "" };
  } catch (error) {
    return failureState(error, "saveMember");
  }
}

/**
 * Add a person from the "record a confession" window, without leaving it.
 *
 * The same rules as the full form — same schema, same duplicate check, same
 * service — but it hands back the new member's id instead of redirecting, so the
 * window can go straight on to recording their confession.
 */
export async function createMemberInlineAction(input: {
  name: string;
  phone?: string;
}): Promise<ActionState & { memberId?: string }> {
  const context = await requireCapability(CAPABILITIES.MANAGE_MEMBERS);
  const parsed = memberCreateSchema.safeParse(input);
  if (!parsed.success) {
    return validationFailure(firstValidationFailure(parsed.error));
  }

  try {
    const memberId = await createMember(
      context,
      parsed.data,
      await tenantToday(context.tenant.id),
    );
    refreshMemberViews();
    return { ok: true, message: "", memberId };
  } catch (error) {
    return failureState(error, "saveMember");
  }
}

/** The edit form, submitted from the side panel: answers instead of redirecting. */
export async function updateMemberPanelAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const context = await requireCapability(CAPABILITIES.MANAGE_MEMBERS);
  const parsed = memberUpdateSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) {
    return validationFailure(firstValidationFailure(parsed.error));
  }

  try {
    await updateMember(context, parsed.data);
    refreshMemberViews();
    return { ok: true, message: "" };
  } catch (error) {
    return failureState(error, "updateMember");
  }
}

export async function updateMemberAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const context = await requireCapability(CAPABILITIES.MANAGE_MEMBERS);
  const parsed = memberUpdateSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) {
    return validationFailure(firstValidationFailure(parsed.error));
  }

  try {
    await updateMember(context, parsed.data);
    refreshMemberViews();
  } catch (error) {
    return failureState(error, "updateMember");
  }

  redirect("/?updated=1");
}

export async function recordConfessionAction(input: {
  memberId: string;
  confessionDate: string;
  nextConfessionDate?: string;
}): Promise<ActionState> {
  const context = await requireCapability(CAPABILITIES.MANAGE_MEMBERS);
  const parsed = recordConfessionSchema.safeParse(input);
  if (!parsed.success) {
    return validationFailure(firstValidationFailure(parsed.error));
  }

  try {
    await recordConfession(
      context,
      parsed.data.memberId,
      parsed.data.confessionDate,
      await tenantToday(context.tenant.id),
      parsed.data.nextConfessionDate,
    );
    refreshMemberViews();
    const confirmation = await confirmationState("recorded");
    return {
      ...confirmation,
      ...(await nextAppointment(
        context.tenant.id,
        parsed.data.memberId,
        parsed.data.confessionDate,
        parsed.data.nextConfessionDate,
      )),
    };
  } catch (error) {
    return failureState(error, "recordConfession");
  }
}

/** Remove one entry from a person's history (a mistaken attendance). */
export async function deleteConfessionRecordAction(input: {
  memberId: string;
  recordId: string;
}): Promise<ActionState> {
  const context = await requireCapability(CAPABILITIES.MANAGE_MEMBERS);
  const parsed = deleteRecordSchema.safeParse(input);
  if (!parsed.success) {
    return validationFailure(firstValidationFailure(parsed.error));
  }

  try {
    await deleteConfessionRecord(context, parsed.data.memberId, parsed.data.recordId);
    refreshMemberViews();
    return confirmationState("confessionDeleted");
  } catch (error) {
    return failureState(error, "recordConfession");
  }
}

export async function undoConfessionAction(input: {
  memberId: string;
  confessionDate: string;
}): Promise<ActionState> {
  const context = await requireCapability(CAPABILITIES.MANAGE_MEMBERS);
  const parsed = undoConfessionSchema.safeParse(input);
  if (!parsed.success) {
    return validationFailure(firstValidationFailure(parsed.error));
  }

  try {
    await undoConfession(context, parsed.data.memberId, parsed.data.confessionDate);
    refreshMemberViews();
    return confirmationState("confessionUndone");
  } catch (error) {
    return failureState(error, "undoConfession");
  }
}

/**
 * Note that the reminder link was opened for a member.
 *
 * Deliberately returns nothing and shows nothing. The click that calls this
 * also opens WhatsApp in a new tab, so by the time the round trip finishes the
 * priest is looking at a conversation, not at this page — and the one thing
 * that could usefully be said is "reminder sent", which nobody can know. The
 * link is not blocked on it either way: a marker that failed to save is a
 * cosmetic loss, and delaying or suppressing the message to protect a cosmetic
 * loss would trade the thing that matters for the thing that does not.
 *
 * So a failure here is swallowed, deliberately and on purpose. The alternative
 * is a red toast appearing on a screen the priest has already left, telling
 * them about a problem with something they do not care about.
 */
export async function markReminderSentAction(memberId: string): Promise<void> {
  try {
    const context = await requireCapability(CAPABILITIES.MANAGE_MEMBERS);
    const parsedId = memberIdSchema.safeParse(memberId);
    if (!parsedId.success) return;

    await markReminderSent(context, parsedId.data);
    refreshMemberViews();
  } catch {
    // As above: the message is already on its way. See the note above.
  }
}

/** Extend a member's grace to a day the priest typed in. */
export async function extendMemberUntilAction(input: {
  memberId: string;
  date: string;
}): Promise<ActionState> {
  const context = await requireCapability(CAPABILITIES.MANAGE_MEMBERS);
  const parsed = extendUntilSchema.safeParse(input);
  if (!parsed.success) {
    return validationFailure(firstValidationFailure(parsed.error));
  }

  try {
    const locale = await getRequestLocale();
    const settings = await getSettings(context.tenant.id, locale);
    await extendMemberUntil(
      context,
      parsed.data.memberId,
      parsed.data.date,
      getTodayInTimeZone(settings.timezone),
    );
    refreshMemberViews();
    return confirmationState("extendedTo", {
      date: formatDate(parsed.data.date, settings.dateFormat, locale),
    });
  } catch (error) {
    return failureState(error, "extendMember");
  }
}

export async function extendMemberAction(input: {
  memberId: string;
  days: number;
}): Promise<ActionState> {
  const context = await requireCapability(CAPABILITIES.MANAGE_MEMBERS);
  const parsed = extendMemberSchema.safeParse(input);
  if (!parsed.success) {
    return validationFailure(firstValidationFailure(parsed.error));
  }

  try {
    await extendMember(
      context,
      parsed.data.memberId,
      parsed.data.days,
      await tenantToday(context.tenant.id),
    );
    refreshMemberViews();
    return confirmationState("extended", { days: parsed.data.days });
  } catch (error) {
    return failureState(error, "extendMember");
  }
}

export async function undoExtensionAction(memberId: string): Promise<ActionState> {
  const context = await requireCapability(CAPABILITIES.MANAGE_MEMBERS);
  const parsedId = memberIdSchema.safeParse(memberId);
  if (!parsedId.success) return refusalState("MEMBER_NOT_FOUND");

  try {
    await undoExtension(context, parsedId.data);
    refreshMemberViews();
    return confirmationState("extensionRemoved");
  } catch (error) {
    return failureState(error, "undoExtension");
  }
}

export async function archiveMemberAction(memberId: string): Promise<ActionState> {
  const context = await requireCapability(CAPABILITIES.MANAGE_MEMBERS);
  const parsedId = memberIdSchema.safeParse(memberId);
  if (!parsedId.success) return refusalState("MEMBER_NOT_FOUND");

  try {
    await archiveMember(context, parsedId.data);
    refreshMemberViews();
    return confirmationState("archived");
  } catch (error) {
    return failureState(error, "archiveMember");
  }
}

export async function restoreMemberAction(memberId: string): Promise<ActionState> {
  const context = await requireCapability(CAPABILITIES.MANAGE_MEMBERS);
  const parsedId = memberIdSchema.safeParse(memberId);
  if (!parsedId.success) return refusalState("ARCHIVED_MEMBER_NOT_FOUND");

  try {
    await restoreMember(context, parsedId.data);
    refreshMemberViews();
    return confirmationState("restored");
  } catch (error) {
    return failureState(error, "restoreMember");
  }
}

export async function permanentlyDeleteMemberAction(
  memberId: string,
  currentPassword: string,
): Promise<ActionState> {
  // The gate is DELETE_MEMBERS, not MANAGE_MEMBERS: a priest who can archive
  // and restore a member must not be able to erase one irreversibly.
  const context = await requireCapability(CAPABILITIES.DELETE_MEMBERS);
  const parsedId = memberIdSchema.safeParse(memberId);
  if (!parsedId.success) return refusalState("MEMBER_NOT_FOUND");

  try {
    await permanentlyDeleteMember(context, parsedId.data, currentPassword);
    refreshMemberViews();
    return confirmationState("deleted");
  } catch (error) {
    return failureState(error, "deleteMember");
  }
}
