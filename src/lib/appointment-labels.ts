import type { AppointmentKind } from "@/lib/appointments";
import type { Dictionary } from "@/lib/dictionaries/en";

export function appointmentKindLabel(kind: AppointmentKind, dict: Dictionary): string {
  return dict.appointments.kinds[kind];
}

/** What to call an appointment: its kind, or what the priest wrote when the kind is "other". */
export function appointmentSummary(
  item: { kind: AppointmentKind; name: string },
  dict: Dictionary,
): string {
  return item.kind === "OTHER" && item.name ? item.name : appointmentKindLabel(item.kind, dict);
}

/** "14:30" as "2:30 م" ("2:30 PM"): the form picks the hour with ص/م, so it is shown that way. */
export function appointmentTime(time: string, dict: Dictionary): string {
  const [hours, minutes] = time.split(":").map(Number);
  const suffix = hours < 12 ? dict.appointments.am : dict.appointments.pm;
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${suffix}`;
}
