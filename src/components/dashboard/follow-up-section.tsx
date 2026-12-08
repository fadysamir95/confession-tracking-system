"use client";

import { useMemo, useRef, useState } from "react";
import { type SupportedDateFormat } from "@/lib/dates";
import type { Dictionary } from "@/lib/dictionaries/en";
import { fill, formatNumber, type Locale } from "@/lib/i18n";
import { useScrollToTopOnPage } from "@/components/ui/use-scroll-to-top-on-page";
import type { DashboardMember } from "@/lib/member-view-types";
import {
  DEFAULT_PAGE_SIZE,
  PAGE_SIZES,
  PageSizeSelect,
} from "@/components/ui/page-size-select";
import { useMemberFilter } from "@/components/dashboard/member-filter-context";
import { searchMembers } from "@/lib/member-filters";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  SearchIcon,
} from "@/components/ui/icons";
import { useDashboardFeedback } from "@/components/dashboard/dashboard-feedback";
import { MemberActionsMenu } from "@/components/members/member-actions-menu";
import { ContactButtons } from "@/components/members/contact-buttons";
import {
  MemberCoreCells,
  MemberCoreHead,
} from "@/components/members/member-row-cells";
import { MemberDrawer } from "@/components/members/member-drawer";
import {
  RecordConfessionDialog,
  type RecordTarget,
} from "@/components/members/record-confession-dialog";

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
  { key: "m10", days: 300 },
  { key: "m11", days: 330 },
  { key: "y1", days: 365 },
] as const;

const FOLLOW_UP_SORTS = [
  "overdueDesc",
  "overdueAsc",
  "nameAsc",
  "nameDesc",
] as const;
type FollowUpSort = (typeof FOLLOW_UP_SORTS)[number];

/** Everyone here is past their limit, so "needs attention" is simply "how far past". */
function sortFollowUp(
  members: DashboardMember[],
  sort: FollowUpSort,
  locale: Locale,
): DashboardMember[] {
  const byName = (a: DashboardMember, b: DashboardMember) =>
    a.name.localeCompare(b.name, locale);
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
    case "nameAsc":
      return sorted.sort(byName);
    case "nameDesc":
      return sorted.sort((a, b) => byName(b, a));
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
  const [query, setQuery] = useState("");
  const [duration, setDuration] = useState("");
  const [sort, setSort] = useState<FollowUpSort>("overdueDesc");
  const sectionRef = useRef<HTMLElement>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);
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
  const pageCount = Math.max(1, Math.ceil(shown.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageMembers = shown.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  useScrollToTopOnPage(currentPage, sectionRef);
  const filtering =
    query.trim() !== "" || duration !== "" || sort !== "overdueDesc";

  function resetControls() {
    setQuery("");
    setDuration("");
    setSort("overdueDesc");
    setPage(1);
  }

  // Shown, as a plain count, so the priest knows how many are still unasked.
  const notReminded = shown.filter(
    (m) => m.reminderUrl && !m.reminderSentOn,
  ).length;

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
    <section
      ref={sectionRef}
      className="followup"
      aria-labelledby="followup-heading"
    >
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
          {notReminded > 0 ? (
            <span className="followup__pending">
              {fill(f.notReminded, {
                count: formatNumber(notReminded, locale),
              })}
            </span>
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
                setPage(1);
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
                setPage(1);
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
              onChange={(event) => {
                setSort(event.target.value as FollowUpSort);
                setPage(1);
              }}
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
        <div className="members-table-wrap">
          <table className="members-table">
            <thead>
              <tr>
                <MemberCoreHead dict={dict} />
                <th>
                  <span className="visually-hidden">{f.columns.actions}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {pageMembers.map((member, index) => {
                return (
                  // The whole row opens the details, as in the people table; a
                  // click on a link, button or menu item is theirs, not the row's.
                  <tr
                    key={member.id}
                    className="is-clickable is-overdue"
                    onClick={(event) => {
                      if (
                        (event.target as HTMLElement).closest(
                          "a, button, input, label",
                        )
                      )
                        return;
                      setDrawerId(member.id);
                    }}
                  >
                    <MemberCoreCells
                      rowNumber={(currentPage - 1) * pageSize + index + 1}
                      member={member}
                      onOpen={() => setDrawerId(member.id)}
                      dateFormat={dateFormat}
                      locale={locale}
                      dict={dict}
                    />

                    <td>
                      <div className="row-actions">
                        <ContactButtons
                          member={member}
                          dateFormat={dateFormat}
                          locale={locale}
                          dict={dict}
                        />
                        <button
                          type="button"
                          className="button button--small button--primary register-button"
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
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}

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
