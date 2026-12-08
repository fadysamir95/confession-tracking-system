"use client";

import { useEffect, useRef, type RefObject } from "react";
import { scrollIntoView } from "@/lib/scroll";

/**
 * Brings the top of a paged table back into view when the page changes.
 *
 * With fifty rows a page, pressing "next" at the bottom would otherwise leave
 * the reader looking at the end of the new page. The table's own scroll box is
 * reset as well, since it scrolls independently of the window. Nothing happens
 * on the first render, only when the page actually changes.
 */
export function useScrollToTopOnPage(
  page: number,
  sectionRef: RefObject<HTMLElement | null>,
) {
  const previous = useRef(page);

  useEffect(() => {
    if (previous.current === page) return;
    previous.current = page;
    sectionRef.current
      ?.querySelectorAll<HTMLElement>(".members-table-wrap")
      .forEach((box) => {
        box.scrollTop = 0;
      });
    scrollIntoView(sectionRef.current);
  }, [page, sectionRef]);
}
