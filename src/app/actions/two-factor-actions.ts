"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ActionState } from "@/lib/action-state";
import { AUDIT_ACTIONS } from "@/lib/constants";
import { resolveLocale } from "@/lib/i18n";
import { LOCALE_COOKIE, localeCookieOptions } from "@/lib/i18n-server";
import { formDataToObject, twoFactorCodeSchema, disableTwoFactorSchema } from "@/lib/validation";
import { recordAudit } from "@/server/audit";
import { createSession, getTenantContext } from "@/server/auth";
import { prisma, withTenant } from "@/server/db";
import {
  beginSetup,
  clearPendingLogin,
  confirmSetup,
  disableTwoFactor,
  readPendingLogin,
  verifySecondFactor,
} from "@/server/two-factor";
import { confirmationState, failureState, refusalState } from "@/app/actions/error-response";

/** What the settings panel needs back: the secret to show, or the recovery codes to keep. */
export interface TwoFactorState extends ActionState {
  secret?: string;
  uri?: string;
  recoveryCodes?: string[];
}

export async function beginTwoFactorAction(): Promise<TwoFactorState> {
  const context = await getTenantContext();
  if (!context) return refusalState("SESSION_EXPIRED");

  try {
    const setup = await beginSetup(context.user.id, context.user.email);
    return { ok: true, message: "", ...setup };
  } catch (error) {
    return failureState(error, "twoFactorSetup");
  }
}

export async function confirmTwoFactorAction(
  _previous: TwoFactorState,
  formData: FormData,
): Promise<TwoFactorState> {
  const context = await getTenantContext();
  if (!context) return refusalState("SESSION_EXPIRED");

  const parsed = twoFactorCodeSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return refusalState("INVALID_TWO_FACTOR_CODE");

  try {
    const recoveryCodes = await confirmSetup(context.user.id, parsed.data.code);
    await withTenant(context.tenant.id, (db) =>
      recordAudit(db, {
        tenantId: context.tenant.id,
        action: AUDIT_ACTIONS.TWO_FACTOR_ENABLED,
        userId: context.user.id,
      }),
    );
    revalidatePath("/settings");
    return { ...(await confirmationState("twoFactorEnabled")), recoveryCodes };
  } catch (error) {
    return failureState(error, "twoFactorSetup");
  }
}

export async function disableTwoFactorAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const context = await getTenantContext();
  if (!context) return refusalState("SESSION_EXPIRED");

  const parsed = disableTwoFactorSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return refusalState("INVALID_TWO_FACTOR_CODE");

  try {
    await disableTwoFactor(context.user.id, parsed.data.password, parsed.data.code);
    await withTenant(context.tenant.id, (db) =>
      recordAudit(db, {
        tenantId: context.tenant.id,
        action: AUDIT_ACTIONS.TWO_FACTOR_DISABLED,
        userId: context.user.id,
      }),
    );
    revalidatePath("/settings");
    return confirmationState("twoFactorDisabled");
  } catch (error) {
    return failureState(error, "twoFactorSetup");
  }
}

/**
 * The second step of signing in.
 *
 * Who is signing in comes from the signed, five-minute cookie the first step
 * left, never from the form: a submitted user id would let anybody try codes
 * against any account. No cookie, or an expired one, sends the visitor back to
 * the password step.
 */
export async function verifyLoginAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const userId = await readPendingLogin();
  if (!userId) redirect("/login");

  const parsed = twoFactorCodeSchema.safeParse(formDataToObject(formData));
  if (!parsed.success || !(await verifySecondFactor(userId, parsed.data.code))) {
    return refusalState("INVALID_TWO_FACTOR_CODE");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { locale: true, isActive: true },
  });
  if (!user?.isActive) redirect("/login");

  await clearPendingLogin();
  await createSession(userId);
  (await cookies()).set(LOCALE_COOKIE, resolveLocale(user.locale), localeCookieOptions());
  redirect("/");
}
