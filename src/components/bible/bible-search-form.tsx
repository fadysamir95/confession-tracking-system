"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Dictionary } from "@/lib/dictionaries/en";

export interface BookOption {
  id: string;
  nameAr: string;
  testament: "OT" | "NT";
  canon: "proto" | "deutero";
  chapterCount: number;
}

interface Initial {
  testament: string;
  book: string;
  chapter: string;
  verse: string;
  query: string;
}

/**
 * A plain GET form, so a search or a chapter is a link that can be copied and
 * reopened. The script only narrows the lists: choosing a testament shortens the
 * books, and choosing a book gives its chapter numbers.
 */
export function BibleSearchForm({
  books,
  initial,
  dict,
}: {
  books: BookOption[];
  initial: Initial;
  dict: Dictionary;
}) {
  const t = dict.bible;
  const [testament, setTestament] = useState(initial.testament);
  const [book, setBook] = useState(initial.book);
  const [chapter, setChapter] = useState(initial.chapter);

  const visibleBooks = useMemo(
    () => (testament ? books.filter((entry) => entry.testament === testament) : books),
    [books, testament],
  );
  const selected = books.find((entry) => entry.id === book);

  function groups(list: BookOption[]) {
    const proto = list.filter((entry) => entry.canon === "proto");
    const deutero = list.filter((entry) => entry.canon === "deutero");
    return [
      { label: t.protocanon, list: proto },
      { label: t.deutero, list: deutero },
    ].filter((group) => group.list.length > 0);
  }

  return (
    <form method="get" action="/bible" className="bible-form">
      <label className="bible-form__query">
        <span>{t.searchLabel}</span>
        <input
          type="search"
          name="q"
          defaultValue={initial.query}
          placeholder={t.queryPlaceholder}
          autoComplete="off"
        />
      </label>

      <div className="bible-form__row">
        <label>
          <span>{t.testament}</span>
          <select
            name="t"
            value={testament}
            onChange={(event) => {
              const value = event.target.value;
              setTestament(value);
              if (selected && value && selected.testament !== value) {
                setBook("");
                setChapter("");
              }
            }}
          >
            <option value="">{t.allTestaments}</option>
            <option value="OT">{t.oldTestament}</option>
            <option value="NT">{t.newTestament}</option>
          </select>
        </label>

        <label>
          <span>{t.book}</span>
          <select
            name="book"
            value={book}
            onChange={(event) => {
              setBook(event.target.value);
              setChapter("");
            }}
          >
            <option value="">{t.allBooks}</option>
            {groups(visibleBooks).map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.list.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.nameAr}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        <label>
          <span>{t.chapter}</span>
          <select
            name="chapter"
            value={chapter}
            disabled={!selected}
            onChange={(event) => setChapter(event.target.value)}
          >
            <option value="">{t.allChapters}</option>
            {selected
              ? Array.from({ length: selected.chapterCount }, (_, index) => (
                  <option key={index + 1} value={index + 1}>
                    {index + 1}
                  </option>
                ))
              : null}
          </select>
        </label>

        <label>
          <span>{t.verse}</span>
          <input
            type="number"
            name="verse"
            min={1}
            max={176}
            inputMode="numeric"
            defaultValue={initial.verse}
            placeholder={t.verseAny}
            disabled={!chapter}
          />
        </label>
      </div>

      <div className="bible-form__actions">
        <button type="submit" className="button button--primary">
          {t.search}
        </button>
        <Link href="/bible" className="button button--secondary">
          {t.reset}
        </Link>
      </div>
    </form>
  );
}
