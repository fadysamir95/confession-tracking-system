"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { markReminderSentAction } from "@/app/actions/member-actions";
import { formatDate, type SupportedDateFormat } from "@/lib/dates";
import type { Dictionary } from "@/lib/dictionaries/en";
import { fill, formatNumber, formatPlural, type Locale } from "@/lib/i18n";
import type { DashboardMember } from "@/lib/member-view-types";
import { useMemberFilter } from "@/components/dashboard/member-filter-context";
import { foldDigits } from "@/lib/text-fold";
import { searchMembers } from "@/lib/member-filters";
import { getInitials } from "@/lib/utils";
import {
  BellIcon,
  CheckIcon,
  CloseIcon,
  PhoneIcon,
  SearchIcon,
} from "@/components/ui/icons";
import { useDashboardFeedback } from "@/components/dashboard/dashboard-feedback";
import { MemberActionsMenu } from "@/components/members/member-actions-menu";
import { MemberDrawer } from "@/components/members/member-drawer";
import {
  RecordConfessionDialog,
  type RecordTarget,
} from "@/components/members/record-confession-dialog";

/** How many rows show before "show more", so a long list does not bury the page. */
const PAGE_SIZE = 10;

/**
 * "Overdue by N months" thresholds, in days. The number compared is the
 * member's `daysOverdue`, which is already measured from the due date (last
 * confession + their own interval), never from the last confession itself.
 */
const DURATION_OPTIONS = [
  { key: "m1", days: 30 },
  { key: "m2", days: 60 },
  { key: "m3", days: 90 },
  { key: "m4", days: 120 },
  { key: "m5", days: 150 },
  { key: "m6", days: 180 },
  { key: "m9", days: 270 },
  { key: "y1", days: 365 },
] as const;

const FOLLOW_UP_SORTS = [
  "overdueDesc",
  "overdueAsc",
  "lastOldest",
  "lastNewest",
  "name",
] as const;
type FollowUpSort = (typeof FOLLOW_UP_SORTS)[number];

function sortFollowUp(
  members: DashboardMember[],
  sort: FollowUpSort,
  locale: Locale,
): DashboardMember[] {
  const byName = (a: DashboardMember, b: DashboardMember) =>
    a.name.localeCompare(b.name, locale);
  // A missing last date sorts as the oldest possible.
  const last = (m: DashboardMember) => m.lastConfessionDate ?? "";
  const sorted = [...members];
  switch (sort) {
    case "overdueDesc":
      return sorted.sort(
        (a, b) => b.daysOverdue - a.daysOverdue || byName(a, b),
      );
    case "overdueAsc":
      return sorted.sort(
        (a, b) => a.daysOverdue - b.daysOverdue || byName(a, b),
      );
    case "lastOldest":
      return sorted.sort(
        (a, b) => last(a).localeCompare(last(b)) || byName(a, b),
      );
    case "lastNewest":
      return sorted.sort(
        (a, b) => last(b).localeCompare(last(a)) || byName(a, b),
      );
    case "name":
      return sorted.sort(byName);
  }
}

/**
 * Who has not come for a long time, and the one-tap way to ask after them.
 *
 * The list is the members the system already calls overdue, longest overdue
 * first. Nothing here decides who is late: that is `member.status`, computed by
 * the same code as everywhere else, and the reminder link arrives from the
 * server already built (and already withheld from anyone who is not overdue).
 *
 * The WhatsApp button opens a conversation with the parish's saved message in
 * the composer. Nothing is sent from here: the priest reads it, edits it if they
 * like, and presses send in WhatsApp themselves.
 */
