import { describe, expect, it } from "vitest";
import type { DayRiseSet } from "../astro/riseSet";
import { describeSky, type SkyInput } from "./sky";

const at = (h: number, m = 0) => new Date(Date.UTC(2026, 10, 24, h - 5, m - 30)); // h:m IST on 24 Nov 2026
const time = at(20);
const base: SkyInput = {
  sky: { azimuth: 128, altitude: 40, geometricAltitude: 39.5 },
  sunUp: false, nearNew: false,
  riseSet: { rise: at(14, 14), set: at(23, 40), events: [{ kind: "rise", time: at(14, 14) }, { kind: "set", time: at(23, 40) }] },
  nextRise: null, time, isToday: true,
};
const describe_ = (over: Partial<SkyInput>) => describeSky({ ...base, ...over });

describe("describeSky", () => {
  it("gives direction, height and azimuth", () => {
    const t = describe_({});
    expect(t.state).toBe("up");
    expect(t.headline).toBe("South-east · 40° up");
    expect(t.small).toBe("azimuth 128°");
    expect(t.notes).toEqual([]);
  });

  it("lists rise and set in time order", () => {
    expect(describe_({}).times).toBe("Rises 2:14 pm · Sets 11:40 pm");
    const setFirst = describe_({ riseSet: { rise: at(14, 14), set: at(1, 40), events: [{ kind: "set", time: at(1, 40) }, { kind: "rise", time: at(14, 14) }] } });
    expect(setFirst.times).toBe("Sets 1:40 am · Rises 2:14 pm");
  });

  it("says when there is no moonrise or moonset", () => {
    const noRise: DayRiseSet = { rise: null, set: at(1, 40), events: [{ kind: "set", time: at(1, 40) }] };
    expect(describe_({ riseSet: noRise }).times).toBe("Sets 1:40 am · No moonrise today");
    expect(describe_({ riseSet: noRise, isToday: false }).times).toBe("Sets 1:40 am · No moonrise that day");
    const noSet: DayRiseSet = { rise: at(14, 14), set: null, events: [{ kind: "rise", time: at(14, 14) }] };
    expect(describe_({ riseSet: noSet }).times).toBe("Rises 2:14 pm · No moonset today");
    expect(describe_({ riseSet: { rise: null, set: null, events: [] } }).times).toBe("No moonrise or moonset today");
  });

  it("explains a moon below the horizon and when it rises", () => {
    const t = describe_({ sky: { azimuth: 300, altitude: -20, geometricAltitude: -20.5 }, nextRise: at(19, 52) });
    expect(t.state).toBe("below");
    expect(t.headline).toBe("Below the horizon · rises at 7:52 pm");
    expect(t.small).toBe("");
    expect(t.notes).toEqual([]);
  });

  it("names the day when the next rise is on a different day", () => {
    const next = new Date(at(20).getTime() + 26 * 3600000); // 26 hours later is Wed 25 Nov
    const t = describe_({ sky: { azimuth: 300, altitude: -20, geometricAltitude: -20.5 }, nextRise: next });
    expect(t.headline).toMatch(/^Below the horizon · rises Wed \d{1,2}:\d{2} [ap]m$/);
  });

  it("says just 'Below the horizon' if no rise is found within 48 h", () => {
    expect(describe_({ sky: { azimuth: 300, altitude: -20, geometricAltitude: -20.5 } }).headline).toBe("Below the horizon");
  });

  it("warns when the moon is low (0 to 5°)", () => {
    const t = describe_({ sky: { azimuth: 90, altitude: 3.2, geometricAltitude: 2.6 } });
    expect(t.headline).toBe("East · 3° up");
    expect(t.notes).toEqual(["Buildings or trees may hide it"]);
    expect(describe_({ sky: { azimuth: 90, altitude: 5, geometricAltitude: 4.5 } }).notes).toEqual([]);
  });

  it("treats a moon just above the rise line as up at 0°, never negative", () => {
    const t = describe_({ sky: { azimuth: 90, altitude: -0.04, geometricAltitude: -0.8 } });
    expect(t.state).toBe("up");
    expect(t.headline).toBe("East · 0° up");
  });

  it("says 'Almost overhead' with no direction above 85°", () => {
    const t = describe_({ sky: { azimuth: 180, altitude: 87, geometricAltitude: 86.9 } });
    expect(t.state).toBe("overhead");
    expect(t.headline).toBe("Almost overhead");
    expect(t.small).toBe("");
  });

  it("suggests a pale moon in daytime, and warns near new moon", () => {
    expect(describe_({ sunUp: true }).notes).toEqual(["Daytime: look for a pale moon"]);
    expect(describe_({ sunUp: true, nearNew: true }).notes).toEqual(["Too close to the sun to see"]);
    expect(describe_({ nearNew: true }).notes).toEqual(["Too close to the sun to see"]);
  });

  it("does not wrap azimuth to 360", () => {
    expect(describe_({ sky: { azimuth: 359.7, altitude: 30, geometricAltitude: 29 } }).small).toBe("azimuth 0°");
  });
});
