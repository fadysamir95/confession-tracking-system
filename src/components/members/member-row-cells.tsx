import { formatDate, type SupportedDateFormat } from "@/lib/dates";
import type { Dictionary } from "@/lib/dictionaries/en";
import { fill, formatNumber, formatPlural, type Locale } from "@/lib/i18n";
import type { DashboardMember } from "@/lib/member-view-types";
import { getInitials } from "@/lib/utils";
import { CheckIcon, ClockIcon } from "@/components/ui/icons";
import { StatusBadge } from "@/components/ui/status-badge";

/**
 * The five columns the people table and the follow-up table have in common —
 * name (with phone and note), status, last confession, allowed interval, next
 * confession date — written once, so the two tables are the same table and
 * cannot drift apart. Each adds only what is its own: the people table a
 * selection column and its record button, the follow-up a reminder column and a
 * WhatsApp button.
 */

export function dueDescription(
  member: DashboardMember,
  locale: Locale,
  dict: Dictionary,
): string {
  if (member.status === "OVERDUE") {
    return fill(dict.phrases.overdue, {
      days: formatPlural(member.daysOverdue, locale, dict.days),
    });
  }
  if (member.status === "NEVER_RECORDED" || member.daysRemaining === null) {
    return dict.dashboard.stats.noRecordBody;
  }
  return fill(dict.phrases.remaining, {
    days: formatPlural(member.daysRemaining, locale, dict.days),
  });
}

export function MemberCoreHead({ dict }: { dict: Dictionary }) {
  const c = dict.members.columns;
  return (
    <>
      <th className="row-number">
        <span aria-hidden="true">#</span>
        <span className="visually-hidden">{c.number}</span>
      </th>
      <th>{c.name}</th>
      <th>{c.status}</th>
      <th>{c.last}</th>
      <th>{c.limit}</th>
      <th>{c.nextDue}</th>
      <th>{dict.dashboard.followUp.columns.reminder}</th>
    </>
  );
}

export function MemberCoreCells({
  rowNumber,
  member,
  onOpen,
  dateFormat,
  locale,
  dict,
}: {
  /** Position in the whole list, not just on this page. */
  rowNumber: number;
  member: DashboardMember;
  onOpen: () => void;
  dateFormat: SupportedDateFormat;
  locale: Locale;
  dict: Dictionary;
}) {
  const m = dict.members;
  return (
    <>
      <td className="row-number">{formatNumber(rowNumber, locale)}</td>
      <td>
        <div className="person-cell">
          <span className="avatar avatar--small" aria-hidden="true">
            {getInitials(member.name)}
          </span>
          <div>
            <button
              className="member-name-button"
              type="button"
              onClick={onOpen}
              title={m.viewDetails}
            >
              {member.name}
            </button>
            {member.phone ? (
              <a className="phone-link" href={`tel:${member.phone}`}>
                {member.phone}
              </a>
            ) : (
              <span className="muted-value">{m.noPhone}</span>
            )}
            {member.activeExtension || member.everExtended ? (
              <span className="extension-tag">
                <ClockIcon />
                {member.activeExtension
                  ? ` ${m.extendedUntil.replace(
                      "{date}",
                      formatDate(member.activeExtension, dateFormat, locale),
                    )}`
                  : ` ${m.previouslyExtended}`}
              </span>
            ) : null}
            {member.administrativeNote ? (
              <span className="member-note" title={member.administrativeNote}>
                {member.administrativeNote}
              </span>
            ) : null}
          </div>
        </div>
      </td>
      <td>
        <StatusBadge status={member.status} dict={dict} />
        <small className="due-description">
          {dueDescription(member, locale, dict)}
        </small>
      </td>
      <td>
        {formatDate(
          member.lastConfessionDate,
          dateFormat,
          locale,
          dict.dates.noRecord,
        )}
      </td>
      <td>
        <span className="limit-value">
          {formatPlural(member.effectiveIntervalDays, locale, dict.days)}
        </span>
      </td>
      {/* The next date takes the colour of the status, so a glance down the
          column shows who is already past it and who is about to be. */}
      <td className={`next-due next-due--${member.status.toLowerCase()}`}>
        {formatDate(
          member.nextDueDate,
          dateFormat,
          locale,
          dict.dates.noRecord,
        )}
      </td>
      {/* Reminder history, apart from any button that sends one: empty until a
          reminder has gone out, the same in both tables. */}
      <td>
        {member.reminderSentOn ? (
          <>
            <span className="reminded-badge">
              <CheckIcon /> {dict.dashboard.followUp.reminded}{" "}
              {formatPlural(
                Math.max(1, member.reminderCount ?? 0),
                locale,
                dict.nouns.time,
              )}
            </span>
            <small>
              {formatDate(member.reminderSentOn, dateFormat, locale)}
            </small>
          </>
        ) : null}
      </td>
    </>
  );
}