export function FollowUpSection({
  members,
  dueSoonCount,
  neverRecordedCount,
  today,
  dateFormat,
  canManageLifecycle,
  locale,
  dict,
}: {
  /** The overdue members to show, already ordered longest-overdue first. */
  members: DashboardMember[];
  dueSoonCount: number;
  neverRecordedCount: number;
  today: string;
  dateFormat: SupportedDateFormat;
  canManageLifecycle: boolean;
  locale: Locale;
  dict: Dictionary;
}) {
  const showMessage = useDashboardFeedback();
  const { goToFilter } = useMemberFilter();
  const [target, setTarget] = useState<RecordTarget | null>(null);
  const [drawerId, setDrawerId] = useState<string | null>(null);
  // Opened in this session, because the server marker arrives a moment later
  // and a quick double-click must not open the same person twice.
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const [query, setQuery] = useState("");
  const [duration, setDuration] = useState("");
  const [sort, setSort] = useState<FollowUpSort>("overdueDesc");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const f = dict.dashboard.followUp;
  const totalOverdue = members.length;

  // Search, duration and sort all act on the same list, in that order.
  const shown = useMemo(() => {
    const minDays = DURATION_OPTIONS.find((o) => o.key === duration)?.days ?? 0;
    const matched = searchMembers(
      members.filter((m) => m.daysOverdue >= minDays),
      query.replace(/\s+/g, " "),
      locale,
    );
    return sortFollowUp(matched, sort, locale);
  }, [members, query, duration, sort, locale]);
  const filtering =
    query.trim() !== "" || duration !== "" || sort !== "overdueDesc";

  function resetControls() {
    setQuery("");
    setDuration("");
    setSort("overdueDesc");
    setVisible(PAGE_SIZE);
  }

  const pending = shown.filter(
    (m) => m.reminderUrl && !m.reminderSentOn && !opened.has(m.id),
  );

  /** One person per click: browsers only allow a new tab from a direct gesture. */
  function remindNext() {
    const next = pending[0];
    if (!next?.reminderUrl) return;
    window.open(next.reminderUrl, "_blank", "noopener,noreferrer");
    setOpened((was) => new Set(was).add(next.id));
    void markReminderSentAction(next.id);
  }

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

  return (
    <section className="followup" aria-labelledby="followup-heading">
      <div className="followup__header">
        <div>
          <h2 id="followup-heading">
            {f.title}{" "}
            <span className="count-pill">
              {formatNumber(totalOverdue, locale)}
            </span>
          </h2>
        </div>
        <div className="followup__header-actions">
          {pending.length > 0 ? (
            <button
              type="button"
              className="button button--secondary button--small"
              onClick={remindNext}
              title={dict.dashboard.attention.bulkRemindTooltip}
            >
              <BellIcon />{" "}
              {fill(dict.dashboard.attention.bulkRemind, {
                count: pending.length,
              })}
            </button>
          ) : null}
        </div>
      </div>

      {members.length ? (
        <div className="followup-toolbar">
          <div className="search-control">
            <SearchIcon />
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setVisible(PAGE_SIZE);
              }}
              placeholder={f.searchPlaceholder}
              aria-label={f.searchPlaceholder}
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={f.clearSearch}
              >
                <CloseIcon />
              </button>
            ) : null}
          </div>
          <label className="followup-toolbar__field">
            <span>{f.overdueFilter}</span>
            <select
              value={duration}
              onChange={(event) => {
                setDuration(event.target.value);
                setVisible(PAGE_SIZE);
              }}
            >
              <option value="">{f.anyDuration}</option>
              {DURATION_OPTIONS.map((o) => (
                <option key={o.key} value={o.key}>
                  {f.durations[o.key]}
                </option>
              ))}
            </select>
          </label>
          <label className="followup-toolbar__field">
            <span>{f.sortBy}</span>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as FollowUpSort)}
            >
              {FOLLOW_UP_SORTS.map((option) => (
                <option key={option} value={option}>
                  {f.sorts[option]}
                </option>
              ))}
            </select>
          </label>
          {filtering ? (
            <button
              type="button"
              className="text-link text-link--button"
              onClick={resetControls}
            >
              {f.clearFilters}
            </button>
          ) : null}
        </div>
      ) : null}

      {members.length && !shown.length ? (
        <p className="followup__empty">{f.noMatches}</p>
      ) : null}

      {shown.length ? (
        <div className="followup-table">
          <div className="followup-head" aria-hidden="true">
            <span>{f.columns.name}</span>
            <span>{f.columns.phone}</span>
            <span>{f.columns.lastConfession}</span>
            <span>{f.columns.reminder}</span>
            <span>{f.columns.overdueDays}</span>
            <span>{f.columns.actions}</span>
          </div>
          <ul className="followup__list">
            {shown.slice(0, visible).map((member) => {
              const reminded = member.reminderSentOn;
              return (
                <li key={member.id} className="followup-row">
                  <div className="followup-row__person">
                    <span className="avatar" aria-hidden="true">
                      {getInitials(member.name)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDrawerId(member.id)}
                    >
                      {member.name}
                    </button>
                  </div>

                  <div className="followup-row__phone">
                    <span className="cell-label">{f.columns.phone}</span>
                    <span dir="ltr">{member.phone ?? "—"}</span>
                  </div>

                  <div className="followup-row__last">
                    <span className="cell-label">
                      {f.columns.lastConfession}
                    </span>
                    <span>
                      {formatDate(
                        member.lastConfessionDate,
                        dateFormat,
                        locale,
                        dict.dates.noRecord,
                      )}
                    </span>
                  </div>

                  {/* Reminder history, kept apart from the button that sends one:
                    empty until a reminder has gone out. */}
                  <div className="followup-row__reminder">
                    <span className="cell-label">{f.columns.reminder}</span>
                    {reminded ? (
                      <>
                        <span className="reminded-badge">
                          <CheckIcon /> {f.reminded}
                        </span>
                        <small>
                          {formatDate(reminded, dateFormat, locale)}
                        </small>
                      </>
                    ) : null}
                  </div>

                  <div className="followup-row__status">
                    <span className="cell-label">{f.columns.overdueDays}</span>
                    <span className="overdue-chip">
                      {formatPlural(member.daysOverdue, locale, dict.days)}
                    </span>
                  </div>

                  <div className="followup-row__actions">
                    {member.reminderUrl ? (
                      <a
                        className={`button whatsapp-button${reminded ? " is-resend" : ""}`}
                        href={member.reminderUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => void markReminderSentAction(member.id)}
                      >
                        <BellIcon /> {reminded ? f.resend : f.remindWhatsapp}
                      </a>
                    ) : (
                      // No link means no usable number: say which, and where to fix it.
                      <span className="followup-row__nophone">
                        {member.phone ? f.invalidPhone : f.noPhone}{" "}
                        <Link href={`/members/${member.id}/edit`}>
                          {f.addPhone}
                        </Link>
                      </span>
                    )}
                    {member.phone ? (
                      <a
                        className="button button--secondary call-button"
                        href={`tel:${foldDigits(member.phone).replace(/[^\d+]/g, "")}`}
                      >
                        <PhoneIcon /> {f.call}
                      </a>
                    ) : null}
                    <button
                      type="button"
                      className="button button--secondary"
                      onClick={() => setTarget(recordTargetFor(member))}
                    >
                      {f.confessed}
                    </button>
                    <MemberActionsMenu
                      member={member}
                      onOpenDetails={() => setDrawerId(member.id)}
                      onMessage={showMessage}
                      dateFormat={dateFormat}
                      locale={locale}
                      dict={dict}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {shown.length > visible ? (
        <button
          type="button"
          className="followup__more"
          onClick={() => setVisible((n) => n + PAGE_SIZE)}
        >
          {fill(f.showMore, {
            count: formatNumber(shown.length - visible, locale),
          })}
        </button>
      ) : null}

      {!members.length ? <p className="followup__empty">{f.empty}</p> : null}

      {dueSoonCount > 0 || neverRecordedCount > 0 ? (
        <div className="followup__also">
          {dueSoonCount > 0 ? (
            <button type="button" onClick={() => goToFilter("DUE_SOON")}>
              {f.alsoDueSoon} <b>{formatNumber(dueSoonCount, locale)}</b>
            </button>
          ) : null}
          {neverRecordedCount > 0 ? (
            <button type="button" onClick={() => goToFilter("NEVER_RECORDED")}>
              {f.alsoNever} <b>{formatNumber(neverRecordedCount, locale)}</b>
            </button>
          ) : null}
        </div>
      ) : null}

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
