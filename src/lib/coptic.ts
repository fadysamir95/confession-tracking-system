/**
 * The Coptic (Alexandrian) calendar, and the occasions of the Coptic Orthodox
 * Church that fall on a given day.
 *
 * The calendar has twelve months of thirty days and a short thirteenth month of
 * five days (six in a leap year). Its leap years fall on the Julian rule, so a
 * date's relation to the Gregorian one is steady for 1900–2099: 1 Thout is
 * 11 September (12 September in the year before a Gregorian leap year).
 *
 * Feasts and fasts that follow the Coptic date are listed by it. The moveable
 * ones count from Easter, which the Coptic Church calculates by the Julian
 * reckoning, shifted here to the Gregorian calendar by the 13-day gap that holds
 * for 1900–2099. Everything works on `YYYY-MM-DD` strings in UTC, like the rest
 * of the dates in this application, so no time zone can move a day.
 */

const DAY_MS = 86_400_000;
/** Rata Die of 1970-01-01, the anchor between a JS timestamp and the RD count. */
const RD_OF_EPOCH = 719_163;
/** Rata Die of the first day of the Coptic era (29 August 284, Julian). */
const COPTIC_EPOCH_RD = 103_605;

function toRataDie(iso: string): number {
  const [year, month, day] = iso.split("-").map(Number);
  return Math.floor(Date.UTC(year, month - 1, day) / DAY_MS) + RD_OF_EPOCH;
}

function fromUtc(year: number, month: number, day: number): string {
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.toISOString().slice(0, 10);
}

function copticToRataDie(year: number, month: number, day: number): number {
  return (
    COPTIC_EPOCH_RD - 1 + 365 * (year - 1) + Math.floor(year / 4) + 30 * (month - 1) + day
  );
}

export interface CopticDate {
  year: number;
  /** 1 (Thout) to 13 (Nasie). */
  month: number;
  day: number;
}

export function toCopticDate(iso: string): CopticDate {
  const rd = toRataDie(iso);
  const year = Math.floor((4 * (rd - COPTIC_EPOCH_RD) + 1463) / 1461);
  const month = 1 + Math.floor((rd - copticToRataDie(year, 1, 1)) / 30);
  const day = rd + 1 - copticToRataDie(year, month, 1);
  return { year, month, day };
}

/**
 * Easter by the Coptic (Julian) reckoning, as a Gregorian date. Meeus's Julian
 * algorithm, plus the 13 days between the two calendars for 1900–2099.
 */
export function copticEaster(year: number): string {
  const a = year % 4;
  const b = year % 7;
  const c = year % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31);
  const day = ((d + e + 114) % 31) + 1;
  return fromUtc(year, month, day + 13);
}

export const COPTIC_OCCASION_IDS = [
  // Feasts by date
  "nayrouz",
  "crossFeast",
  "michael",
  "nativity",
  "circumcision",
  "epiphany",
  "cana",
  "presentation",
  "annunciation",
  "crossFinding",
  "entryEgypt",
  "apostles",
  "transfiguration",
  "assumption",
  // Feasts that move with Easter
  "palmSunday",
  "holyThursday",
  "goodFriday",
  "holySaturday",
  "easter",
  "ascension",
  "pentecost",
  // Fasts
  "jonahFast",
  "greatLent",
  "apostlesFast",
  "nativityFast",
  "assumptionFast",
  "epiphanyEve",
] as const;

export type CopticOccasionId = (typeof COPTIC_OCCASION_IDS)[number];

export interface CopticOccasion {
  id: CopticOccasionId;
  kind: "feast" | "fast";
}

/** Feasts that fall on one Coptic date every year: [month, day]. */
const FIXED_FEASTS: Array<[CopticOccasionId, number, number]> = [
  ["nayrouz", 1, 1],
  ["crossFeast", 1, 17],
  ["michael", 3, 12],
  ["nativity", 4, 29],
  ["circumcision", 5, 6],
  ["epiphany", 5, 11],
  ["cana", 5, 13],
  ["presentation", 6, 8],
  ["crossFinding", 7, 10],
  ["annunciation", 7, 29],
  ["entryEgypt", 9, 24],
  ["michael", 10, 12],
  ["apostles", 11, 5],
  ["transfiguration", 12, 13],
  ["assumption", 12, 16],
];

/**
 * What the Coptic Church keeps on this day: feasts first, then fasts. A day can
 * carry several, such as the Friday of Great Lent or a feast inside a fast.
 */
export function copticOccasions(iso: string): CopticOccasion[] {
  const { month, day } = toCopticDate(iso);
  const year = Number(iso.slice(0, 4));
  const found: CopticOccasion[] = [];
  const feast = (id: CopticOccasionId) => {
    if (!found.some((entry) => entry.id === id)) found.push({ id, kind: "feast" });
  };
  const fast = (id: CopticOccasionId) => found.push({ id, kind: "fast" });

  for (const [id, feastMonth, feastDay] of FIXED_FEASTS) {
    if (month === feastMonth && day === feastDay) feast(id);
  }

  // Moveable feasts count from Easter. The one for the previous Gregorian year
  // is not needed: none of them reaches into the next January.
  const easter = copticEaster(year);
  const sinceEaster = toRataDie(iso) - toRataDie(easter);
  const moveable: Array<[number, CopticOccasionId]> = [
    [-7, "palmSunday"],
    [-3, "holyThursday"],
    [-2, "goodFriday"],
    [-1, "holySaturday"],
    [0, "easter"],
    [39, "ascension"],
    [49, "pentecost"],
  ];
  for (const [offset, id] of moveable) {
    if (sinceEaster === offset) feast(id);
  }

  // Fasts.
  if (sinceEaster >= -69 && sinceEaster <= -67) fast("jonahFast");
  if (sinceEaster >= -55 && sinceEaster <= -1) fast("greatLent");
  if (sinceEaster > 49 && (month === 9 || month === 10 || (month === 11 && day <= 4))) {
    fast("apostlesFast");
  }
  if ((month === 3 && day >= 15) || (month === 4 && day <= 28)) fast("nativityFast");
  if (month === 12 && day <= 15) fast("assumptionFast");
  if (month === 5 && day === 10) fast("epiphanyEve");

  return found;
}

/**
 * Wednesdays and Fridays are fast days all year, except the fifty days from
 * Easter to Pentecost, when the Church does not fast.
 */
export function isWeeklyFast(iso: string): boolean {
  const [year, month, day] = iso.split("-").map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  if (weekday !== 3 && weekday !== 5) return false;
  const sinceEaster = toRataDie(iso) - toRataDie(copticEaster(year));
  return sinceEaster < 0 || sinceEaster > 49;
}
