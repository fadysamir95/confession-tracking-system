import Link from "next/link";
import type { ReactNode } from "react";
import { BibleSearchForm } from "@/components/bible/bible-search-form";
import { PageHeader } from "@/components/ui/page-header";
import { normalizeArabic, searchWords, splitByMatches } from "@/lib/arabic-search";
import { fill, formatNumber } from "@/lib/i18n";
import { getRequestDictionary, getRequestLocale } from "@/lib/i18n-server";
import {
  getBook,
  isBibleAvailable,
  getChapter,
  listBooks,
  parseReference,
  searchBible,
  type BibleBook,
  type Testament,
} from "@/server/bible";

export async function generateMetadata() {
  const dict = await getRequestDictionary();
  return { title: dict.bible.title };
}

const PAGE_SIZE = 30;

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function positive(value: string, max: number): number | undefined {
  const number = Number(normalizeArabic(value));
  return Number.isInteger(number) && number >= 1 && number <= max ? number : undefined;
}

function link(params: Record<string, string | number | undefined>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") query.set(key, String(value));
  }
  const text = query.toString();
  return text ? `/bible?${text}` : "/bible";
}

function Highlighted({ text, words }: { text: string; words: string[] }): ReactNode {
  return splitByMatches(text, words).map((piece, index) =>
    piece.match ? <mark key={index}>{piece.text}</mark> : <span key={index}>{piece.text}</span>,
  );
}

function verseLabel(verse: number, verseEnd?: number): string {
  return verseEnd && verseEnd !== verse ? `${verse}–${verseEnd}` : String(verse);
}

/** The chapter that comes before or after, crossing into the next book if needed. */
function neighbour(book: BibleBook, chapter: number, step: 1 | -1) {
  const target = chapter + step;
  if (target >= 1 && target <= book.chapterCount) return { bookId: book.id, chapter: target };
  const all = listBooks();
  const other = all[all.findIndex((entry) => entry.id === book.id) + step];
  if (!other) return null;
  return { bookId: other.id, chapter: step === 1 ? 1 : other.chapterCount };
}

