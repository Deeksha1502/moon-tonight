import { describe, expect, it } from "vitest";
import type { ViewState } from "../state";
import { istDate } from "../time";
import { describeView, keyStep, offsetHours } from "./slider";

const today = istDate(2026, 11, 6, 11, 0);
const fixed = (time: Date, anchor = time): ViewState => ({ time, anchor, live: false });

describe("slider label", () => {
  it("says Now when live", () => {
    const s: ViewState = { time: today, anchor: today, live: true };
    expect(describeView(s, today)).toEqual({ label: "Now · drag to time-travel", spoken: "Now, 11:00 am IST" });
  });

  it("says Viewing with weekday, date and IST time otherwise", () => {
    const d = istDate(2026, 10, 24, 20);
    expect(describeView(fixed(d), today)).toEqual({
      label: "Viewing Tue 24 Nov, 8:00 pm IST",
      spoken: "Tuesday 24 November, 8:00 pm IST",
    });
  });

  it("adds the year only when it isn't the current one", () => {
    const d = istDate(2051, 2, 3, 9, 30);
    expect(describeView(fixed(d), today).label).toBe("Viewing Fri 3 Mar 2051, 9:30 am IST");
    expect(describeView(fixed(d), today).spoken).toBe("Friday 3 March 2051, 9:30 am IST");
  });

  it("uses the IST date even when UTC is still the day before", () => {
    const d = istDate(2026, 11, 1, 2, 0); // 2 am IST on 1 Dec is still 30 Nov in UTC
    expect(describeView(fixed(d), today).label).toBe("Viewing Tue 1 Dec, 2:00 am IST");
  });
});

describe("slider value and keys", () => {
  it("is the whole hours from the anchor", () => {
    const a = istDate(2026, 10, 24, 20);
    expect(offsetHours(fixed(new Date(a.getTime() + 5 * 3600000), a))).toBe(5);
    expect(offsetHours(fixed(new Date(a.getTime() - 48 * 3600000), a))).toBe(-48);
    expect(offsetHours(fixed(a, a))).toBe(0);
  });

  it("maps arrows to 1 hour and Page Up/Down to 1 day", () => {
    expect(keyStep("ArrowRight")).toBe(1);
    expect(keyStep("ArrowUp")).toBe(1);
    expect(keyStep("ArrowLeft")).toBe(-1);
    expect(keyStep("ArrowDown")).toBe(-1);
    expect(keyStep("PageUp")).toBe(24);
    expect(keyStep("PageDown")).toBe(-24);
    expect(keyStep("Home")).toBeNull(); // handled separately (back to the anchor)
    expect(keyStep("Tab")).toBeNull();
  });
});
