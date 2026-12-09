import { foldDigits } from "@/lib/text-fold";

/**
 * Folds Arabic text to the form used for searching: no diacritics or tatweel,
 * one shape for each family of letters, Latin digits, lower case. Applied to the
 * text and the query alike, so "الأَبَدِيَّةُ" is found by typing "الابدية".
 */
export function normalizeArabic(value: string): string {
  return foldDigits(value)
    .normalize("NFKD")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** The words of a query, normalised, without empties. */
export function searchWords(query: string): string[] {
  return normalizeArabic(query)
    .split(" ")
    .filter((word) => word.length > 0);
}

const DIACRITICS = "[\\u064B-\\u065F\\u0670\\u0640]*";

const LETTER_CLASSES: Record<string, string> = {
  ا: "[اأإآٱ]",
  ي: "[يىئ]",
  ه: "[هة]",
  و: "[وؤ]",
};

function escapeForRegex(char: string): string {
  return char.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * A pattern that finds `word` (already normalised) in the original, vocalized
 * text: each letter may be any of its variants and may carry diacritics.
 */
export function highlightPattern(word: string): RegExp {
  const body = Array.from(word)
    .map((char) => (LETTER_CLASSES[char] ?? escapeForRegex(char)) + DIACRITICS)
    .join("");
  return new RegExp(body, "gu");
}

/** Cuts `text` into pieces, marking the ones that match any of `words`. */
export function splitByMatches(
  text: string,
  words: string[],
): Array<{ text: string; match: boolean }> {
  if (!words.length) return [{ text, match: false }];

  const ranges: Array<[number, number]> = [];
  for (const word of words) {
    for (const found of text.matchAll(highlightPattern(word))) {
      if (found[0].length) ranges.push([found.index, found.index + found[0].length]);
    }
  }
  ranges.sort((a, b) => a[0] - b[0]);

  const merged: Array<[number, number]> = [];
  for (const range of ranges) {
    const last = merged[merged.length - 1];
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
    else merged.push([range[0], range[1]]);
  }

  const pieces: Array<{ text: string; match: boolean }> = [];
  let cursor = 0;
  for (const [start, end] of merged) {
    if (start > cursor) pieces.push({ text: text.slice(cursor, start), match: false });
    pieces.push({ text: text.slice(start, end), match: true });
    cursor = end;
  }
  if (cursor < text.length) pieces.push({ text: text.slice(cursor), match: false });
  return pieces;
}
