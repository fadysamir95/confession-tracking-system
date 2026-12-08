/**
 * Fills one account with made-up people so the lists can be tested by hand.
 *
 * Development only: it refuses to run when NODE_ENV is "production". Every name
 * and phone number is generated, none is real. The spread is deliberate, so each
 * screen has something to show: people who are overdue by different amounts, due
 * soon, up to date, never recorded; custom intervals; missing phones; notes;
 * extensions (current and expired); reminders sent once or several times; and a
 * few archived people.
 *
 * Usage:
 *   npm run db:seed-demo -- --email you@example.com
 *   npm run db:seed-demo -- --email you@example.com --count 500
 *   npm run db:seed-demo -- --email you@example.com --clear   # remove the demo people first
 *
 * It only ever adds people to the tenant that account belongs to, and it will not
 * add to a tenant that already has people unless you pass --clear or --force.
 */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { addDays, toIsoDate } from "@/lib/dates";
import { normalizeName, normalizePhone } from "@/lib/utils";
import { AUDIT_ACTIONS } from "@/lib/constants";

const FIRST_NAMES = [
  "مينا", "مارك", "بيشوي", "كيرلس", "أنطونيوس", "مرقس", "يوسف", "بولا", "إبرام", "أندرو",
  "جرجس", "فادي", "ميخائيل", "رامي", "عماد", "نبيل", "سامح", "وائل", "هاني", "ماجد",
  "مريم", "مارينا", "ماريان", "إيريني", "دميانة", "كارين", "سارة", "نيفين", "ليديا", "هبة",
  "بيتر", "شنودة", "أثناسيوس", "تادرس", "صموئيل", "داود", "إسحق", "يعقوب", "لوقا", "متى",
];

const FATHER_NAMES = [
  "جرجس", "عزيز", "فؤاد", "سمير", "منير", "رمسيس", "عادل", "لطيف", "نجيب", "صبحي",
  "وديع", "زكي", "حنا", "ميلاد", "بشرى", "غبريال", "شاكر", "إسكندر", "كامل", "رزق",
];

const FAMILY_NAMES = [
  "عطية", "بشارة", "ميخائيل", "فرج", "سليمان", "مسعد", "جاد", "حنا", "يوسف", "إبراهيم",
  "عبد المسيح", "نصيف", "لبيب", "توفيق", "ويصا", "منصور", "خليل", "داود", "إلياس", "عوض",
];

const NOTES = [
  "يفضل الاتصال مساءً",
  "مسافر خارج المدينة",
  "يحتاج زيارة منزلية",
  "الأسرة كلها تتابع معنا",
  "يرد على الرسائل أسرع من المكالمات",
  "عمل ورديات ليلية",
  "طالب جامعي",
  "كبير سن، يحتاج مرافقة",
];

/** A small seeded generator, so a run is repeatable and two runs do not collide. */
function createRandom(seed: number) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (min: number, max: number) => min + Math.floor(next() * (max - min + 1)),
    pick: <T>(items: readonly T[]) => items[Math.floor(next() * items.length)],
    chance: (probability: number) => next() < probability,
  };
}

