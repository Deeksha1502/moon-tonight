import { describe, expect, it } from "vitest";
import * as Astronomy from "astronomy-engine";
import { moonPosition } from "./position";

const HOUR = 3600000;
const KM_PER_AU = 149597870.7;

describe("moon distance", () => {
  it("matches the reference within 500 km, hourly through 2026–2027", () => {
    let worst = 0;
    for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2028, 0, 1); t += HOUR) {
      const d = new Date(t);
      const ref = Astronomy.GeoMoon(d).Length() * KM_PER_AU;
      worst = Math.max(worst, Math.abs(moonPosition(d).distance - ref));
    }
    expect(worst).toBeLessThan(500);
  });
});

describe("moon direction among the stars", () => {
  it("matches the reference right ascension and declination within 0.05°, every 6 hours through 2026–2027", () => {
    let worst = 0;
    for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2028, 0, 1); t += 6 * HOUR) {
      const d = new Date(t);
      // Geocentric, in the equator-and-equinox of date: same frame as our result.
      const v = Astronomy.GeoMoon(d);
      const eq = Astronomy.EquatorFromVector(Astronomy.RotateVector(Astronomy.Rotation_EQJ_EQD(d), v));
      const pos = moonPosition(d);
      const dra = Math.abs(((pos.ra - eq.ra * 15 + 540) % 360) - 180);
      worst = Math.max(worst, dra * Math.cos((eq.dec * Math.PI) / 180), Math.abs(pos.dec - eq.dec));
    }
    expect(worst).toBeLessThan(0.05);
  });
});
