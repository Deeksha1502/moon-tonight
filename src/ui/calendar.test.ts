import { describe, expect, it } from "vitest";
import { shiftedMonth } from "./calendar";

describe("calendar range", () => {
  it("allows January 1900 to December 2100 and nothing outside", () => {
    expect(shiftedMonth(1900, 0, -1)).toBeNull();
    expect(shiftedMonth(1900, 0, 1)).toEqual({ year: 1900, month: 1 });
    expect(shiftedMonth(2100, 11, 1)).toBeNull();
    expect(shiftedMonth(2100, 11, -1)).toEqual({ year: 2100, month: 10 });
    expect(shiftedMonth(2100, 0, 11)).toEqual({ year: 2100, month: 11 });
  });

  it("wraps across year boundaries in both directions", () => {
    expect(shiftedMonth(2026, 11, 1)).toEqual({ year: 2027, month: 0 });
    expect(shiftedMonth(2026, 0, -1)).toEqual({ year: 2025, month: 11 });
    expect(shiftedMonth(1901, 0, -1)).toEqual({ year: 1900, month: 11 });
  });
});
