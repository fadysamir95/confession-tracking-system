import "server-only";
import {
  AUDIT_ACTIONS,
  CAPABILITIES,
  STATUS,
  type MemberStatus,
} from "@/lib/constants";
import {
  monthlyTrend,
  recencySplit,
  trendStart,
  type MonthlyCount,
} from "@/lib/attendance-stats";
import { getTodayInTimeZone, startOfMonth, startOfWeek } from "@/lib/dates";
import { getRequestDictionary, getRequestLocale } from "@/lib/i18n-server";
import { summarizeFollowUpHistory } from "@/lib/follow-up-history";
import { toMemberListItem } from "@/lib/member-domain";
import { sortMembers } from "@/lib/member-filters";
import {
  buildWhatsAppAppointmentUrl,
  buildWhatsAppContactUrl,
  buildWhatsAppReminderUrl,
  shouldOfferContact,
  shouldOfferReminder,
} from "@/lib/whatsapp";
import {
  canAccess,
  requireCapability,
  type TenantContext,
} from "@/server/auth";
import { withTenant } from "@/server/db";
import { getSettings } from "@/server/settings";

/**
 * The locale of the request being answered, read from the same cookie the root
 * layout read. The alternative — threading it through every call site — would
 * spread a presentation concern across the data layer, and the two reads cannot
 * disagree because they read one value.
 */
async function requestLocale() {
  const locale = await getRequestLocale();
  return { locale, dict: await getRequestDictionary() };
}

const memberSelect = {
  id: true,
  name: true,
  phone: true,
  lastConfessionDate: true,
  confessionIntervalDays: true,
  // The two follow-up facts. `extendedUntil` is required by the metrics — it is
  // a floor on the next due date — and `reminderSentAt` by the marker, so
  // forgetting either here would produce a roster that quietly lies about
  // whether somebody has already been asked to return.
  extendedUntil: true,
  nextConfessionDate: true,
  reminderSentAt: true,
  // A one-line note the priest wrote about the person, shown in the roster row.
  administrativeNote: true,
} as const;

export interface DashboardMember extends ReturnType<typeof toMemberListItem> {
  /** With the saved reminder prefilled. See `lib/member-view-types`. */
  reminderUrl: string | null;
  /** A bare chat link, nothing prefilled. */
  whatsappUrl: string | null;
  /** WhatsApp with the next appointment written in; only for someone not yet overdue. */
  appointmentUrl: string | null;
}

export interface DashboardData {
  settings: Awaited<ReturnType<typeof getSettings>>;
  today: string;
  canManageLifecycle: boolean;
  members: DashboardMember[];
  stats: {
    total: number;
    active: number;
    dueSoon: number;
    overdue: number;
    neverRecorded: number;
    noPhone: number;
    confessionsThisMonth: number;
    confessionsThisWeek: number;
  };
  trends: {
    months: MonthlyCount[];
    recent: number;
    lapsed: number;
  };
  attention: {
    overdue: DashboardMember[];
    dueSoon: DashboardMember[];
    neverRecorded: DashboardMember[];
  };
  recent: Array<{
    memberId: string;
    name: string;
    confessionDate: string;
  }>;
}

type Locale = Awaited<ReturnType<typeof requestLocale>>;

function addWhatsAppUrl(
  member: ReturnType<typeof toMemberListItem>,
  settings: {
    whatsappTemplate: string;
    whatsappCountryCode: string;
    dateFormat: string;
  },
  { locale, dict }: Locale,
): DashboardMember {
  const reminderUrl = buildWhatsAppReminderUrl(member, {
    template: settings.whatsappTemplate,
    countryCode: settings.whatsappCountryCode,
    dateFormat: settings.dateFormat as Parameters<
      typeof buildWhatsAppReminderUrl
    >[1]["dateFormat"],
    locale,
    dict,
  });

  const contactUrl = buildWhatsAppContactUrl(member, {
    countryCode: settings.whatsappCountryCode,
  });

  // Only while the date is still ahead (or today): "your next confession is on
  // <a date in the past>" would be a wrong thing to send.
  const appointmentUrl =
    member.nextDueDate && member.daysRemaining !== null && member.daysRemaining >= 0
      ? buildWhatsAppAppointmentUrl(member, member.nextDueDate, {
          countryCode: settings.whatsappCountryCode,
          dateFormat: settings.dateFormat as Parameters<
            typeof buildWhatsAppReminderUrl
          >[1]["dateFormat"],
          locale,
          dict,
        })
      : null;

  return {
    ...member,
    appointmentUrl,
    // Decided here, and here alone. The saved message states how many days late
    // the member is, so for anyone who is not late it would put the parish's own
    // wording — carrying this member's name — into the page behind a control that
    // must never be pressed. Deciding in the query rather than in the three
    // components that render these links means the link is simply absent, the
    // page carries nothing it should not, and there is no second place to
    // forget the rule. `reminderUrl: null` now means exactly "not to be reminded".
    reminderUrl: shouldOfferReminder(member.status, reminderUrl)
      ? reminderUrl
      : null,
    // The bare link carries no message, so nothing about it is private — but it
    // is still withheld from anyone inside their limit, because a WhatsApp button
    // on a member who is on time is a control with nothing to do, and a roster
    // where most rows carry one buries the two rows that do need it.
    whatsappUrl: shouldOfferContact(contactUrl) ? contactUrl : null,
  };
}

