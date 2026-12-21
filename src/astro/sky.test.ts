import { describe, expect, it } from "vitest";
import * as Astronomy from "astronomy-engine";
import { LOCATION } from "../location";
import { compassWord, moonSky, sunAltitude } from "./sky";

const HOUR = 3600000;
const observer = new Astronomy.Observer(LOCATION.lat, LOCATION.lon, 0);

/** Smallest difference between two compass bearings. */
const bearingGap = (a: number, b: number): number => Math.abs(((a - b + 540) % 360) - 180);

describe("moon azimuth and altitude", () => {
  // We apply refraction only when the moon's true altitude is above -1° (as specified). Further down
  // the reference scales its refraction by depth, which isn't physical and nobody looks at the moon
  // there, so the refracted altitude is only compared where our rule applies.
  // The geometric altitude (no air bending) is compared at every hour.
  it("match the reference within 0.5°, hourly through 2026–2027", () => {
    let worstGeo = 0, worstUp = 0, worstAz = 0, compared = 0;
    for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2028, 0, 1); t += HOUR) {
      const d = new Date(t);
      const eq = Astronomy.Equator(Astronomy.Body.Moon, d, observer, true, true);
      const refAir = Astronomy.Horizon(d, observer, eq.ra, eq.dec, "normal");
      const refGeo = Astronomy.Horizon(d, observer, eq.ra, eq.dec, undefined);
      const mine = moonSky(d);
      worstGeo = Math.max(worstGeo, Math.abs(mine.geometricAltitude - refGeo.altitude));
      worstAz = Math.max(worstAz, bearingGap(mine.azimuth, refAir.azimuth));
      if (mine.geometricAltitude > -1) {
        compared++;
        worstUp = Math.max(worstUp, Math.abs(mine.altitude - refAir.altitude));
      }
    }
    expect(compared).toBeGreaterThan(7000);
    expect(worstGeo).toBeLessThan(0.5);
    expect(worstUp).toBeLessThan(0.5);
    expect(worstAz).toBeLessThan(0.5);
  });
});

describe("sun altitude", () => {
  it("matches the reference within 0.3°, hourly through 2026", () => {
    let worst = 0;
    for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2027, 0, 1); t += HOUR) {
      const d = new Date(t);
      const eq = Astronomy.Equator(Astronomy.Body.Sun, d, observer, true, true);
      const ref = Astronomy.Horizon(d, observer, eq.ra, eq.dec, undefined);
      worst = Math.max(worst, Math.abs(sunAltitude(d) - ref.altitude));
    }
    expect(worst).toBeLessThan(0.3);
  });
});

describe("compass words", () => {
  it.each([
    [0, "North"], [22.4, "North"], [22.5, "North-east"], [45, "North-east"], [359.9, "North"],
    [67.5, "East"], [180, "South"], [337.4, "North-west"], [337.5, "North"], [360, "North"],
  ])("%d° is %s", (deg, word) => {
    expect(compassWord(deg)).toBe(word);
  });
});
