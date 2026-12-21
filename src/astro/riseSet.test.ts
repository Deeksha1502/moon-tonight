import { describe, expect, it } from "vitest";
import * as Astronomy from "astronomy-engine";
import { LOCATION } from "../location";
import { istDate } from "../time";
import { moonRiseSet, nextMoonrise } from "./riseSet";

const observer = new Astronomy.Observer(LOCATION.lat, LOCATION.lon, 0);
const DAY = 86400000;
const TOLERANCE_S = 120;

/** The reference's first rise or set within [start, start + 1 day), or null. */
function reference(direction: 1 | -1, start: Date): Date | null {
  const t = Astronomy.SearchRiseSet(Astronomy.Body.Moon, observer, direction, start, 1);
  return t && t.date.getTime() < start.getTime() + DAY ? t.date : null;
}

describe("moonrise and moonset", () => {
  it("match the reference within 2 minutes for every day of 2026, with the same no-rise/no-set days", () => {
    let worst = 0, noRise = 0, noSet = 0;
    const mismatches: string[] = [];
    for (let day = 0; day < 365; day++) {
      const start = istDate(2026, 0, 1 + day);
      const mine = moonRiseSet(start);
      for (const [name, got, ref] of [
        ["rise", mine.rise, reference(+1, start)],
        ["set", mine.set, reference(-1, start)],
      ] as const) {
        if (!got && !ref) { name === "rise" ? noRise++ : noSet++; continue; }
        if (got && ref) { worst = Math.max(worst, Math.abs(got.getTime() - ref.getTime()) / 1000); continue; }
        // One side found it and the other didn't: only acceptable if it falls within 2 min of midnight.
        const t = (got ?? ref)!.getTime();
        const edge = Math.min(Math.abs(t - start.getTime()), Math.abs(start.getTime() + DAY - t)) / 1000;
        if (edge > TOLERANCE_S) mismatches.push(`${start.toISOString()} ${name}`);
      }
    }
    expect(mismatches).toEqual([]);
    expect(worst).toBeLessThan(TOLERANCE_S);
    // The moon is up about 50 minutes later each day, so a few days a year have no rise and no set.
    expect(noRise).toBeGreaterThan(0);
    expect(noSet).toBeGreaterThan(0);
  });

  it("lists events in time order", () => {
    for (let day = 0; day < 60; day++) {
      const { events } = moonRiseSet(istDate(2026, 5, 1 + day));
      const times = events.map((e) => e.time.getTime());
      expect(times).toEqual([...times].sort((a, b) => a - b));
    }
  });
});

describe("next moonrise", () => {
  it("finds the reference moonrise from any time of day", () => {
    for (let h = 0; h < 24 * 20; h += 5) {
      const from = new Date(Date.UTC(2026, 10, 1) + h * 3600000);
      const ref = Astronomy.SearchRiseSet(Astronomy.Body.Moon, observer, +1, from, 2);
      const got = nextMoonrise(from);
      expect(got).not.toBeNull();
      expect(Math.abs(got!.getTime() - ref!.date.getTime()) / 1000).toBeLessThan(TOLERANCE_S);
    }
  });
});