export async function getDashboardData(): Promise<DashboardData> {
  const context = await requireCapability(CAPABILITIES.MANAGE_MEMBERS);
  const tenantId = context.tenant.id;
  const request = await requestLocale();
  const settings = await getSettings(tenantId, request.locale);
  const today = getTodayInTimeZone(settings.timezone);
  const monthStart = startOfMonth(today);
  const weekStart = startOfWeek(today);

  const {
    sourceMembers,
    periodRecords,
    recentRecords,
    trendRecords,
    extendedIds,
    reminderCounts,
  } = await withTenant(tenantId, async (db) => {
    const [members, period, recent, trend, trail] = await Promise.all([
      db.member.findMany({
        where: { tenantId, archivedAt: null },
        select: memberSelect,
        orderBy: { name: "asc" },
      }),
      db.confessionRecord.findMany({
        where: {
          tenantId,
          confessionDate: { gte: monthStart },
          member: { archivedAt: null },
        },
        select: { confessionDate: true },
      }),
      db.confessionRecord.findMany({
        where: { tenantId, member: { archivedAt: null } },
        orderBy: [{ createdAt: "desc" }, { confessionDate: "desc" }],
        take: 6,
        select: {
          memberId: true,
          confessionDate: true,
          member: { select: { name: true } },
        },
      }),
      db.confessionRecord.findMany({
        where: {
          tenantId,
          confessionDate: { gte: trendStart(today) },
          member: { archivedAt: null },
        },
        select: { confessionDate: true },
      }),
      // The follow-up trail, oldest first: reminders opened, extensions given
      // and taken back, and the confessions that start each new period. The
      // audit log is the only place this survives, since the marker and the
      // grace are both cleared when the person next comes.
      db.auditLog.findMany({
        where: {
          tenantId,
          action: {
            in: [
              AUDIT_ACTIONS.MEMBER_REMINDED,
              AUDIT_ACTIONS.MEMBER_EXTENDED,
              AUDIT_ACTIONS.MEMBER_EXTENSION_REMOVED,
              AUDIT_ACTIONS.CONFESSION_RECORDED,
            ],
          },
        },
        orderBy: { createdAt: "asc" },
        select: { memberId: true, action: true },
      }),
    ]);
    const { reminderCounts, extendedIds } = summarizeFollowUpHistory(trail);
    return {
      reminderCounts,
      extendedIds,
      sourceMembers: members,
      periodRecords: period,
      recentRecords: recent,
      trendRecords: trend,
    };
  });

  const members = sourceMembers.map((member) => ({
    ...addWhatsAppUrl(
      toMemberListItem(member, settings, today, settings.timezone),
      settings,
      request,
    ),
    everExtended: extendedIds.has(member.id),
    reminderCount: reminderCounts.get(member.id) ?? 0,
  }));

  const countStatus = (status: MemberStatus) =>
    members.filter((member) => member.status === status).length;

  // Sorted under the reader's collation rules: Arabic names do not sort the way
  // Latin ones do, and an alphabetised roster that is not actually alphabetised
  // is worse than one with no order at all.
  const attentionSorted = sortMembers(members, "ATTENTION", request.locale);
  const byStatus = (status: MemberStatus) =>
    attentionSorted.filter((member) => member.status === status);

  return {
    settings,
    today,
    canManageLifecycle: canAccess(context, CAPABILITIES.MANAGE_MEMBERS),
    members,
    stats: {
      total: members.length,
      active: countStatus(STATUS.ACTIVE),
      dueSoon: countStatus(STATUS.DUE_SOON),
      overdue: countStatus(STATUS.OVERDUE),
      neverRecorded: countStatus(STATUS.NEVER_RECORDED),
      noPhone: members.filter((member) => !member.phone).length,
      confessionsThisMonth: periodRecords.filter(
        (record) => record.confessionDate >= monthStart,
      ).length,
      confessionsThisWeek: periodRecords.filter(
        (record) => record.confessionDate >= weekStart,
      ).length,
    },
    trends: {
      months: monthlyTrend(
        trendRecords.map((record) => record.confessionDate),
        today,
      ),
      ...recencySplit(
        members.map((member) => member.lastConfessionDate),
        today,
      ),
    },
    attention: {
      overdue: byStatus(STATUS.OVERDUE).slice(0, 6),
      dueSoon: byStatus(STATUS.DUE_SOON).slice(0, 6),
      neverRecorded: byStatus(STATUS.NEVER_RECORDED).slice(0, 6),
    },
    recent: recentRecords.map((record) => ({
      memberId: record.memberId,
      name: record.member.name,
      confessionDate: record.confessionDate,
    })),
  };
}

