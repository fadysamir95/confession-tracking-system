import Link from "next/link";
import { AppointmentsPanel } from "@/components/coptic/appointments-panel";
import { CopticToday } from "@/components/dashboard/coptic-today";
import { ChevronDownIcon } from "@/components/ui/icons";
import { PageHeader } from "@/components/ui/page-header";
import { addDays, formatDate, type SupportedDateFormat, formatWeekday, getTodayInTimeZone } from "@/lib/dates";
import {
  copticOccasions,
  isWeeklyFast,
  toCopticDate,
  type CopticOccasion,
} from "@/lib/coptic";
import { fill, formatNumber, intlLocale } from "@/lib/i18n";
import { getRequestDictionary, getRequestLocale } from "@/lib/i18n-server";
import { requireTenantContext } from "@/server/auth";
import { appointmentKindLabel } from "@/lib/appointment-labels";
import { listAppointmentsBetween } from "@/server/appointments";
import { listBlockedDaysBetween } from "@/server/blocked-days";
import { getSettings } from "@/server/settings";

export async function generateMetadata() {
  const dict = await getRequestDictionary();
  return { title: dict.copticCalendar.title };
}

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function monthHref(year: number, month: number): string {
  return `/coptic?y=${year}&m=${month}`;
}

/** A month of the Gregorian calendar, each day with its Coptic date and occasions. */
export default async function CopticCalendarPage({ searchParams }: PageProps) {
  const [context, params, locale, dict] = await Promise.all([
    requireTenantContext(),
    searchParams,
    getRequestLocale(),
    getRequestDictionary(),
  ]);
  const settings = await getSettings(context.tenant.id, locale);
  const today = getTodayInTimeZone(settings.timezone);
  const t = dict.copticCalendar;

  const [todayYear, todayMonth] = today.split("-").map(Number);
  const requestedYear = Number(first(params.y));
  const requestedMonth = Number(first(params.m));
  const validYear = Number.isInteger(requestedYear) && requestedYear >= 1900 && requestedYear <= 2099;
  const validMonth = Number.isInteger(requestedMonth) && requestedMonth >= 1 && requestedMonth <= 12;
  const year = validYear ? requestedYear : todayYear;
  const month = validYear && validMonth ? requestedMonth : validYear ? 1 : todayMonth;

  const total = daysInMonth(year, month);
  const firstIso = `${year}-${pad(month)}-01`;
  const lastIso = `${year}-${pad(month)}-${pad(total)}`;
  const leading = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();

  const blocked = await listBlockedDaysBetween(context.tenant.id, firstIso, lastIso);
  const appointments = await listAppointmentsBetween(context.tenant.id, firstIso, lastIso);
  const appointmentsByDate = new Map<string, typeof appointments>();
  for (const item of appointments) {
    appointmentsByDate.set(item.date, [...(appointmentsByDate.get(item.date) ?? []), item]);
  }
  const blockedByDate = new Map(blocked.map((day) => [day.date, day.reason]));

  const copticMonth = (value: number) => dict.coptic.months[value - 1];
  const intl = intlLocale(locale);
  const monthName = (m: number) =>
    new Intl.DateTimeFormat(intl, { month: "long", timeZone: "UTC" }).format(
      new Date(Date.UTC(2000, m - 1, 1)),
    );
  const occasionName = (occasion: CopticOccasion) => dict.coptic.occasions[occasion.id];

  const days = Array.from({ length: total }, (_, index) => {
    const iso = `${year}-${pad(month)}-${pad(index + 1)}`;
    return {
      iso,
      day: index + 1,
      coptic: toCopticDate(iso),
      occasions: copticOccasions(iso),
      weeklyFast: isWeeklyFast(iso),
      blockedReason: blockedByDate.get(iso),
      appointments: appointmentsByDate.get(iso) ?? [],
    };
  });
  // Fasts are not listed here: only the feasts are occasions.
  const withOccasions = days.filter((day) => day.occasions.some((occasion) => occasion.kind === "feast"));

  const firstCoptic = days[0].coptic;
  const lastCoptic = days[days.length - 1].coptic;
  const copticSpan =
    firstCoptic.month === lastCoptic.month
      ? copticMonth(firstCoptic.month)
      : `${copticMonth(firstCoptic.month)} – ${copticMonth(lastCoptic.month)}`;

  const previous = addDays(firstIso, -1).split("-").map(Number);
  const next = addDays(lastIso, 1).split("-").map(Number);

  const years = Array.from({ length: 21 }, (_, index) => todayYear - 10 + index);

  return (
    <div className="content-container coptic-page">
      <PageHeader eyebrow={t.eyebrow} title={t.title} description={t.body} />

      <CopticToday tenantId={context.tenant.id} today={today} locale={locale} dict={dict} />

      <section className="coptic-calendar" aria-label={`${monthName(month)} ${year}`}>
        <div className="coptic-calendar__bar">
          <div className="coptic-calendar__nav">
            <Link href={monthHref(previous[0], previous[1])} className="button button--secondary" aria-label={t.previousMonth}>
              <ChevronDownIcon className="coptic-calendar__prev" />
            </Link>
            <Link href={monthHref(next[0], next[1])} className="button button--secondary" aria-label={t.nextMonth}>
              <ChevronDownIcon className="coptic-calendar__next" />
            </Link>
            <Link href="/coptic" className="button button--secondary">
              {t.today}
            </Link>
          </div>
          <div className="coptic-calendar__title">
            <h2>
              {monthName(month)} {year}
            </h2>
            <p>
              {copticSpan} · {fill(t.copticYear, { year: formatNumber(firstCoptic.year, locale) })}
            </p>
          </div>
          <form method="get" action="/coptic" className="coptic-calendar__jump">
            <select name="m" defaultValue={month} aria-label={t.monthLabel}>
              {Array.from({ length: 12 }, (_, index) => (
                <option key={index + 1} value={index + 1}>
                  {monthName(index + 1)}
                </option>
              ))}
            </select>
            <select name="y" defaultValue={year} aria-label={t.yearLabel}>
              {years.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
            <button type="submit" className="button button--secondary">
              {t.go}
            </button>
          </form>
        </div>

        <ul className="coptic-legend">
          <li><i className="coptic-dot coptic-dot--feast" />{t.legendFeast}</li>
          <li><i className="coptic-dot coptic-dot--fast" />{t.legendFast}</li>
          <li><i className="coptic-dot coptic-dot--weekly" />{t.legendWeeklyFast}</li>
          <li><i className="coptic-dot coptic-dot--blocked" />{t.legendBlocked}</li>
          <li><i className="coptic-dot coptic-dot--appointment" />{dict.appointments.title}</li>
        </ul>

        <div className="coptic-grid" role="grid">
          {t.weekdays.map((name) => (
            <div key={name} className="coptic-grid__head" role="columnheader">
              {name}
            </div>
          ))}
          {Array.from({ length: leading }, (_, index) => (
            <div key={`gap-${index}`} className="coptic-cell coptic-cell--empty" aria-hidden="true" />
          ))}
          {days.map((day) => {
            const feast = day.occasions.find((occasion) => occasion.kind === "feast");
            const fast = day.occasions.find((occasion) => occasion.kind === "fast");
            const names = [
              ...day.occasions.map(occasionName),
              ...(day.weeklyFast ? [t.weeklyFast] : []),
              ...(day.blockedReason ? [`${t.legendBlocked}: ${day.blockedReason}`] : []),
              ...day.appointments.map((item) => `${appointmentKindLabel(item.kind, dict)}: ${item.name}`),
            ];
            const classes = [
              "coptic-cell",
              day.iso === today ? "is-today" : "",
              feast ? "has-feast" : "",
              day.blockedReason ? "is-blocked" : "",
            ]
              .filter(Boolean)
              .join(" ");
            return (
              <div key={day.iso} className={classes} role="gridcell" title={names.join(" · ") || undefined}>
                <div className="coptic-cell__top">
                  <strong>{formatNumber(day.day, locale)}</strong>
                  <span>
                    {day.coptic.day === 1
                      ? fill(t.copticDay, {
                          day: formatNumber(day.coptic.day, locale),
                          month: copticMonth(day.coptic.month),
                        })
                      : formatNumber(day.coptic.day, locale)}
                  </span>
                </div>
                <div className="coptic-cell__marks">
                  {feast ? <i className="coptic-dot coptic-dot--feast" /> : null}
                  {fast ? <i className="coptic-dot coptic-dot--fast" /> : null}
                  {day.weeklyFast ? <i className="coptic-dot coptic-dot--weekly" /> : null}
                  {day.blockedReason ? <i className="coptic-dot coptic-dot--blocked" /> : null}
                  {day.appointments.length ? <i className="coptic-dot coptic-dot--appointment" /> : null}
                </div>
                {feast ? <p className="coptic-cell__name">{occasionName(feast)}</p> : null}
                {day.blockedReason ? <p className="coptic-cell__blocked">{day.blockedReason}</p> : null}
                {day.appointments.map((item) => (
                  <p key={item.id} className="coptic-cell__appointment">
                    {item.time ? `${item.time} ` : ""}
                    {item.name}
                  </p>
                ))}
              </div>
            );
          })}
        </div>
      </section>

      <AppointmentsPanel
        appointments={appointments}
        defaultDate={today >= firstIso && today <= lastIso ? today : firstIso}
        dateFormat={settings.dateFormat as SupportedDateFormat}
        locale={locale}
        dict={dict}
      />

      <section className="coptic-list">
        <h2>{t.occasionsTitle}</h2>
        {withOccasions.length ? (
          <ul>
            {withOccasions.map((day) => (
              <li key={day.iso}>
                <span className="coptic-list__date">
                  {formatWeekday(day.iso, locale)} · {formatDate(day.iso, "DD/MM/YYYY", locale)}
                </span>
                <span className="coptic-list__coptic">
                  {fill(t.copticDay, {
                    day: formatNumber(day.coptic.day, locale),
                    month: copticMonth(day.coptic.month),
                  })}
                </span>
                <span className="coptic-list__tags">
                  {day.occasions.filter((occasion) => occasion.kind === "feast").map((occasion) => (
                    <span key={occasion.id} className={`coptic-tag coptic-tag--${occasion.kind}`}>
                      {occasionName(occasion)}
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="coptic-list__empty">{t.noOccasions}</p>
        )}
      </section>

      {blocked.length ? (
        <section className="coptic-list">
          <h2>{t.blockedTitle}</h2>
          <ul>
            {blocked.map((day) => (
              <li key={day.id}>
                <span className="coptic-list__date">
                  {formatNumber(Number(day.date.slice(8)), locale)} · {formatWeekday(day.date, locale)}
                </span>
                <span className="coptic-list__tags">
                  <span className="coptic-tag coptic-tag--blocked">{day.reason}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
