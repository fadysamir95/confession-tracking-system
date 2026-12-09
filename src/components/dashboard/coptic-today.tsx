import { formatWeekday } from "@/lib/dates";
import { copticOccasions, isWeeklyFast, toCopticDate } from "@/lib/coptic";
import { fill, formatNumber } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n";
import type { Dictionary } from "@/lib/dictionaries/en";
import { appointmentKindLabel } from "@/lib/appointment-labels";
import { listAppointmentsBetween } from "@/server/appointments";
import { listBlockedDaysBetween } from "@/server/blocked-days";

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
  const appointments = await listAppointmentsBetween(tenantId, today, today);
  const blocked = (await listBlockedDaysBetween(tenantId, today, today))[0];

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
            {t.legendBlocked}: {blocked.reason}
          </li>
        ) : null}
        {appointments.map((item) => (
          <li key={item.id} className="coptic-tag coptic-tag--appointment">
            {appointmentKindLabel(item.kind, dict)}: {item.name}
            {item.time ? ` · ${item.time}` : ""}
          </li>
        ))}
        {!occasions.length && !weeklyFast && !blocked && !appointments.length ? (
          <li className="coptic-today__none">{t.nothingToday}</li>
        ) : null}
      </ul>
    </section>
  );
}
