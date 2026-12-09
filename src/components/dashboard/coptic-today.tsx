import { formatWeekday, weekdayIndex } from "@/lib/dates";
import { copticOccasions, isWeeklyFast, toCopticDate } from "@/lib/coptic";
import { fill, formatNumber } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n";
import type { Dictionary } from "@/lib/dictionaries/en";
import { blocksDay } from "@/lib/appointments";
import { appointmentSummary, appointmentTime, appointmentWho } from "@/lib/appointment-labels";
import { getSettings } from "@/server/settings";
import { listAppointmentsBetween } from "@/server/appointments";

/** Today's Coptic date, with its feast or fast and any day marked as free of confessions. */
export async function CopticToday({
  tenantId,
  today,
  locale,
  dict,
}: {
  tenantId: string;
  today: string;
  locale: Locale;
  dict: Dictionary;
}) {
  const t = dict.copticCalendar;
  const coptic = toCopticDate(today);
  const occasions = copticOccasions(today);
  const weeklyFast = isWeeklyFast(today);
  const settings = await getSettings(tenantId, locale);
  const appointments = await listAppointmentsBetween(tenantId, today, today);
  const blocked = Boolean(settings.noConfessionWeekdays.includes(weekdayIndex(today))) || appointments.some((item) => blocksDay(item, today));

  return (
    <section className="coptic-today" aria-label={t.todayTitle}>
      <div className="coptic-today__date">
        <span>{t.todayTitle}</span>
        <strong>
          {fill(t.copticDay, {
            day: formatNumber(coptic.day, locale),
            month: dict.coptic.months[coptic.month - 1],
          })}
        </strong>
        <small>{fill(t.copticYear, { year: coptic.year })}</small>
      </div>
      <div className="coptic-today__gregorian">
        <strong>{formatWeekday(today, locale)}</strong>
        <small>{today}</small>
      </div>
      <ul className="coptic-today__tags">
        {occasions.map((occasion) => (
          <li key={occasion.id} className={`coptic-tag coptic-tag--${occasion.kind}`}>
            {dict.coptic.occasions[occasion.id]}
          </li>
        ))}
        {weeklyFast ? <li className="coptic-tag coptic-tag--fast">{t.weeklyFast}</li> : null}
        {blocked ? (
          <li className="coptic-tag coptic-tag--blocked">
            {t.legendBlocked}
          </li>
        ) : null}
        {!occasions.length && !weeklyFast && !blocked ? (
          <li className="coptic-today__none">{t.nothingToday}</li>
        ) : null}
      </ul>

      {appointments.length ? (
        <div className="coptic-today__appointments">
          <h2>
            {dict.appointments.today}
            <span className="coptic-today__count">{formatNumber(appointments.length, locale)}</span>
          </h2>
          <ul>
            {appointments.map((item) => {
              const stops = blocksDay(item, today);
              return (
                <li key={item.id} className={stops ? "is-blocked" : undefined}>
                  <strong>{appointmentSummary(item, dict)}</strong>
                  {appointmentWho(item) ? <span className="coptic-today__who">{appointmentWho(item)}</span> : null}
                  {item.time ? <small>{appointmentTime(item.time, dict)}</small> : null}
                  {stops ? <span className="coptic-today__stop">{dict.appointments.blocks}</span> : null}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
