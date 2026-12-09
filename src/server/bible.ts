import "server-only";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { normalizeArabic, searchWords } from "@/lib/arabic-search";

export type Testament = "OT" | "NT";

export interface BibleBook {
  id: string;
  order: number;
  nameAr: string;
  nameEn: string;
  testament: Testament;
  /** `proto`: the 66 books; `deutero`: the deuterocanonical books. */
  canon: "proto" | "deutero";
  chapterCount: number;
}

export interface BibleVerse {
  /** First verse number this entry covers. */
  verse: number;
  /** Set when one entry covers two verses (for example Sirach 29:15-16). */
  verseEnd?: number;
  text: string;
}

interface StoredBook extends Omit<BibleBook, "chapterCount" | "order"> {
  chapters: Array<Array<[number, string, number?]>>;
}

interface BookEntry {
  book: BibleBook;
  chapters: StoredBook["chapters"];
  /** The searchable copy, built the first time a search needs this book. */
  plain: string[][] | null;
}

interface LoadedBible {
  books: BibleBook[];
  byId: Map<string, BookEntry>;
}

let cache: LoadedBible | null = null;

const BIBLE_FILE = () => join(process.cwd(), "data", "bible.json");

/** False where the text file has not been put (it is not part of the repository). */
export function isBibleAvailable(): boolean {
  return cache !== null || existsSync(BIBLE_FILE());
}

/**
 * Reads the Bible once per server process. The file is large, so it is read from
 * disk rather than bundled. Reading a chapter needs nothing more; the
 * diacritic-free copy used for searching costs several times more than reading
 * the file, so it is built later, book by book, by whichever search needs it.
 */
function load(): LoadedBible {
  if (cache) return cache;
  const raw = JSON.parse(
    readFileSync(BIBLE_FILE(), "utf8"),
  ) as { books: StoredBook[] };

  const books: BibleBook[] = [];
  const byId: LoadedBible["byId"] = new Map();
  raw.books.forEach((stored, index) => {
    const book: BibleBook = {
      id: stored.id,
      order: index + 1,
      nameAr: stored.nameAr,
      nameEn: stored.nameEn,
      testament: stored.testament,
      canon: stored.canon,
      chapterCount: stored.chapters.length,
    };
    books.push(book);
    byId.set(book.id, {
      book,
      chapters: stored.chapters,
      plain: null,
    });
  });
  cache = { books, byId };
  return cache;
}

/** The searchable copy of one book: the same folding that is applied to a query. */
function plainOf(entry: BookEntry): string[][] {
  entry.plain ??= entry.chapters.map((chapter) => chapter.map((verse) => normalizeArabic(verse[1])));
  return entry.plain;
}

/**
 * Reads the file and builds every book's searchable copy now, so the first person
 * to read or search does not wait for it. Called once, after the server starts.
 */
export function warmBible(): void {
  if (!isBibleAvailable()) return;
  const { byId } = load();
  for (const entry of byId.values()) plainOf(entry);
}

export function listBooks(testament?: Testament): BibleBook[] {
  const { books } = load();
  return testament ? books.filter((book) => book.testament === testament) : books;
}

export function getBook(id: string): BibleBook | null {
  return load().byId.get(id)?.book ?? null;
}

export function getChapter(bookId: string, chapter: number): BibleVerse[] | null {
  const entry = load().byId.get(bookId);
  const verses = entry?.chapters[chapter - 1];
  if (!verses) return null;
  return verses.map(([verse, text, verseEnd]) => ({
    verse,
    text,
    ...(verseEnd ? { verseEnd } : {}),
  }));
}

export interface SearchHit {
  bookId: string;
  chapter: number;
  verse: number;
  verseEnd?: number;
  text: string;
}

export interface SearchOptions {
  testament?: Testament;
  bookId?: string;
  chapter?: number;
  /** Words to find; every one has to be in the verse. */
  query: string;
  offset?: number;
  limit?: number;
}

/**
 * Verses containing every word of the query, inside the chosen testament, book
 * or chapter, in Bible order. `total` counts all the matches; `hits` is the
 * requested page of them.
 */
export function searchBible(options: SearchOptions): { total: number; hits: SearchHit[] } {
  const words = searchWords(options.query);
  if (!words.length) return { total: 0, hits: [] };

  const { books, byId } = load();
  const offset = options.offset ?? 0;
  const limit = options.limit ?? 50;
  const hits: SearchHit[] = [];
  let total = 0;

  for (const book of books) {
    if (options.testament && book.testament !== options.testament) continue;
    if (options.bookId && book.id !== options.bookId) continue;
    const entry = byId.get(book.id)!;
    plainOf(entry).forEach((chapterPlain, chapterIndex) => {
      if (options.chapter && chapterIndex + 1 !== options.chapter) return;
      chapterPlain.forEach((plain, verseIndex) => {
        if (!words.every((word) => plain.includes(word))) return;
        if (total >= offset && hits.length < limit) {
          const [verse, text, verseEnd] = entry.chapters[chapterIndex][verseIndex];
          hits.push({
            bookId: book.id,
            chapter: chapterIndex + 1,
            verse,
            text,
            ...(verseEnd ? { verseEnd } : {}),
          });
        }
        total += 1;
      });
    });
  }
  return { total, hits };
}

/** Common singular or short forms that are not a prefix of the book name. */
const SINGULAR_NAMES: Record<string, string> = { مزمور: "مزامير", امثال: "امثال", نشيد: "نشيد" };

/**
 * Reads a typed reference such as "يوحنا 3:16", "يوحنا 3 16" or "مزمور 23".
 * The book is matched on its normalised name, ignoring the word "سفر" or
 * "إنجيل" in front of it, and a number of an unambiguous prefix is enough.
 */
export function parseReference(
  input: string,
): { bookId: string; chapter: number; verse?: number } | null {
  const match = normalizeArabic(input).match(/^(.+?)\s+(\d{1,3})(?:\s*[:.\s]\s*(\d{1,3}))?$/);
  if (!match) return null;
  const [, name, chapterText, verseText] = match;
  const typed = name.replace(/^(سفر|انجيل|رساله)\s+/, "").trim();
  const wanted = SINGULAR_NAMES[typed] ?? typed;
  if (wanted.length < 2) return null;

  const candidates = load().books.filter((book) => {
    const full = normalizeArabic(book.nameAr);
    const short = full.replace(/^(سفر|انجيل|رساله)\s+/, "");
    return short === wanted || short.startsWith(wanted) || full.includes(wanted);
  });
  // Exact short names win over prefix matches, so "يوحنا" does not hesitate
  // between the Gospel and the three letters when it means the Gospel.
  const exact = candidates.filter(
    (book) => normalizeArabic(book.nameAr).replace(/^(سفر|انجيل|رساله)\s+/, "") === wanted,
  );
  const book = exact[0] ?? (candidates.length === 1 ? candidates[0] : candidates[0]);
  if (!book) return null;

  const chapter = Number(chapterText);
  if (chapter < 1 || chapter > book.chapterCount) return null;
  return { bookId: book.id, chapter, ...(verseText ? { verse: Number(verseText) } : {}) };
}
