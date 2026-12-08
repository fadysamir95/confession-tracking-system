"use client";

import { useState } from "react";
import type { MonthlyCount } from "@/lib/attendance-stats";
import type { Dictionary } from "@/lib/dictionaries/en";
import { formatNumber, type Locale } from "@/lib/i18n";
import { useMemberFilter } from "@/components/dashboard/member-filter-context";

const intlLocale = (locale: Locale) => (locale === "ar" ? "ar-EG" : "en-GB");

function monthLabel(month: string, locale: Locale, style: "short" | "long"): string {
  const [year, m] = month.split("-").map(Number);
  return new Intl.DateTimeFormat(intlLocale(locale), {
    month: style,
    year: style === "long" ? "numeric" : undefined,
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, m - 1, 1)));
}

/** A round number at or above the data's peak, so the gridlines land on whole counts. */
function niceMax(peak: number): number {
  if (peak <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(peak));
  return Math.ceil(peak / step) * step;
}

/**
 * Confessions recorded per month, as plain HTML bars.
 *
 * HTML rather than SVG so the time axis follows the page direction on its own:
 * in Arabic the oldest month sits at the right and the newest at the left,
 * which is how an Arabic reader expects time to run, with no mirroring code.
 *
 * One series, so one colour and no legend; the heading names it. Every bar
 * carries its value on hover and focus, and the same numbers are available as a
 * table, so nothing depends on seeing the colour or aiming at a thin mark.
 */
export function AttendanceTrends({
  trends,
  locale,
  dict,
}: {
  trends: { months: MonthlyCount[]; recent: number; lapsed: number };
  locale: Locale;
  dict: Dictionary;
}) {
  const t = dict.dashboard.trends;
  const { goToFilter } = useMemberFilter();
  const [active, setActive] = useState<number | null>(null);

  const { months } = trends;
  const total = months.reduce((n, m) => n + m.count, 0);
  const average = Math.round((total / months.length) * 10) / 10;
  const max = niceMax(Math.max(...months.map((m) => m.count)));
  const ticks = [max, max / 2, 0];

  return (
    <section className="trends-card" aria-labelledby="trends-heading">
      <div className="section-heading">
        <div>
          <h2 id="trends-heading">{t.title}</h2>
          <p>{t.body}</p>
        </div>
      </div>

      <div className="trends-card__summary">
        <div>
          <span>{t.total}</span>
          <strong>{formatNumber(total, locale)}</strong>
        </div>
        <div>
          <span>{t.average}</span>
          <strong>{formatNumber(average, locale)}</strong>
        </div>
        <div>
          <span>{t.recent}</span>
          <strong>{formatNumber(trends.recent, locale)}</strong>
        </div>
        <button
          type="button"
          className="trends-card__lapsed"
          onClick={() => goToFilter("OVERDUE")}
          title={t.lapsedBody}
        >
          <span>{t.lapsed}</span>
          <strong>{formatNumber(trends.lapsed, locale)}</strong>
        </button>
      </div>

      {total === 0 ? (
        <p className="trends-card__empty">{t.empty}</p>
      ) : (
        <div className="trends-chart" role="group" aria-label={t.chartLabel}>
          <div className="trends-chart__axis" aria-hidden="true">
            {ticks.map((tick) => (
              <span key={tick}>{formatNumber(tick, locale)}</span>
            ))}
          </div>
          <div className="trends-chart__plot">
            <div className="trends-chart__grid" aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
            <ol className="trends-chart__bars">
              {months.map((m, i) => (
                <li
                  key={m.month}
                  className={active === i ? "is-active" : undefined}
                  onMouseEnter={() => setActive(i)}
                  onMouseLeave={() => setActive(null)}
                >
                  <button
                    type="button"
                    className="trends-chart__hit"
                    onFocus={() => setActive(i)}
                    onBlur={() => setActive(null)}
                    aria-label={`${monthLabel(m.month, locale, "long")}: ${formatNumber(m.count, locale)}`}
                  >
                    <span
                      className="trends-chart__bar"
                      style={{ height: `${(m.count / max) * 100}%` }}
                    />
                  </button>
                  {active === i ? (
                    <span className="trends-chart__tip" role="presentation">
                      <strong>{formatNumber(m.count, locale)}</strong>
                      {monthLabel(m.month, locale, "long")}
                    </span>
                  ) : null}
                  <span className="trends-chart__label" aria-hidden="true">
                    {monthLabel(m.month, locale, "short")}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      <details className="trends-card__table">
        <summary>{t.tableToggle}</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">{t.month}</th>
              <th scope="col">{t.count}</th>
            </tr>
          </thead>
          <tbody>
            {months.map((m) => (
              <tr key={m.month}>
                <th scope="row">{monthLabel(m.month, locale, "long")}</th>
                <td>{formatNumber(m.count, locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
