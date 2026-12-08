"use client";

import { useState } from "react";
import {
  differenceInCalendarDays,
  formatDate,
  type SupportedDateFormat,
} from "@/lib/dates";
import type { Dictionary } from "@/lib/dictionaries/en";
import {
  fill,
  formatNumber,
  formatPlural,
  intlLocale,
  type Locale,
} from "@/lib/i18n";
import { TrashIcon } from "@/components/ui/icons";

/** How many visits show before the rest fold away. */
const COLLAPSED_COUNT = 5;

function weekday(isoDate: string, locale: Locale): string {
  return new Intl.DateTimeFormat(intlLocale(locale), {
    weekday: "long",
    timeZone: "UTC",
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

/**
 * A member's confession history, newest first.
 *
 * Everything shown is arithmetic on the dates already stored: how many visits,
 * the average time between them, and the days between each visit and the one
 * before. Nothing is added to what the system knows, and nothing here says
 * anything about what was confessed.
 *
 * The gap sits on its own pill under the visit it follows, rather than in a
 * sentence, so a column of them reads as a column of numbers. A gap longer than
 * the member's own interval is tinted, using the interval they already have and
 * no threshold of its own.
 */
export function ConfessionTimeline({
  history,
  intervalDays,
  dateFormat,
  locale,
  dict,
  onDelete,
}: {
  history: Array<{ id: string; confessionDate: string }>;
  intervalDays: number;
  dateFormat: SupportedDateFormat;
  locale: Locale;
  dict: Dictionary;
  /** When given, each entry gets a delete button that calls it. */
  onDelete?: (record: { id: string; confessionDate: string }) => void;
}) {
  const d = dict.members.drawer;
  const [expanded, setExpanded] = useState(false);

  const gaps = history
    .slice(0, -1)
    .map((record, index) =>
      differenceInCalendarDays(
        record.confessionDate,
        history[index + 1].confessionDate,
      ),
    );
  const average = gaps.length
    ? Math.round(gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length)
    : null;

  // Folding away a single entry would save nothing and cost a click.
  const foldable = history.length > COLLAPSED_COUNT + 1;
  const shown =
    foldable && !expanded ? history.slice(0, COLLAPSED_COUNT) : history;

  return (
    <div className="timeline-block">
      <div className="timeline-summary">
        <div>
          <span>{d.historyTotal}</span>
          <strong>
            {formatPlural(history.length, locale, dict.nouns.confession)}
          </strong>
        </div>
        {average !== null ? (
          <div>
            <span>{d.historyAverage}</span>
            <strong>{formatPlural(average, locale, dict.days)}</strong>
          </div>
        ) : null}
      </div>

      <ol className="timeline">
        {shown.map((record, index) => {
          const gap = index < gaps.length ? gaps[index] : null;
          const long = gap !== null && gap > intervalDays;
          return (
            <li
              key={record.id}
              className={index === 0 ? "is-latest" : undefined}
            >
              <div className="timeline__date">
                <strong>
                  {formatDate(
                    record.confessionDate,
                    dateFormat,
                    locale,
                    dict.dates.noRecord,
                  )}
                </strong>
                <span>{weekday(record.confessionDate, locale)}</span>
                {index === 0 ? <em>{d.timelineLatest}</em> : null}
                {onDelete ? (
                  <button
                    type="button"
                    className="timeline__delete"
                    onClick={() => onDelete(record)}
                    title={d.deleteRecord}
                    aria-label={d.deleteRecord}
                  >
                    <TrashIcon />
                  </button>
                ) : null}
              </div>
              {gap !== null ? (
                <span
                  className={`timeline__gap${long ? " is-long" : ""}`}
                  title={
                    long
                      ? fill(d.gapLong, {
                          days: formatPlural(intervalDays, locale, dict.days),
                        })
                      : undefined
                  }
                >
                  <span className="visually-hidden">
                    {fill(d.gapBetween, {
                      days: formatPlural(gap, locale, dict.days),
                    })}
                  </span>
                  <span aria-hidden="true">
                    {formatPlural(gap, locale, dict.days)}
                  </span>
                </span>
              ) : (
                <span className="timeline__first">{d.timelineFirst}</span>
              )}
            </li>
          );
        })}
      </ol>

      {foldable ? (
        <button
          type="button"
          className="text-link text-link--button timeline__toggle"
          aria-expanded={expanded}
          onClick={() => setExpanded((was) => !was)}
        >
          {expanded
            ? d.showFewer
            : fill(d.showAll, { count: formatNumber(history.length, locale) })}
        </button>
      ) : null}
    </div>
  );
}