/**
 * Loads one member for the current tenant.
 *
 * Returns null when the id does not exist *and* when it belongs to another
 * tenant. The two cases are deliberately indistinguishable, because telling
 * them apart would confirm the existence of a record the caller is not allowed
 * to know about. The Row-Level Security policy guarantees the second case even
 * though the explicit tenantId filter is what is written here.
 */
export async function getMemberDetails(
  context: TenantContext,
  memberId: string,
) {
  const tenantId = context.tenant.id;
  const request = await requestLocale();
  const settings = await getSettings(tenantId, request.locale);
  const today = getTodayInTimeZone(settings.timezone);

  const member = await withTenant(tenantId, (db) =>
    db.member.findFirst({
      where: { tenantId, id: memberId, archivedAt: null },
      select: {
        ...memberSelect,
        records: {
          orderBy: { confessionDate: "desc" },
          select: { id: true, confessionDate: true, createdAt: true },
        },
      },
    }),
  );

  if (!member) return null;

  const metricsMember = toMemberListItem(
    member,
    settings,
    today,
    settings.timezone,
  );
  // The same rule as the dashboard's, and for the same reason: this is the
  // drawer, so it is the surface most likely to be handed to a visitor at the
  // church door, and a saved message here would be one press from leaving with
  // somebody's parish's wording in it.
  const reminderUrl = buildWhatsAppReminderUrl(metricsMember, {
    template: settings.whatsappTemplate,
    countryCode: settings.whatsappCountryCode,
    dateFormat: settings.dateFormat,
    locale: request.locale,
    dict: request.dict,
  });
  const contactUrl = buildWhatsAppContactUrl(metricsMember, {
    countryCode: settings.whatsappCountryCode,
  });
  return {
    ...metricsMember,
    administrativeNote: member.administrativeNote,
    reminderUrl: shouldOfferReminder(metricsMember.status, reminderUrl)
      ? reminderUrl
      : null,
    // Same rule as the dashboard's, for the same reason: this is the drawer, so
    // it is the surface most likely to be handed to a visitor, and a row of
    // controls with nothing to do on it is worse than none.
    whatsappUrl: shouldOfferContact(contactUrl) ? contactUrl : null,
    history: member.records.map((record) => ({
      id: record.id,
      confessionDate: record.confessionDate,
      recordedAt: record.createdAt.toISOString(),
    })),
    dateFormat: settings.dateFormat,
    today,
  };
}

export async function getArchivedMembers() {
  const context = await requireCapability(CAPABILITIES.MANAGE_MEMBERS);
  const tenantId = context.tenant.id;
  const locale = await getRequestLocale();
  const settings = await getSettings(tenantId, locale);
  const today = getTodayInTimeZone(settings.timezone);

  const members = await withTenant(tenantId, (db) =>
    db.member.findMany({
      where: { tenantId, archivedAt: { not: null } },
      select: {
        ...memberSelect,
        archivedAt: true,
      },
      orderBy: { archivedAt: "desc" },
    }),
  );

  return members.map((member) => ({
    ...toMemberListItem(member, settings, today, settings.timezone),
    archivedAt: member.archivedAt?.toISOString() ?? null,
  }));
}

export async function getRecentAuditLogs() {
  const context = await requireCapability(CAPABILITIES.VIEW_AUDIT);
  const tenantId = context.tenant.id;

  return withTenant(tenantId, (db) =>
    db.auditLog.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
      take: 25,
      select: {
        id: true,
        action: true,
        memberId: true,
        createdAt: true,
        user: { select: { name: true } },
      },
    }),
  );
}
