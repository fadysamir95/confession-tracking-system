"use client";

import { markReminderSentAction } from "@/app/actions/member-actions";
import type { Dictionary } from "@/lib/dictionaries/en";
import { fill } from "@/lib/i18n";
import type { DashboardMember } from "@/lib/member-view-types";
import { foldDigits } from "@/lib/text-fold";
import { PhoneIcon, WhatsAppIcon } from "@/components/ui/icons";

/**
 * The two ways to reach someone from a list row: open a WhatsApp chat with them
 * (for an overdue member, with the parish's saved reminder in the composer;
 * otherwise empty — nothing is ever sent from here) and call them. Each appears only when there
 * is a usable number behind it; the WhatsApp link is the server-built one, so
 * the number is validated in the same place as everywhere else.
 */
export function ContactButtons({
  member,
  dict,
}: {
  member: Pick<
    DashboardMember,
    "id" | "name" | "phone" | "whatsappUrl" | "reminderUrl"
  >;
  dict: Dictionary;
}) {
  const m = dict.members;
  return (
    <>
      {member.reminderUrl ? (
        <a
          className="icon-button contact-button contact-button--whatsapp"
          href={member.reminderUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={m.remindTooltip}
          aria-label={fill(m.remindLabel, { name: member.name })}
          onClick={() => void markReminderSentAction(member.id)}
        >
          <WhatsAppIcon />
        </a>
      ) : member.whatsappUrl ? (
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
    </>
  );
}
