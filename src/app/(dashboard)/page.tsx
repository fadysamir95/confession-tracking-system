import { CheckIcon } from "@/components/ui/icons";
import { PageHeader } from "@/components/ui/page-header";
import { CopticToday } from "@/components/dashboard/coptic-today";
import { DashboardFeedback } from "@/components/dashboard/dashboard-feedback";
import { DashboardShortcuts } from "@/components/dashboard/dashboard-shortcuts";
import { FollowUpSection } from "@/components/dashboard/follow-up-section";
import { UpcomingConfessions } from "@/components/dashboard/upcoming-confessions";
import { MemberFilterProvider } from "@/components/dashboard/member-filter-context";
import { RegisterConfession } from "@/components/dashboard/register-confession";
import { MemberExplorer } from "@/components/members/member-explorer";
import { formatDate } from "@/lib/dates";
import { parseMemberFilter } from "@/lib/member-filters";
import { fill } from "@/lib/i18n";
import { getRequestDictionary, getRequestLocale } from "@/lib/i18n-server";
import { requireTenantContext } from "@/server/auth";
import { getDashboardData } from "@/server/queries";

interface DashboardPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata() {
  const dict = await getRequestDictionary();
  return { title: dict.dashboard.title };
}

/**
 * The priest's two daily jobs, in order: record a confession, and ask after the
 * people who have stopped coming. Everything else — the counts, the chart, the
 * recent activity — lives on the Reports page, so none of it pushes these two
 * down the screen.
 */
export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const [context, data, params, locale, dict] = await Promise.all([
    requireTenantContext(),
    getDashboardData(),
    searchParams,
    getRequestLocale(),
    getRequestDictionary(),
  ]);
  const initialFilter = parseMemberFilter(params.filter);
  const autoFocus = params.focus === "1";

  // The members the system already calls overdue, longest overdue first. Status
  // and days overdue come from the same calculation as the roster's.
  const overdue = data.members
    .filter((member) => member.status === "OVERDUE")
    .sort((a, b) => b.daysOverdue - a.daysOverdue || a.name.localeCompare(b.name, locale));

  return (
    <MemberFilterProvider initialFilter={initialFilter}>
      <DashboardFeedback>
        <div className="content-container dashboard-page">
          <DashboardShortcuts />

          <CopticToday tenantId={context.tenant.id} today={data.today} locale={locale} dict={dict} />

          <PageHeader
            eyebrow={dict.dashboard.eyebrow}
            title={dict.dashboard.title}
            description={fill(dict.dashboard.description, {
              date: formatDate(data.today, data.settings.dateFormat, locale, dict.dates.noRecord),
              timezone: data.settings.timezone,
            })}
            actions={
              <RegisterConfession
                members={data.members}
                today={data.today}
                dateFormat={data.settings.dateFormat}
                locale={locale}
                dict={dict}
              />
            }
          />

          {params.created === "1" || params.updated === "1" ? (
            <div className="form-alert form-alert--success dashboard-success" role="status">
              <CheckIcon />{" "}
              {params.created === "1" ? dict.dashboard.saved : dict.dashboard.updated}
            </div>
          ) : null}

          <UpcomingConfessions
            members={data.members}
            today={data.today}
            dateFormat={data.settings.dateFormat}
            canManageLifecycle={data.canManageLifecycle}
            locale={locale}
            dict={dict}
          />

          <FollowUpSection
            members={overdue}
            dueSoonCount={data.stats.dueSoon}
            neverRecordedCount={data.stats.neverRecorded}
            today={data.today}
            dateFormat={data.settings.dateFormat}
            canManageLifecycle={data.canManageLifecycle}
            locale={locale}
            dict={dict}
          />

          <MemberExplorer
            members={data.members}
            defaultIntervalDays={data.settings.defaultIntervalDays}
            today={data.today}
            canManageLifecycle={data.canManageLifecycle}
            dateFormat={data.settings.dateFormat}
            autoFocus={autoFocus}
            locale={locale}
            dict={dict}
          />
        </div>
      </DashboardFeedback>
    </MemberFilterProvider>
  );
}
