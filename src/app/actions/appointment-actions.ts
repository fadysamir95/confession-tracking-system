"use server";

import { revalidatePath } from "next/cache";
import { CAPABILITIES } from "@/lib/constants";
import type { ActionState } from "@/lib/action-state";
import {
  appointmentSchema,
  firstValidationFailure,
  formDataToObject,
  removeAppointmentSchema,
} from "@/lib/validation";
import { addAppointment, removeAppointment } from "@/server/appointments";
import { requireCapability } from "@/server/auth";
import { confirmationState, failureState, validationFailure } from "@/app/actions/error-response";

export async function addAppointmentAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const context = await requireCapability(CAPABILITIES.MANAGE_MEMBERS);
  const parsed = appointmentSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return validationFailure(firstValidationFailure(parsed.error));

  try {
    await addAppointment(context, parsed.data);
    revalidatePath("/", "layout");
    return confirmationState("appointmentSaved");
  } catch (error) {
    return failureState(error, "saveAppointment");
  }
}

export async function removeAppointmentAction(input: { id: string }): Promise<ActionState> {
  const context = await requireCapability(CAPABILITIES.MANAGE_MEMBERS);
  const parsed = removeAppointmentSchema.safeParse(input);
  if (!parsed.success) return validationFailure(firstValidationFailure(parsed.error));

  try {
    await removeAppointment(context, parsed.data.id);
    revalidatePath("/", "layout");
    return confirmationState("appointmentRemoved");
  } catch (error) {
    return failureState(error, "saveAppointment");
  }
}
