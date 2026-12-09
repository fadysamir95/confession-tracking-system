import { AppShell } from "@/components/layout/app-shell";
import { blocksDay, daysWithin } from "@/lib/appointments";
import { AppointmentsProvider, type DayAppointment } from "@/components/members/appointments-context";
import { addDays, getTodayInTimeZone } from "@/lib/dates";
import { requireTenantContext } from "@/server/auth";
import { listAppointmentsBetween } from "@/server/appointments";
import { getSettings } from "@/server/settings";
import { getRequestDictionary, getRequestLocale } from "@/lib/i18n-server";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // The whole dashboard is gated on a resolved tenant, not merely on being
  // signed in. A valid session belonging to somebody with no membership is
  // treated as no session at all.
  const context = await requireTenantContext();
  const [locale, dict] = await Promise.all([getRequestLocale(), getRequestDictionary()]);

  // The diary from today on, for the warning beside any appointment field.
  const settings = await getSettings(context.tenant.id, locale);
  const today = getTodayInTimeZone(settings.timezone);
  const appointments = await listAppointmentsBetween(context.tenant.id, today, addDays(today, 400));
  const windowEnd = addDays(today, 400);
  const byDay: Record<string, DayAppointment[]> = {};
  for (const item of appointments) {
    for (const day of daysWithin(item, today, windowEnd)) {
      (byDay[day] ??= []).push({
        kind: item.kind,
        name: item.name,
        memberName: item.memberName,
        notes: item.notes,
        blocksConfessions: blocksDay(item, day),
      });
    }
  }

  return (
    <AppShell context={context} locale={locale} dict={dict}>
      <AppointmentsProvider days={byDay} closedWeekdays={settings.noConfessionWeekdays}>
        {children}
      </AppointmentsProvider>
    </AppShell>
  );
}
