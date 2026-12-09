import Link from "next/link";
import {
  AppointmentsPanelHost,
  CalendarWorkspace,
  DayTrigger,
  type DayInfo,
} from "@/components/coptic/calendar-workspace";
import { CopticToday } from "@/components/dashboard/coptic-today";
import { ChevronDownIcon } from "@/components/ui/icons";
import { PageHeader } from "@/components/ui/page-header";
import { addDays, formatDate, weekdayIndex, type SupportedDateFormat, formatWeekday, getTodayInTimeZone } from "@/lib/dates";
import {
  copticOccasions,
  isWeeklyFast,
  toCopticDate,
  type CopticOccasion,
} from "@/lib/coptic";
import { fill, formatNumber, intlLocale } from "@/lib/i18n";
import { getRequestDictionary, getRequestLocale } from "@/lib/i18n-server";
import { requireTenantContext } from "@/server/auth";
import { blocksDay, daysWithin } from "@/lib/appointments";
import { appointmentLabel, appointmentSummary, appointmentTime } from "@/lib/appointment-labels";
import { listAppointmentsBetween, listMemberOptions } from "@/server/appointments";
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

  const appointments = await listAppointmentsBetween(context.tenant.id, firstIso, lastIso);
  // A multi-day appointment shows on each of its days, and says per day whether
  // confessions are stopped that day.
  const appointmentsByDate = new Map<string, Array<(typeof appointments)[number] & { stops: boolean }>>();
  for (const item of appointments) {
    for (const day of daysWithin(item, firstIso, lastIso)) {
      appointmentsByDate.set(day, [
        ...(appointmentsByDate.get(day) ?? []),
        { ...item, stops: blocksDay(item, day) },
      ]);
    }
  }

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
      blocked:
        settings.noConfessionWeekdays.includes(weekdayIndex(iso)) ||
        (appointmentsByDate.get(iso) ?? []).some((item) => item.stops),
      appointments: appointmentsByDate.get(iso) ?? [],
    };
  });
  // What the window of each day shows, in the reader's language.
  const dayInfos: Record<string, DayInfo> = {};
  for (const day of days) {
    const tags: DayInfo["tags"] = day.occasions.map((occasion) => ({
      label: occasionName(occasion),
      tone: occasion.kind,
    }));
    if (day.weeklyFast) tags.push({ label: t.weeklyFast, tone: "fast" });
    if (settings.noConfessionWeekdays.includes(weekdayIndex(day.iso))) {
      tags.push({
        label: fill(dict.appointments.closedWeekday, { weekday: formatWeekday(day.iso, locale) }),
        tone: "blocked",
      });
    }
    for (const item of day.appointments) {
      if (item.stops) tags.push({ label: `${t.legendBlocked}: ${appointmentSummary(item, dict)}`, tone: "blocked" });
    }
    dayInfos[day.iso] = {
      iso: day.iso,
      heading: `${formatWeekday(day.iso, locale)} · ${formatDate(day.iso, settings.dateFormat as SupportedDateFormat, locale)}`,
      coptic: fill(t.copticDay, { day: formatNumber(day.coptic.day, locale), month: copticMonth(day.coptic.month) }),
      tags,
      appointments: day.appointments,
    };
  }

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

      <CalendarWorkspace days={dayInfos} dict={dict}>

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

        <div className="coptic-grid">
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
              ...(day.blocked ? [t.legendBlocked] : []),
              ...day.appointments.map((item) => appointmentLabel(item, dict)),
            ];
            const classes = [
              "coptic-cell",
              day.iso === today ? "is-today" : "",
              feast ? "has-feast" : "",
              day.blocked ? "is-blocked" : "",
            ]
              .filter(Boolean)
              .join(" ");
            return (
              <DayTrigger key={day.iso} iso={day.iso} className={classes} title={names.join(" · ") || undefined}>
                <div className="coptic-cell__top">
                  <strong>{formatNumber(day.day, locale)}</strong>
                  <span>
                    {fill(t.copticDay, {
                      day: formatNumber(day.coptic.day, locale),
                      month: copticMonth(day.coptic.month),
                    })}
                  </span>
                </div>
                <div className="coptic-cell__marks">
                  {feast ? <i className="coptic-dot coptic-dot--feast" /> : null}
                  {fast ? <i className="coptic-dot coptic-dot--fast" /> : null}
                  {day.weeklyFast ? <i className="coptic-dot coptic-dot--weekly" /> : null}
                  {day.blocked ? <i className="coptic-dot coptic-dot--blocked" /> : null}
                  {day.appointments.length ? <i className="coptic-dot coptic-dot--appointment" /> : null}
                </div>
                {feast ? <p className="coptic-cell__name">{occasionName(feast)}</p> : null}
                {day.appointments.map((item) => (
                  <p key={item.id} className="coptic-cell__appointment">
                    {item.time ? `${appointmentTime(item.time, dict)} ` : ""}
                    {appointmentLabel(item, dict)}
                  </p>
                ))}
              </DayTrigger>
            );
          })}
        </div>
      </section>

      <AppointmentsPanelHost
        appointments={appointments}
        members={await listMemberOptions(context.tenant.id)}
        countryCode={settings.whatsappCountryCode}
        defaultDate={today >= firstIso && today <= lastIso ? today : firstIso}
        dateFormat={settings.dateFormat as SupportedDateFormat}
        locale={locale}
        dict={dict}
      />
      </CalendarWorkspace>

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

    </div>
  );
}
