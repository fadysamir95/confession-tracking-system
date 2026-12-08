"use client";

import type { Dictionary } from "@/lib/dictionaries/en";
import { formatNumber, type Locale } from "@/lib/i18n";

/** How many rows a table may show at once. The most is 50, which is also the default. */
export const PAGE_SIZES = [10, 20, 30, 50] as const;
export const DEFAULT_PAGE_SIZE = 50;

/** The "rows per page" choice shown beside a table's pager. */
export function PageSizeSelect({
  value,
  onChange,
  locale,
  dict,
}: {
  value: number;
  onChange: (size: number) => void;
  locale: Locale;
  dict: Dictionary;
}) {
  return (
    <label className="page-size">
      <span>{dict.common.rowsPerPage}</span>
      <select value={value} onChange={(event) => onChange(Number(event.target.value))}>
        {PAGE_SIZES.map((size) => (
          <option key={size} value={size}>
            {formatNumber(size, locale)}
          </option>
        ))}
      </select>
    </label>
  );
}
