import { describe, expect, it } from "vitest";
import { nextOpenDay } from "@/lib/open-days";

describe("nearest open day", () => {
  it("is the next day when nothing is closed", () => {
    expect(nextOpenDay("2026-12-11", [], {})).toBe("2026-12-12");
  });

  it("skips weekdays that are closed as a rule", () => {
    // 2026-12-11 is a Friday; Saturday (6) and Sunday (0) are closed.
    expect(nextOpenDay("2026-12-11", [6, 0], {})).toBe("2026-12-14");
  });

  it("skips days an appointment stops, but not days with a plain appointment", () => {
    const days = {
      "2026-12-12": [{ blocksConfessions: true }],
      "2026-12-13": [{ blocksConfessions: false }],
    };
    expect(nextOpenDay("2026-12-11", [], days)).toBe("2026-12-13");
  });

  it("gives up when every day in the window is closed", () => {
    expect(nextOpenDay("2026-12-11", [0, 1, 2, 3, 4, 5, 6], {})).toBeNull();
  });
});
