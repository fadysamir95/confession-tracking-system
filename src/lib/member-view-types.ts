import type { MemberListItem } from "@/lib/member-domain";

export type DashboardMember = MemberListItem & {
  /**
   * WhatsApp with the parish's saved reminder already written into it, or `null`
   * for a member who is not to be reminded.
   *
   * `null` is decided by the query, not by the component: the template states how
   * many days late the member is, so building it for someone who is not late
   * would put the parish's wording — with that member's name in it — into the
   * page for a control that must never be pressed. A component that wants the
   * button therefore tests for the link's presence and nothing else, and cannot
   * get the rule wrong. See `shouldOfferReminder`.
   */
  reminderUrl: string | null;
  /**
   * A bare WhatsApp chat with nothing prefilled, for everyone who has a number.
   *
   * Built without consulting the parish's template, so there is nothing in it to
   * be wrong for — which is why this one is not filtered by status.
   */
  whatsappUrl: string | null;
  /** WhatsApp with the next appointment written in, or `null`. */
  appointmentUrl?: string | null;
  /**
   * Whether this person has ever been given extra time, in any past period.
   * `activeExtension` says only that one is in force now; this keeps the memory
   * of earlier ones, so the priest can see who tends to need it.
   */
  everExtended?: boolean;
  /**
   * How many times the reminder has been opened for this person in the current
   * period — since they last came — or 0. Counted from the audit log, one entry
   * per opening.
   */
  reminderCount?: number;
};

export interface MemberDetails extends DashboardMember {
  administrativeNote: string | null;
  history: Array<{
    id: string;
    confessionDate: string;
    recordedAt: string;
  }>;
  dateFormat: "DD/MM/YYYY" | "D MMM YYYY";
  today: string;
}
