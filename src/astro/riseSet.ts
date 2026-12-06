// When the moon comes up and goes down. We don't solve for it directly: we sample the moon's
// height every 10 minutes, spot where it crosses the horizon line, then halve the gap until it's under 20 s.
import { LOCATION, type Location } from "../location";
import { moonSky } from "./sky";

/** The moon counts as risen when its centre is this far below the flat horizon (air bending + the moon's half-width). */
export const HORIZON_ALTITUDE = -0.83;
const SAMPLE_MS = 10 * 60000;
const PRECISION_MS = 20000;

export interface RiseSetEvent {
  kind: "rise" | "set";
  time: Date;
}

export interface DayRiseSet {
  /** First moonrise in the day, or null if it doesn't rise that day. */
  rise: Date | null;
  /** First moonset in the day, or null. */
  set: Date | null;
  /** All rises and sets in the day, in time order. */
  events: RiseSetEvent[];
}

/** Moon's height above the rise/set line, in degrees: positive = up. */
const margin = (ms: number, loc: Location): number => moonSky(new Date(ms), loc).geometricAltitude - HORIZON_ALTITUDE;

/** Every rise and set in [start, end), in time order. */
function findEvents(start: Date, end: Date, loc: Location): RiseSetEvent[] {
  const events: RiseSetEvent[] = [];
  let t0 = start.getTime();
  let up0 = margin(t0, loc) >= 0;
  while (t0 < end.getTime()) {
    const t1 = Math.min(t0 + SAMPLE_MS, end.getTime());
    const up1 = margin(t1, loc) >= 0;
    if (up1 !== up0) {
      let lo = t0, hi = t1;
      while (hi - lo > PRECISION_MS) {
        const mid = (lo + hi) / 2;
        if ((margin(mid, loc) >= 0) === up0) lo = mid; else hi = mid;
      }
      const time = new Date((lo + hi) / 2);
      if (time < end) events.push({ kind: up1 ? "rise" : "set", time });
    }
    t0 = t1;
    up0 = up1;
  }
  return events;
}

/** Rises and sets between `dayStart` and 24 hours later (pass midnight IST for an IST day). */
export function moonRiseSet(dayStart: Date, loc: Location = LOCATION): DayRiseSet {
  const events = findEvents(dayStart, new Date(dayStart.getTime() + 86400000), loc);
  return {
    rise: events.find((e) => e.kind === "rise")?.time ?? null,
    set: events.find((e) => e.kind === "set")?.time ?? null,
    events,
  };
}

/** The next moonrise after `from`, looking up to `hoursAhead` hours. Null if none. */
export function nextMoonrise(from: Date, loc: Location = LOCATION, hoursAhead = 48): Date | null {
  const events = findEvents(from, new Date(from.getTime() + hoursAhead * 3600000), loc);
  return events.find((e) => e.kind === "rise")?.time ?? null;
}