function parseArgs(argv: string[]) {
  const options = { email: "", count: 500, clear: false, force: false };
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    if (flag === "--email") {
      options.email = (argv[index + 1] ?? "").trim().toLowerCase();
      index += 1;
    } else if (flag === "--count") {
      options.count = Number(argv[index + 1]);
      index += 1;
    } else if (flag === "--clear") {
      options.clear = true;
    } else if (flag === "--force") {
      options.force = true;
    } else {
      throw new Error(`Unknown argument: ${flag}`);
    }
  }
  if (!options.email) throw new Error("Pass --email <the account's email>.");
  if (!Number.isInteger(options.count) || options.count < 1 || options.count > 5000) {
    throw new Error("--count must be a whole number between 1 and 5000.");
  }
  return options;
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to create demo people in production.");
  }

  const options = parseArgs(process.argv.slice(2));
  const prisma = new PrismaClient({ datasourceUrl: process.env.DIRECT_DATABASE_URL });

  try {
    const user = await prisma.user.findUnique({
      where: { email: options.email },
      select: { id: true, memberships: { select: { tenantId: true } } },
    });
    const tenantId = user?.memberships[0]?.tenantId;
    if (!user || !tenantId) throw new Error(`No account with a workspace for ${options.email}.`);

    const random = createRandom(20261209);
    const today = toIsoDate(new Date());

    await prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT set_config('app.tenant_id', ${tenantId}, true)`;

        const settings = await tx.tenantSettings.findUnique({ where: { tenantId } });
        const defaultInterval = settings?.defaultIntervalDays ?? 30;

        if (options.clear) {
          await tx.member.deleteMany({ where: { tenantId } });
          await tx.auditLog.deleteMany({
            where: {
              tenantId,
              action: { in: [AUDIT_ACTIONS.MEMBER_REMINDED, AUDIT_ACTIONS.MEMBER_EXTENDED] },
            },
          });
        } else if (!options.force && (await tx.member.count({ where: { tenantId } })) > 0) {
          throw new Error("This workspace already has people. Pass --clear to replace them, or --force to add more.");
        }

        const takenNames = new Set<string>();
        const takenPhones = new Set<string>();
        const members: {
          id: string;
          name: string;
          nameNormalized: string;
          phone: string | null;
          phoneNormalized: string | null;
          lastConfessionDate: string | null;
          confessionIntervalDays: number | null;
          administrativeNote: string | null;
          archivedAt: Date | null;
          reminderSentAt: Date | null;
          extendedUntil: string | null;
          createdAt: Date;
        }[] = [];
        const records: { memberId: string; confessionDate: string }[] = [];
        const audits: { action: string; memberId: string; createdAt: Date }[] = [];

        let attempts = 0;
        while (members.length < options.count && attempts < options.count * 20) {
          attempts += 1;
          const name = `${random.pick(FIRST_NAMES)} ${random.pick(FATHER_NAMES)} ${random.pick(FAMILY_NAMES)}`;
          const nameNormalized = normalizeName(name);
          if (takenNames.has(nameNormalized)) continue;
          takenNames.add(nameNormalized);

          let phone: string | null = null;
          if (!random.chance(0.06)) {
            const prefix = random.pick(["010", "011", "012", "015"]);
            for (let tries = 0; tries < 50; tries += 1) {
              const candidate = `${prefix}${String(random.int(0, 99999999)).padStart(8, "0")}`;
              if (!takenPhones.has(candidate)) {
                takenPhones.add(candidate);
                phone = candidate;
                break;
              }
            }
          }

          const customInterval = random.chance(0.25)
            ? random.pick([14, 21, 45, 60, 90, 120])
            : null;
          const interval = customInterval ?? defaultInterval;

          // Days since the last confession. A third are well past their limit,
          // some are close to it, the rest are comfortably up to date.
          const bucket = random.next();
          let daysSince: number | null;
          if (bucket < 0.08) daysSince = null; // never recorded
          else if (bucket < 0.38) daysSince = interval + random.int(1, 330);
          else if (bucket < 0.5) daysSince = Math.max(0, interval - random.int(0, 6));
          else daysSince = random.int(0, Math.max(0, interval - 8));

          const id = `cdemo${String(members.length + 1).padStart(5, "0")}${random.int(100000, 999999)}`;
          const lastConfessionDate = daysSince === null ? null : addDays(today, -daysSince);

          if (lastConfessionDate) {
            records.push({ memberId: id, confessionDate: lastConfessionDate });
            // Earlier history, so the timeline has more than one entry.
            let earlier = lastConfessionDate;
            for (let step = random.int(0, 5); step > 0; step -= 1) {
              earlier = addDays(earlier, -random.int(Math.max(7, interval - 10), interval + 60));
              records.push({ memberId: id, confessionDate: earlier });
            }
          }

          const overdue = daysSince !== null && daysSince > interval;
          let reminderSentAt: Date | null = null;
          if (overdue && random.chance(0.4)) {
            const reminders = random.int(1, 3);
            for (let index = 0; index < reminders; index += 1) {
              const when = new Date(Date.now() - random.int(1, 30) * 86_400_000 - index * 3_600_000);
              audits.push({ action: AUDIT_ACTIONS.MEMBER_REMINDED, memberId: id, createdAt: when });
              if (!reminderSentAt || when > reminderSentAt) reminderSentAt = when;
            }
          }

          let extendedUntil: string | null = null;
          if (random.chance(0.08)) {
            const future = random.chance(0.6);
            extendedUntil = addDays(today, future ? random.int(2, 60) : -random.int(2, 90));
            audits.push({
              action: AUDIT_ACTIONS.MEMBER_EXTENDED,
              memberId: id,
              createdAt: new Date(Date.now() - random.int(1, 60) * 86_400_000),
            });
          }

          members.push({
            id,
            name,
            nameNormalized,
            phone,
            phoneNormalized: phone ? normalizePhone(phone) : null,
            lastConfessionDate,
            confessionIntervalDays: customInterval,
            administrativeNote: random.chance(0.15) ? random.pick(NOTES) : null,
            archivedAt: random.chance(0.05)
              ? new Date(Date.now() - random.int(1, 200) * 86_400_000)
              : null,
            reminderSentAt,
            extendedUntil,
            createdAt: new Date(Date.now() - random.int(1, 400) * 86_400_000),
          });
        }

        await tx.member.createMany({ data: members.map((member) => ({ ...member, tenantId })) });
        await tx.confessionRecord.createMany({
          data: records.map((record) => ({ ...record, tenantId, recordedById: user.id })),
          skipDuplicates: true,
        });
        await tx.auditLog.createMany({
          data: audits.map((audit) => ({ ...audit, tenantId, userId: user.id })),
        });

        process.stdout.write(
          `\n  Added ${members.length} people, ${records.length} confession records and ${audits.length} audit events.\n\n`,
        );
      },
      { timeout: 120_000, maxWait: 20_000 },
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`\n  ${error instanceof Error ? error.message : String(error)}\n\n`);
  process.exit(1);
});
