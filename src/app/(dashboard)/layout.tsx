import { AppShell } from "@/components/layout/app-shell";
import { BlockedDaysProvider } from "@/components/members/blocked-days-context";
import { getTodayInTimeZone } from "@/lib/dates";
import { requireTenantContext } from "@/server/auth";
import { listUpcomingBlockedDays } from "@/server/blocked-days";
import { getSettings } from "@/server/settings";
import { getRequestDictionary, getRequestLocale } from "@/lib/i18n-server";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // The whole dashboard is gated on a resolved tenant, not merely on being
  // signed in. A valid session belonging to somebody with no membership is
  // treated as no session at all.
  const context = await requireTenantContext();
  const [locale, dict] = await Promise.all([getRequestLocale(), getRequestDictionary()]);

  // The days with no confessions, for the warning beside any appointment field.
  const settings = await getSettings(context.tenant.id, locale);
  const blocked = await listUpcomingBlockedDays(
    context.tenant.id,
    getTodayInTimeZone(settings.timezone),
  );

  return (
    <AppShell context={context} locale={locale} dict={dict}>
      <BlockedDaysProvider days={Object.fromEntries(blocked.map((day) => [day.date, day.reason]))}>
        {children}
      </BlockedDaysProvider>
    </AppShell>
  );
}
