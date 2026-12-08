import { ShieldIcon } from "@/components/ui/icons";
import { PageHeader } from "@/components/ui/page-header";
import { AttendanceTrends } from "@/components/dashboard/attendance-trends";
import { RecentActivity } from "@/components/dashboard/recent-activity";
import { formatNumber } from "@/lib/i18n";
import { getRequestDictionary, getRequestLocale } from "@/lib/i18n-server";
import { getDashboardData } from "@/server/queries";

export async function generateMetadata() {
  const dict = await getRequestDictionary();
  return { title: dict.reports.title };
}

/**
 * The numbers, kept off the dashboard so they do not push the day's work down
 * the page. Same data and the same queries as before; only the place changed.
 */
export default async function ReportsPage() {
  const [data, locale, dict] = await Promise.all([
    getDashboardData(),
    getRequestLocale(),
    getRequestDictionary(),
  ]);

  return (
    <div className="content-container dashboard-page">
      <PageHeader
        eyebrow={dict.reports.eyebrow}
        title={dict.reports.title}
        description={dict.reports.body}
      />

      <section className="activity-summary" aria-label={dict.dashboard.activityLabel}>
        <div>
          <span>{dict.dashboard.thisWeek}</span>
          <strong>{formatNumber(data.stats.confessionsThisWeek, locale)}</strong>
          <small>{dict.dashboard.confessionsRecorded}</small>
        </div>
        <div>
          <span>{dict.dashboard.thisMonth}</span>
          <strong>{formatNumber(data.stats.confessionsThisMonth, locale)}</strong>
          <small>{dict.dashboard.confessionsRecorded}</small>
        </div>
        <p>
          <ShieldIcon />
          {dict.dashboard.activityNote}
        </p>
      </section>

      <AttendanceTrends trends={data.trends} locale={locale} dict={dict} />

      <div className="dashboard-lower-grid">
        <RecentActivity
          records={data.recent}
          dateFormat={data.settings.dateFormat}
          locale={locale}
          dict={dict}
        />
      </div>
    </div>
  );
}
