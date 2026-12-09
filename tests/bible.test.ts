import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { normalizeArabic, splitByMatches } from "@/lib/arabic-search";
import { getBook, getChapter, listBooks, parseReference, searchBible } from "@/server/bible";

describe("Arabic search folding", () => {
  it("drops diacritics and unifies letter variants", () => {
    expect(normalizeArabic("الأَبَدِيَّةُ")).toBe("الابديه");
    expect(normalizeArabic("لأَنَّهُ")).toBe(normalizeArabic("لانه"));
    expect(normalizeArabic("١٦")).toBe("16");
  });

  it("marks matches in the vocalized text", () => {
    const pieces = splitByMatches("أَحَبَّ اللهُ الْعَالَمَ", ["الله"]);
    expect(pieces.filter((piece) => piece.match).map((piece) => piece.text)).toEqual(["اللهُ"]);
  });
});

// The text file is not in the repository, so these run only where it has been put.
const hasText = existsSync(join(process.cwd(), "data", "bible.json"));
const describeText = hasText ? describe : describe.skip;

describeText("the Bible text", () => {
  it("has the 73 books of the Coptic canon, 46 in the Old Testament", () => {
    expect(listBooks()).toHaveLength(73);
    expect(listBooks("OT")).toHaveLength(46);
    expect(listBooks("NT")).toHaveLength(27);
    expect(getBook("JHN")?.chapterCount).toBe(21);
  });

  it("reads a chapter and a verse", () => {
    const chapter = getChapter("JHN", 3)!;
    expect(chapter).toHaveLength(36);
    expect(chapter[15].verse).toBe(16);
    expect(normalizeArabic(chapter[15].text)).toContain("هكذا احب الله العالم");
    expect(getChapter("JHN", 99)).toBeNull();
  });
});

describeText("searching", () => {
  it("finds a verse by words, however they are written", () => {
    const { total, hits } = searchBible({ query: "هكذا أحب الله العالم" });
    expect(total).toBeGreaterThanOrEqual(1);
    expect(hits.some((hit) => hit.bookId === "JHN" && hit.chapter === 3 && hit.verse === 16)).toBe(true);
  });

  it("stays inside the testament, book or chapter asked for", () => {
    const ot = searchBible({ query: "الرب", testament: "OT", limit: 5 });
    expect(ot.hits.every((hit) => getBook(hit.bookId)!.testament === "OT")).toBe(true);

    const inChapter = searchBible({ query: "الله", bookId: "JHN", chapter: 3, limit: 100 });
    expect(inChapter.hits.length).toBeGreaterThan(0);
    expect(inChapter.hits.every((hit) => hit.bookId === "JHN" && hit.chapter === 3)).toBe(true);
  });

  it("pages through the matches in Bible order", () => {
    const first = searchBible({ query: "الله", limit: 3 });
    const second = searchBible({ query: "الله", limit: 3, offset: 3 });
    expect(first.total).toBe(second.total);
    expect(first.hits[0].bookId).toBe("GEN");
    expect(second.hits[0]).not.toEqual(first.hits[0]);
  });

  it("returns nothing for an empty query", () => {
    expect(searchBible({ query: "   " })).toEqual({ total: 0, hits: [] });
  });
});

describeText("typed references", () => {
  it("reads book, chapter and verse", () => {
    expect(parseReference("يوحنا 3:16")).toEqual({ bookId: "JHN", chapter: 3, verse: 16 });
    expect(parseReference("إنجيل يوحنا 3 16")).toEqual({ bookId: "JHN", chapter: 3, verse: 16 });
    expect(parseReference("تكوين 1")).toEqual({ bookId: "GEN", chapter: 1 });
    expect(parseReference("مزمور 23")).toEqual({ bookId: "PSA", chapter: 23 });
  });

  it("refuses what is not a reference", () => {
    expect(parseReference("محبة")).toBeNull();
    expect(parseReference("يوحنا 99")).toBeNull();
  });
});

describeText("warming up", () => {
  it("builds the search copy ahead of time without changing what a search finds", async () => {
    const { warmBible } = await import("@/server/bible");
    const before = searchBible({ query: "هكذا أحب الله العالم", limit: 5 });
    warmBible();
    expect(searchBible({ query: "هكذا أحب الله العالم", limit: 5 })).toEqual(before);
  });
});
