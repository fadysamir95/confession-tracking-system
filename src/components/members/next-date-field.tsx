"use client";

import { useEffect, useRef, useState } from "react";
import {
  addDays,
  differenceInCalendarDays,
  formatDate,
  formatWeekday,
  weekdayIndex,
  type SupportedDateFormat,
} from "@/lib/dates";
import type { Dictionary } from "@/lib/dictionaries/en";
import { fill, intlLocale, type Locale } from "@/lib/i18n";
import { copticOccasions, toCopticDate } from "@/lib/coptic";
import { CalendarIcon } from "@/components/ui/icons";
import { useAppointments, useClosedWeekdays } from "@/components/members/appointments-context";
import { appointmentSummary } from "@/lib/appointment-labels";
import { nextOpenDay } from "@/lib/open-days";

/** The longest wait that can be given as a number of days. */
export const MAX_NEXT_DATE_DAYS = 730;

/**
 * The optional "next confession appointment".
 *
 * It is given as a number of days counted from `base` (the visit it follows),
 * and the result line underneath shows the date that works out to, with its
 * weekday. That line is also the way to choose a date directly: pressing it
 * opens a calendar, and the number of days follows the date picked. Either way
 * the value handed back is a calendar date, or an empty string for "work it out
 * from the allowed interval". With `name`, the value also travels in a hidden
 * input so a plain form submission carries it.
 */
export function NextDateField({
  id,
  base,
  value,
  onChange,
  name,
  dateFormat = "DD/MM/YYYY",
  locale,
  dict,
}: {
  id: string;
  base: string;
  value: string;
  onChange: (value: string) => void;
  name?: string;
  dateFormat?: SupportedDateFormat;
  locale: Locale;
  dict: Dictionary;
}) {
  const t = dict.members.nextDate;
  const pickerRef = useRef<HTMLInputElement>(null);
  const appointments = useAppointments();
  const closedWeekdays = useClosedWeekdays();
  const closedDay = value ? closedWeekdays.includes(weekdayIndex(value)) : false;
  const dayAppointments = value ? (appointments[value] ?? []) : [];
  const blocksDay = dayAppointments.some((item) => item.blocksConfessions);
  const dayWhat = dayAppointments
    .map((item) => appointmentSummary(item, dict))
    .join("، ");
  // When the day is closed, the nearest one that is open, offered as one press.
  const suggestion =
    value && (closedDay || blocksDay) ? nextOpenDay(value, closedWeekdays, appointments) : null;
  const coptic = value ? toCopticDate(value) : null;
  const occasions = value ? copticOccasions(value) : [];
  const plain = new Intl.NumberFormat(intlLocale(locale), { useGrouping: false });

  const gapOf = (date: string) => differenceInCalendarDays(date, base);
  const daysFor = (date: string) => {
    if (!date) return "";
    const gap = gapOf(date);
    return gap >= 1 && gap <= MAX_NEXT_DATE_DAYS ? String(gap) : "";
  };
  const [days, setDays] = useState(() => daysFor(value));

  const dayCount = Number(days);
  const daysValid =
    days !== "" && Number.isInteger(dayCount) && dayCount >= 1 && dayCount <= MAX_NEXT_DATE_DAYS;

  // The visit above can change under the number; the date follows it.
  useEffect(() => {
    if (!daysValid) return;
    const next = addDays(base, dayCount);
    if (next !== value) onChange(next);
  }, [base, daysValid, dayCount, value, onChange]);

  function handleDays(next: string) {
    setDays(next);
    const count = Number(next);
    onChange(
      next !== "" && Number.isInteger(count) && count >= 1 && count <= MAX_NEXT_DATE_DAYS
        ? addDays(base, count)
        : "",
    );
  }

  function handlePicked(picked: string) {
    onChange(picked);
    setDays(daysFor(picked));
  }

  function openCalendar() {
    const picker = pickerRef.current;
    if (!picker) return;
    if (typeof picker.showPicker === "function") picker.showPicker();
    else picker.click();
  }

  return (
    <div className="field-group next-date">
      <label htmlFor={id}>{t.label}</label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={1}
        max={MAX_NEXT_DATE_DAYS}
        value={days}
        placeholder={t.daysPlaceholder}
        onChange={(event) => handleDays(event.target.value)}
      />

      <button type="button" className="next-date__result" onClick={openCalendar}>
        <CalendarIcon />
        <span>
          {value
            ? fill(t.resultsOn, {
                date: formatDate(value, dateFormat, locale),
                weekday: formatWeekday(value, locale),
              })
            : t.pickDate}
        </span>
      </button>
      <input
        ref={pickerRef}
        className="next-date__picker"
        type="date"
        value={value}
        min={addDays(base, 1)}
        max={addDays(base, MAX_NEXT_DATE_DAYS)}
        onChange={(event) => handlePicked(event.target.value)}
        tabIndex={-1}
        aria-hidden="true"
      />

      {coptic ? (
        <div className="next-date__coptic">
          <span>
            {fill(dict.coptic.date, {
              day: plain.format(coptic.day),
              month: dict.coptic.months[coptic.month - 1],
              year: plain.format(coptic.year),
            })}
          </span>
          {occasions.length ? (
            <span className="next-date__occasions">
              {dict.coptic.coincides}
              {occasions.map((occasion) => (
                <b key={occasion.id} className={`coptic-tag coptic-tag--${occasion.kind}`}>
                  {dict.coptic.occasions[occasion.id]}
                </b>
              ))}
            </span>
          ) : null}
        </div>
      ) : null}

      {closedDay ? (
        <div className="form-alert form-alert--error next-date__warning" role="alert">
          {fill(t.conflictWeekday, { weekday: formatWeekday(value, locale) })}
        </div>
      ) : null}

      {dayAppointments.length ? (
        <div
          className={`form-alert ${blocksDay ? "form-alert--error" : "form-alert--warning"} next-date__warning`}
          role="alert"
        >
          {fill(blocksDay ? t.conflictBlocked : t.conflictNote, { what: dayWhat })}
        </div>
      ) : null}

      {suggestion ? (
        <button type="button" className="next-date__suggest" onClick={() => handlePicked(suggestion)}>
          {fill(t.suggest, {
            weekday: formatWeekday(suggestion, locale),
            date: formatDate(suggestion, dateFormat, locale),
          })}
        </button>
      ) : null}

      <p className="field-hint">{t.hint}</p>
      {name ? <input type="hidden" name={name} value={value} /> : null}
    </div>
  );
}
