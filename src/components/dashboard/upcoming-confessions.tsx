"use client";

import { useMemo, useRef, useState } from "react";
import { differenceInCalendarDays, formatDate, formatWeekday, weekdayIndex, type SupportedDateFormat } from "@/lib/dates";
import type { Dictionary } from "@/lib/dictionaries/en";
import { fill, formatNumber, type Locale } from "@/lib/i18n";
import { getInitials } from "@/lib/utils";
import { foldDigits } from "@/lib/text-fold";
import type { DashboardMember } from "@/lib/member-view-types";
import { useDashboardFeedback } from "@/components/dashboard/dashboard-feedback";
import { MemberDrawer } from "@/components/members/member-drawer";
import { RecordConfessionDialog, type RecordTarget } from "@/components/members/record-confession-dialog";
import { appointmentSummary } from "@/lib/appointment-labels";
import { useAppointments, useClosedWeekdays } from "@/components/members/appointments-context";
import { useScrollToTopOnPage } from "@/components/ui/use-scroll-to-top-on-page";
import { DEFAULT_PAGE_SIZE, PAGE_SIZES, PageSizeSelect } from "@/components/ui/page-size-select";
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, PhoneIcon, WhatsAppIcon } from "@/components/ui/icons";

type Range = "today" | "tomorrow" | "week";

/** Days from today, inclusive, that each tab covers. */
const RANGES: Record<Range, [number, number]> = {
  today: [0, 0],
  tomorrow: [1, 1],
  week: [0, 7],
};

/**
 * Who is expected to come: today, tomorrow, or within the next seven days.
 *
 * The date is each person's next confession date, whether the priest chose it or
 * it follows from their allowed interval. People already past it are not here;
 * they are in the follow-up table. Each row can send the appointment on WhatsApp
 * as a reminder, with the message already written.
 */
