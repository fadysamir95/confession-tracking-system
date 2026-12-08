"use client";

import { markReminderSentAction } from "@/app/actions/member-actions";
import { formatDate, type SupportedDateFormat } from "@/lib/dates";
import type { Dictionary } from "@/lib/dictionaries/en";
import { fill, type Locale } from "@/lib/i18n";
import type { DashboardMember } from "@/lib/member-view-types";
import { foldDigits } from "@/lib/text-fold";
import { requestEditMember } from "@/lib/ui-events";
import {
  BellIcon,
  EditIcon,
  PhoneIcon,
  WhatsAppIcon,
} from "@/components/ui/icons";

/**
 * The ways to reach someone from a list row, as quiet icons:
 *
 * - the reminder (a bell), only for a member past their limit — WhatsApp opens
 *   with the parish's saved message in the composer, and the bell turns green
 *   once it has been opened;
 * - a plain WhatsApp chat with nothing prefilled, for anyone with a number;
 * - a call;
 * - edit, which opens the person's form in the side panel (always shown).
 *
 * Nothing is ever sent from here. The links are the server-built ones, so the
 * number is validated in the same place as everywhere else.
 */
export function ContactButtons({
  member,
  dateFormat,
  locale,
  dict,
  showMessaging = true,
}: {
  member: Pick<
    DashboardMember,
    "id" | "name" | "phone" | "whatsappUrl" | "reminderUrl" | "reminderSentOn"
  >;
  dateFormat: SupportedDateFormat;
  locale: Locale;
  dict: Dictionary;
  /** The follow-up table has its own, larger reminder button. */
  showMessaging?: boolean;
}) {
  const m = dict.members;
  const reminded = member.reminderSentOn;
  return (
    <>
      {showMessaging && member.reminderUrl ? (
        <a
          className={`icon-button contact-button${reminded ? " is-reminded" : ""}`}
          href={member.reminderUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={
            reminded
              ? fill(m.remindedTooltip, {
                  date: formatDate(reminded, dateFormat, locale),
                })
              : m.remindTooltip
          }
          aria-label={fill(m.remindLabel, { name: member.name })}
          onClick={() => void markReminderSentAction(member.id)}
        >
          <BellIcon />
        </a>
      ) : null}
      {showMessaging && member.whatsappUrl ? (
        <a
          className="icon-button contact-button contact-button--whatsapp"
          href={member.whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={m.whatsappTooltip}
          aria-label={fill(m.whatsappLabel, { name: member.name })}
        >
          <WhatsAppIcon />
        </a>
      ) : null}
      {member.phone ? (
        <a
          className="icon-button contact-button"
          href={`tel:${foldDigits(member.phone).replace(/[^\d+]/g, "")}`}
          title={m.call}
          aria-label={fill(m.callLabel, { name: member.name })}
        >
          <PhoneIcon />
        </a>
      ) : null}
      <button
        type="button"
        className="icon-button contact-button"
        onClick={() => requestEditMember(member.id)}
        title={m.editMember}
        aria-label={fill(m.editMemberLabel, { name: member.name })}
      >
        <EditIcon />
      </button>
    </>
  );
}