export default async function BiblePage({ searchParams }: PageProps) {
  const [params, locale, dict] = await Promise.all([
    searchParams,
    getRequestLocale(),
    getRequestDictionary(),
  ]);
  const t = dict.bible;

  if (!isBibleAvailable()) {
    return (
      <div className="content-container bible-page">
        <PageHeader eyebrow={t.eyebrow} title={t.title} description={t.body} />
        <p className="bible-empty">{t.unavailable}</p>
      </div>
    );
  }

  let testament = first(params.t) as Testament | "";
  if (testament !== "OT" && testament !== "NT") testament = "";
  let bookId = first(params.book);
  let query = first(params.q);
  let chapterText = first(params.chapter);
  let verseText = first(params.verse);

  // A typed reference ("يوحنا 3:16") opens that place directly, unless the
  // words are also a phrase that the text itself contains.
  const reference = query ? parseReference(query) : null;
  if (reference && !searchBible({ query, limit: 1 }).total) {
    bookId = reference.bookId;
    chapterText = String(reference.chapter);
    verseText = reference.verse ? String(reference.verse) : "";
    query = "";
  }

  const book = getBook(bookId);
  if (!book) bookId = "";
  const chapterNumber = book ? positive(chapterText, book.chapterCount) : undefined;
  const verseNumber = chapterNumber ? positive(verseText, 176) : undefined;
  const page = positive(first(params.page), 10_000) ?? 1;
  const effectiveTestament = book ? book.testament : testament;

  const books = listBooks().map(({ id, nameAr, testament: kind, canon, chapterCount }) => ({
    id,
    nameAr,
    testament: kind,
    canon,
    chapterCount,
  }));

  const searching = query.length > 0;
  const reading = !searching && book !== null;

  const found = searching
    ? searchBible({
        query,
        testament: effectiveTestament || undefined,
        bookId: book?.id,
        chapter: chapterNumber,
        offset: (page - 1) * PAGE_SIZE,
        limit: PAGE_SIZE,
      })
    : null;
  const words = searching ? searchWords(query) : [];

  const readChapter = reading ? (chapterNumber ?? 1) : 0;
  const verses = reading ? getChapter(book!.id, readChapter) : null;
  const previous = reading ? neighbour(book!, readChapter, -1) : null;
  const following = reading ? neighbour(book!, readChapter, 1) : null;

  const filters = {
    t: testament || undefined,
    book: book?.id,
    chapter: chapterNumber,
    q: query || undefined,
  };

  return (
    <div className="content-container bible-page">
      <PageHeader eyebrow={t.eyebrow} title={t.title} description={t.body} />

      <BibleSearchForm
        key={`${effectiveTestament}|${bookId}|${chapterNumber ?? ""}|${verseNumber ?? ""}|${query}`}
        books={books}
        dict={dict}
        initial={{
          testament: effectiveTestament,
          book: bookId,
          chapter: chapterNumber ? String(chapterNumber) : "",
          verse: verseNumber ? String(verseNumber) : "",
          query,
        }}
      />

      {found ? (
        <section className="bible-results" aria-live="polite">
          <p className="bible-results__count">
            {fill(t.resultsCount, { count: formatNumber(found.total, locale) })}
            {found.total > PAGE_SIZE ? (
              <span>
                {" · "}
                {fill(t.resultsRange, {
                  from: formatNumber((page - 1) * PAGE_SIZE + 1, locale),
                  to: formatNumber(Math.min(page * PAGE_SIZE, found.total), locale),
                  total: formatNumber(found.total, locale),
                })}
              </span>
            ) : null}
          </p>

          {found.hits.length ? (
            <ol className="bible-hits">
              {found.hits.map((hit) => {
                const hitBook = getBook(hit.bookId)!;
                return (
                  <li key={`${hit.bookId}-${hit.chapter}-${hit.verse}`}>
                    <Link
                      className="bible-hits__ref"
                      href={`${link({ book: hit.bookId, chapter: hit.chapter, verse: hit.verse })}#v${hit.verse}`}
                      title={t.openChapter}
                    >
                      {fill(t.verseRef, {
                        book: hitBook.nameAr,
                        chapter: hit.chapter,
                        verse: verseLabel(hit.verse, hit.verseEnd),
                      })}
                    </Link>
                    <p lang="ar" dir="rtl">
                      <Highlighted text={hit.text} words={words} />
                    </p>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="bible-empty">{t.noResults}</p>
          )}

          {found.total > PAGE_SIZE ? (
            <nav className="bible-pager">
              {page > 1 ? (
                <Link className="button button--secondary" href={link({ ...filters, page: page - 1 })}>
                  {t.previousPage}
                </Link>
              ) : (
                <span />
              )}
              {page * PAGE_SIZE < found.total ? (
                <Link className="button button--secondary" href={link({ ...filters, page: page + 1 })}>
                  {t.nextPage}
                </Link>
              ) : null}
            </nav>
          ) : null}
        </section>
      ) : null}

      {reading && book ? (
        <section className="bible-chapter">
          <header>
            <h2>{fill(t.chapterTitle, { book: book.nameAr, chapter: readChapter })}</h2>
          </header>
          {verses ? (
            <div className="bible-text" lang="ar" dir="rtl">
              {verses.map((entry) => (
                <p
                  key={entry.verse}
                  id={`v${entry.verse}`}
                  className={entry.verse === verseNumber ? "is-target" : undefined}
                >
                  <sup>{verseLabel(entry.verse, entry.verseEnd)}</sup> {entry.text}
                </p>
              ))}
            </div>
          ) : (
            <p className="bible-empty">{t.chapterMissing}</p>
          )}
          <nav className="bible-pager">
            {previous ? (
              <Link className="button button--secondary" href={link({ book: previous.bookId, chapter: previous.chapter })}>
                {t.previousChapter}
              </Link>
            ) : (
              <span />
            )}
            {following ? (
              <Link className="button button--secondary" href={link({ book: following.bookId, chapter: following.chapter })}>
                {t.nextChapter}
              </Link>
            ) : null}
          </nav>
        </section>
      ) : null}

      {!found && !reading ? <p className="bible-empty">{t.startHint}</p> : null}
      <p className="bible-source">{t.source}</p>
    </div>
  );
}