export function UpcomingConfessions({
  members,
  today,
  dateFormat,
  canManageLifecycle,
  locale,
  dict,
}: {
  members: DashboardMember[];
  today: string;
  dateFormat: SupportedDateFormat;
  canManageLifecycle: boolean;
  locale: Locale;
  dict: Dictionary;
}) {
  const t = dict.dashboard.upcoming;
  const showMessage = useDashboardFeedback();
  const appointments = useAppointments();
  const closedWeekdays = useClosedWeekdays();
  // Closed to begin with: it is a glance at what is near, opened when wanted.
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState<Range>("today");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);
  const [target, setTarget] = useState<RecordTarget | null>(null);
  const [drawerId, setDrawerId] = useState<string | null>(null);
  const sectionRef = useRef<HTMLElement>(null);

  const upcoming = useMemo(() => {
    return members
      .filter((member) => member.nextDueDate && member.daysRemaining !== null && member.daysRemaining >= 0)
      .map((member) => ({ member, days: differenceInCalendarDays(member.nextDueDate!, today) }))
      .sort(
        (a, b) =>
          a.days - b.days || a.member.name.localeCompare(b.member.name, locale),
      );
  }, [members, today, locale]);

  const inRange = (key: Range) => {
    const [from, to] = RANGES[key];
    return upcoming.filter((entry) => entry.days >= from && entry.days <= to);
  };
  const counts = {
    today: inRange("today").length,
    tomorrow: inRange("tomorrow").length,
    week: inRange("week").length,
  };

  const shown = inRange(range);
  const pageCount = Math.max(1, Math.ceil(shown.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageRows = shown.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  useScrollToTopOnPage(currentPage, sectionRef);

  function recordTargetFor(member: DashboardMember): RecordTarget {
    return {
      id: member.id,
      name: member.name,
      lastConfessionDate: member.lastConfessionDate,
      nextDueDate: member.nextDueDate,
      today,
      dateFormat,
      intervalDays: member.effectiveIntervalDays,
    };
  }

  const tabs: Array<{ key: Range; label: string }> = [
    { key: "today", label: t.today },
    { key: "tomorrow", label: t.tomorrow },
    { key: "week", label: t.week },
  ];

  return (
    <section ref={sectionRef} className="followup upcoming" aria-labelledby="upcoming-heading">
      <div className="followup__header">
        <button
          type="button"
          className="upcoming__toggle"
          aria-expanded={open}
          aria-controls="upcoming-body"
          onClick={() => setOpen((value) => !value)}
        >
          <h2 id="upcoming-heading">{t.title}</h2>
          <ChevronDownIcon className={open ? "is-open" : undefined} />
          <span className="visually-hidden">{open ? t.hide : t.show}</span>
        </button>
        {open ? (
        <div className="upcoming__tabs" role="tablist" aria-label={t.title}>
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={range === tab.key}
              className={`upcoming__tab${range === tab.key ? " is-active" : ""}`}
              onClick={() => {
                setRange(tab.key);
                setPage(1);
              }}
            >
              {tab.label} <span>{formatNumber(counts[tab.key], locale)}</span>
            </button>
          ))}
        </div>
        ) : (
          <span className="upcoming__summary">
            {fill(t.summary, {
              today: formatNumber(counts.today, locale),
              tomorrow: formatNumber(counts.tomorrow, locale),
              week: formatNumber(counts.week, locale),
            })}
          </span>
        )}
      </div>

      <div id="upcoming-body" hidden={!open}>
      {shown.length ? (
        <div className="members-table-wrap">
          <table className="members-table">
            <thead>
              <tr>
                <th className="row-number">
                  <span aria-hidden="true">#</span>
                  <span className="visually-hidden">{dict.members.columns.number}</span>
                </th>
                <th>{dict.members.columns.name}</th>
                <th>{t.appointment}</th>
                <th>
                  <span className="visually-hidden">{dict.members.columns.actions}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map(({ member, days }, index) => {
                const dayItems = member.nextDueDate ? (appointments[member.nextDueDate] ?? []) : [];
                const closedDay = member.nextDueDate ? closedWeekdays.includes(weekdayIndex(member.nextDueDate)) : false;
                const blocksDay = closedDay || dayItems.some((item) => item.blocksConfessions);
                return (
                  // The whole row opens the details, as in the other tables; a click on
                  // a link or button is theirs, not the row's.
                  <tr
                    key={member.id}
                    className="is-clickable"
                    onClick={(event) => {
                      if ((event.target as HTMLElement).closest("a, button, input, label")) return;
                      setDrawerId(member.id);
                    }}
                  >
                    <td className="row-number">
                      {formatNumber((currentPage - 1) * pageSize + index + 1, locale)}
                    </td>
                    <td>
                      <div className="person-cell">
                        <span className="avatar avatar--small" aria-hidden="true">
                          {getInitials(member.name)}
                        </span>
                        <div>
                          <button
                            className="member-name-button"
                            type="button"
                            onClick={() => setDrawerId(member.id)}
                            title={dict.members.viewDetails}
                          >
                            {member.name}
                          </button>
                          {member.phone ? (
                            <a className="phone-link" href={`tel:${foldDigits(member.phone).replace(/[^\d+]/g, "")}`} dir="ltr">
                              {member.phone}
                            </a>
                          ) : null}
                        </div>
                      </div>
                    </td>
                    <td>
                      <strong>
                        {formatDate(member.nextDueDate, dateFormat, locale)} · {formatWeekday(member.nextDueDate!, locale)}
                      </strong>
                      <div className="upcoming__tags">
                        {range === "week" ? (
                          <span className="extension-tag">
                            {days === 0 ? t.today : days === 1 ? t.tomorrow : fill(t.inDays, { days: formatNumber(days, locale) })}
                          </span>
                        ) : null}
                        {member.nextConfessionDate ? <span className="extension-tag">{t.chosen}</span> : null}
                        {dayItems.length || closedDay ? (
                          <span
                            className={`upcoming__conflict ${blocksDay ? "" : "upcoming__conflict--note"}`}
                            title={dayItems.map((item) => appointmentSummary(item, dict)).join("، ")}
                          >
                            {t.conflict}
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td>
                      <div className="row-actions">
                        {member.appointmentUrl ? (
                          <a
                            className="button button--small button--secondary"
                            href={member.appointmentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <WhatsAppIcon /> {t.remind}
                          </a>
                        ) : null}
                        {member.phone ? (
                          <a
                            className="icon-button contact-button"
                            href={`tel:${foldDigits(member.phone).replace(/[^\d+]/g, "")}`}
                            title={dict.members.call}
                            aria-label={fill(dict.members.callLabel, { name: member.name })}
                          >
                            <PhoneIcon />
                          </a>
                        ) : null}
                        <button
                          type="button"
                          className="button button--small button--primary register-button"
                          onClick={() => setTarget(recordTargetFor(member))}
                        >
                          {dict.dashboard.followUp.confessed}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="followup__empty">{t.empty}</p>
      )}

      {shown.length > PAGE_SIZES[0] ? (
        <div className="pagination">
          <PageSizeSelect
            value={pageSize}
            onChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            locale={locale}
            dict={dict}
          />
          <button
            className="button button--secondary button--small"
            type="button"
            onClick={() => setPage(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
          >
            <ChevronLeftIcon /> {dict.common.previous}
          </button>
          <span>
            {fill(dict.members.pageOf, {
              current: formatNumber(currentPage, locale),
              total: formatNumber(pageCount, locale),
            })}
          </span>
          <button
            className="button button--secondary button--small"
            type="button"
            onClick={() => setPage(Math.min(pageCount, currentPage + 1))}
            disabled={currentPage === pageCount}
          >
            {dict.common.next} <ChevronRightIcon />
          </button>
        </div>
      ) : null}
      </div>

      <RecordConfessionDialog
        target={target}
        onClose={() => setTarget(null)}
        onRecorded={showMessage}
        locale={locale}
        dict={dict}
      />
      <MemberDrawer
        memberId={drawerId}
        canManageLifecycle={canManageLifecycle}
        onClose={() => setDrawerId(null)}
        onRecord={setTarget}
        onArchived={(message) => {
          setDrawerId(null);
          showMessage(message);
        }}
        onMessage={showMessage}
        locale={locale}
        dict={dict}
      />
    </section>
  );
}
