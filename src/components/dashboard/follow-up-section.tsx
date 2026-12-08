"use client";

import { useState } from "react";
import Link from "next/link";
import { markReminderSentAction } from "@/app/actions/member-actions";
import { formatDate, type SupportedDateFormat } from "@/lib/dates";
import type { Dictionary } from "@/lib/dictionaries/en";
import { fill, formatNumber, formatPlural, type Locale } from "@/lib/i18n";
import type { DashboardMember } from "@/lib/member-view-types";
import { getInitials } from "@/lib/utils";
import { BellIcon, CheckIcon } from "@/components/ui/icons";
import { useDashboardFeedback } from "@/components/dashboard/dashboard-feedback";
import { useMemberFilter } from "@/components/dashboard/member-filter-context";
import { MemberActionsMenu } from "@/components/members/member-actions-menu";
import { MemberDrawer } from "@/components/members/member-drawer";
import {
  RecordConfessionDialog,
  type RecordTarget,
} from "@/components/members/record-confession-dialog";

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
  totalOverdue,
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
  totalOverdue: number;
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
  const f = dict.dashboard.followUp;

  const pending = members.filter((m) => m.reminderUrl && !m.reminderSentOn && !opened.has(m.id));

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
            {f.title} <span className="count-pill">{formatNumber(totalOverdue, locale)}</span>
          </h2>
          <p>{f.body}</p>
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
              {fill(dict.dashboard.attention.bulkRemind, { count: pending.length })}
            </button>
          ) : null}
          {totalOverdue > members.length ? (
            <button
              type="button"
              className="text-link text-link--button"
              onClick={() => goToFilter("OVERDUE")}
            >
              {fill(f.viewAll, { count: formatNumber(totalOverdue, locale) })}
            </button>
          ) : null}
        </div>
      </div>

      {members.length ? (
        <ul className="followup__list">
          {members.map((member) => {
            const reminded = member.reminderSentOn;
            return (
              <li key={member.id} className="followup-row">
                <span className="avatar" aria-hidden="true">
                  {getInitials(member.name)}
                </span>

                <div className="followup-row__person">
                  <button type="button" onClick={() => setDrawerId(member.id)}>
                    {member.name}
                  </button>
                  <span className="followup-row__phone" dir="ltr">
                    {member.phone ?? ""}
                  </span>
                  <small>
                    {[
                      fill(f.lastLine, {
                        date: formatDate(
                          member.lastConfessionDate,
                          dateFormat,
                          locale,
                          dict.dates.noRecord,
                        ),
                      }),
                      fill(f.intervalLine, {
                        days: formatPlural(member.effectiveIntervalDays, locale, dict.days),
                      }),
                      member.daysSinceLastConfession === null
                        ? null
                        : fill(f.sinceLine, {
                            days: formatPlural(
                              member.daysSinceLastConfession,
                              locale,
                              dict.days,
                            ),
                          }),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                </div>

                <span className="overdue-chip">
                  {fill(f.overdueBy, {
                    days: formatPlural(member.daysOverdue, locale, dict.days),
                  })}
                </span>

                <div className="followup-row__actions">
                  {member.reminderUrl ? (
                    <a
                      className={`button button--small whatsapp-button${reminded ? " is-reminded" : ""}`}
                      href={member.reminderUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => void markReminderSentAction(member.id)}
                    >
                      <BellIcon /> {f.remindWhatsapp}
                      {reminded ? (
                        <small>{fill(f.remindedOn, { date: formatDate(reminded, dateFormat, locale) })}</small>
                      ) : null}
                    </a>
                  ) : (
                    // No link means no usable number: say which, and where to fix it.
                    <span className="followup-row__nophone">
                      {member.phone ? f.invalidPhone : f.noPhone}{" "}
                      <Link href={`/members/${member.id}/edit`}>{f.addPhone}</Link>
                    </span>
                  )}
                  <button
                    type="button"
                    className="button button--small button--secondary"
                    onClick={() => setTarget(recordTargetFor(member))}
                  >
                    <CheckIcon /> {dict.members.recordConfession}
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
      ) : (
        <p className="followup__empty">{f.empty}</p>
      )}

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
