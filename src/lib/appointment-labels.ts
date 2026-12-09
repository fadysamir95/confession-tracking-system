import type { AppointmentKind } from "@/lib/appointments";
import type { Dictionary } from "@/lib/dictionaries/en";

export function appointmentKindLabel(kind: AppointmentKind, dict: Dictionary): string {
  const t = dict.appointments;
  return kind === "BAPTISM" ? t.baptism : kind === "HOME_VISIT" ? t.homeVisit : t.other;
}
