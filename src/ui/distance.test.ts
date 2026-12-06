import { describe, expect, it } from "vitest";
import * as Astronomy from "astronomy-engine";
import { phasesBetween } from "../astro/phases";
import { classifyDistance, distanceLine, formatKm, fullMoonSize, sizeComparison } from "./distance";

const KM_PER_AU = 149597870.7;

describe("Supermoon and Micromoon labels", () => {
  it("use < 360,000 km and > 405,000 km, with the edges themselves counting as ordinary", () => {
    expect(classifyDistance(359999)).toBe("super");
    expect(classifyDistance(360000)).toBeNull();
    expect(classifyDistance(384400)).toBeNull();
    expect(classifyDistance(405000)).toBeNull();
    expect(classifyDistance(405001)).toBe("micro");
  });

  it("match the reference distance at the reference full moon, for every full moon 2026–2027", () => {
    const full = phasesBetween(new Date("2026-01-01T00:00:00Z"), new Date("2028-01-01T00:00:00Z")).filter((e) => e.kind === "full");
    expect(full.length).toBeGreaterThanOrEqual(24);
    let supers = 0, micros = 0, closestToEdge = Infinity;
    for (const e of full) {
      const ref = Astronomy.SearchMoonPhase(180, new Date(e.date.getTime() - 2 * 86400000), 5)!;
      const refKm = Astronomy.GeoMoon(ref.date).Length() * KM_PER_AU;
      closestToEdge = Math.min(closestToEdge, Math.abs(refKm - 360000), Math.abs(refKm - 405000));
      const expected = classifyDistance(refKm);
      expect(fullMoonSize(e.date), `full moon ${e.date.toISOString()} at ${Math.round(refKm)} km`).toBe(expected);
      if (expected === "super") supers++;
      if (expected === "micro") micros++;
    }
    // Both kinds really occur in these two years, so this isn't passing by labelling nothing.
    expect(supers).toBeGreaterThan(0);
    expect(micros).toBeGreaterThan(0);
    // Our distance is good to about 20 km (see position.test.ts). Every full moon here is more than twice
    // that from a threshold, so the labels can't flip on maths error. (Closest: 17 Aug 2027, 69 km.)
    expect(closestToEdge).toBeGreaterThan(40);
  });
});

describe("distance text", () => {
  it("groups digits the international way", () => {
    expect(formatKm(362145.4)).toBe("362,145 km");
    expect(formatKm(405000)).toBe("405,000 km");
  });

  it("compares apparent size with the average (size goes as 1 / distance)", () => {
    expect(sizeComparison(362145)).toBe("looks 6% larger than average");
    expect(sizeComparison(405000)).toBe("looks 5% smaller than average");
    expect(sizeComparison(384400)).toBe("looks about average size");
    expect(sizeComparison(383000)).toBe("looks about average size");
  });

  it("builds the full line", () => {
    expect(distanceLine(362145)).toBe("<b>362,145 km</b> away · looks 6% larger than average");
  });
});
