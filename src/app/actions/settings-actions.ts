"use server";

import { revalidatePath } from "next/cache";
import { AUDIT_ACTIONS, CAPABILITIES } from "@/lib/constants";
import type { ActionState } from "@/lib/action-state";
import {
  blockedDaysSchema,
  firstValidationFailure,
  formDataToObject,
  removeBlockedDaySchema,
  settingsSchema,
} from "@/lib/validation";
import { addBlockedDays, removeBlockedDay } from "@/server/blocked-days";
import { getTodayInTimeZone } from "@/lib/dates";
import { getRequestLocale } from "@/lib/i18n-server";
import { getSettings } from "@/server/settings";
import { requireCapability } from "@/server/auth";
import { recordAudit } from "@/server/audit";
import { withTenant } from "@/server/db";
import {
  confirmationState,
  failureState,
  validationFailure,
} from "@/app/actions/error-response";

export async function updateSettingsAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const context = await requireCapability(CAPABILITIES.MANAGE_SETTINGS);
  const parsed = settingsSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) {
    return validationFailure(firstValidationFailure(parsed.error));
  }

  // The settings write and its audit entry share one tenant-scoped
  // transaction, so a saved change is never recorded without a trail entry and
  // the trail entry can never be written for a different tenant.
  await withTenant(context.tenant.id, async (db) => {
    await db.tenantSettings.upsert({
      where: { tenantId: context.tenant.id },
      update: parsed.data,
      create: { tenantId: context.tenant.id, ...parsed.data },
    });
    await recordAudit(db, {
      tenantId: context.tenant.id,
      action: AUDIT_ACTIONS.SETTINGS_UPDATED,
      userId: context.user.id,
    });
  });

  revalidatePath("/");
  revalidatePath("/settings");
  return confirmationState("settingsSaved");
}

/** Block a day, or a run of days, with the reason shown when an appointment lands on it. */
export async function addBlockedDaysAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const context = await requireCapability(CAPABILITIES.MANAGE_SETTINGS);
  const parsed = blockedDaysSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) {
    return validationFailure(firstValidationFailure(parsed.error));
  }

  try {
    const settings = await getSettings(context.tenant.id, await getRequestLocale());
    await addBlockedDays(context, parsed.data, getTodayInTimeZone(settings.timezone));
    revalidatePath("/", "layout");
    return confirmationState("blockedDaysSaved");
  } catch (error) {
    return failureState(error, "saveBlockedDays");
  }
}

export async function removeBlockedDayAction(input: { id: string }): Promise<ActionState> {
  const context = await requireCapability(CAPABILITIES.MANAGE_SETTINGS);
  const parsed = removeBlockedDaySchema.safeParse(input);
  if (!parsed.success) {
    return validationFailure(firstValidationFailure(parsed.error));
  }

  try {
    await removeBlockedDay(context, parsed.data.id);
    revalidatePath("/", "layout");
    return confirmationState("blockedDayRemoved");
  } catch (error) {
    return failureState(error, "saveBlockedDays");
  }
}
