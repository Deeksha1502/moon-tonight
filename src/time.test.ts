import { describe, expect, it } from "vitest";
import { countdown, fmt, fmtTime, istDate, istKey } from "./time";

describe("IST is a fixed UTC+5:30", () => {
  it("formats the same offset in 1900, 1943 (wartime) and today", () => {
    for (const year of [1900, 1943, 2026, 2100]) {
      const d = istDate(year, 5, 15, 20, 0);
      expect(fmtTime(d), String(year)).toBe("8:00 pm");
      expect(istKey(d)).toBe(`${year}-06-15`);
    }
  });

  it("keeps day boundaries exact around IST midnight", () => {
    expect(istKey(istDate(1900, 0, 1, 0, 0))).toBe("1900-01-01");
    expect(istKey(new Date(istDate(1900, 0, 1, 0, 0).getTime() - 1000))).toBe("1899-12-31");
    expect(fmt(istDate(2026, 10, 24, 20), { weekday: "short", day: "numeric", month: "short" })).toContain("Tue");
  });
});

describe("countdown wording", () => {
  const ms = (days: number, hrs = 0, mins = 0) => ((days * 24 + hrs) * 60 + mins) * 60000;

  it("live says 'in …'", () => {
    expect(countdown(ms(3, 2))).toBe("in 3 days, 2 hrs");
    expect(countdown(ms(0, 5, 10))).toBe("in 5 hrs, 10 min");
    expect(countdown(ms(0, 0, 12))).toBe("in 12 min");
    expect(countdown(ms(1, 1))).toBe("in 1 day, 1 hr");
  });

  it("viewing another time says '… later'", () => {
    expect(countdown(ms(3, 2), false)).toBe("3 days, 2 hrs later");
    expect(countdown(ms(0, 5, 10), false)).toBe("5 hrs, 10 min later");
    expect(countdown(ms(0, 0, 12), false)).toBe("12 min later");
  });
});
