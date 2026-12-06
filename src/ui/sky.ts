// "In the sky": which way to look for the moon and how high, plus rise and set times.
import { HORIZON_ALTITUDE, moonRiseSet, nextMoonrise, type DayRiseSet } from "../astro/riseSet";
import { compassWord, moonSky, sunAltitude, type MoonSky } from "../astro/sky";
import type { MoonState } from "../astro/phases";
import { byId } from "../dom";
import { LOCATION } from "../location";
import { fmt, fmtTime, istDate, istKey } from "../time";

const DAY_MS = 86400000;
const LOW_ALTITUDE = 5; // below this the moon is easily hidden by buildings and trees
const OVERHEAD_ALTITUDE = 85; // above this "which direction" stops being useful

export type SkyState = "up" | "overhead" | "below";

export interface SkyInput {
  sky: MoonSky;
  /** True when the sun is above the horizon. */
  sunUp: boolean;
  /** True within about a day of new moon, when the moon is lost in the sun's glare. */
  nearNew: boolean;
  riseSet: DayRiseSet;
  /** First moonrise after `time` (up to 48 h ahead), used when the moon is below the horizon. */
  nextRise: Date | null;
  time: Date;
  /** True when `time` falls on today's date (so we can say "today" rather than "that day"). */
  isToday: boolean;
}

export interface SkyText {
  state: SkyState;
  /** The main line, e.g. "South-east · 40° up". */
  headline: string;
  /** Small text under it, e.g. "azimuth 128°". Empty when there's no useful direction. */
  small: string;
  /** "Rises 2:14 pm · Sets 1:40 am" for the IST day. */
  times: string;
  /** Short extra remarks, most important first. */
  notes: string[];
}

/** All the wording rules in one pure function, so they can be tested without a page. */
export function describeSky(i: SkyInput): SkyText {
  const { sky } = i;
  // "Up" uses the same rule as rise and set, so the headline never disagrees with the times line.
  const isUp = sky.geometricAltitude >= HORIZON_ALTITUDE;
  const state: SkyState = !isUp ? "below" : sky.altitude >= OVERHEAD_ALTITUDE ? "overhead" : "up";
  const notes: string[] = [];
  let headline: string;
  let small = "";

  if (state === "below") {
    let when = "";
    if (i.nextRise) {
      const sameDay = istKey(i.nextRise) === istKey(i.time);
      when = ` · rises ${sameDay ? "at" : `${fmt(i.nextRise, { weekday: "short" })}`} ${fmtTime(i.nextRise)}`;
    }
    headline = `Below the horizon${when}`;
  } else {
    if (state === "overhead") {
      headline = "Almost overhead";
    } else {
      headline = `${compassWord(sky.azimuth)} · ${Math.max(0, Math.round(sky.altitude))}° up`;
      small = `azimuth ${Math.round(sky.azimuth) % 360}°`;
    }
    if (i.nearNew) notes.push("Too close to the sun to see");
    else if (i.sunUp) notes.push("Daytime: look for a pale moon");
    if (state === "up" && sky.altitude < LOW_ALTITUDE) notes.push("Buildings or trees may hide it");
  }

  const when = i.isToday ? "today" : "that day";
  const parts = i.riseSet.events.map((e) => `${e.kind === "rise" ? "Rises" : "Sets"} ${fmtTime(e.time)}`);
  if (!i.riseSet.rise && !i.riseSet.set) parts.push(`No moonrise or moonset ${when}`);
  else if (!i.riseSet.rise) parts.push(`No moonrise ${when}`);
  else if (!i.riseSet.set) parts.push(`No moonset ${when}`);

  return { state, headline, small, times: parts.join(" · "), notes };
}

// --- Drawing -------------------------------------------------------------------------------

const RAD = Math.PI / 180;

/** Compass dial seen from above: north at the top, the moon's bearing marked on the ring. */
function dialSvg(state: SkyState, azimuth: number): string {
  const c = 50, r = 34;
  const at = (deg: number, radius: number): [number, number] => [c + radius * Math.sin(deg * RAD), c - radius * Math.cos(deg * RAD)];
  let ticks = "";
  for (let i = 0; i < 8; i++) {
    const [x1, y1] = at(i * 45, r), [x2, y2] = at(i * 45, r - (i % 2 === 0 ? 6 : 3));
    ticks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="tick"/>`;
  }
  const letters = (["N", "E", "S", "W"] as const).map((l, i) => {
    const [x, y] = at(i * 90, r + 10);
    return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" class="dl${l === "N" ? " n" : ""}">${l}</text>`;
  }).join("");
  let moon = "";
  if (state === "overhead") {
    moon = `<circle cx="${c}" cy="${c}" r="5" class="dot"/>`;
  } else {
    const [x, y] = at(azimuth, r);
    moon = state === "up"
      ? `<line x1="${c}" y1="${c}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" class="ray"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" class="dot"/>`
      : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" class="dot off"/>`;
  }
  return `<svg viewBox="0 0 100 100" class="dial"><circle cx="${c}" cy="${c}" r="${r}" class="ring"/>${ticks}${letters}${moon}</svg>`;
}

/** Height gauge: a quarter circle from the horizon (flat) up to straight overhead. */
function arcSvg(state: SkyState, altitude: number): string {
  const cx = 14, cy = 78, R = 76;
  const at = (deg: number): [number, number] => [cx + R * Math.cos(deg * RAD), cy - R * Math.sin(deg * RAD)];
  let marks = "";
  for (const deg of [30, 60]) {
    const [x, y] = at(deg);
    marks += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.6" class="tickdot"/>`;
  }
  let moon: string;
  if (state === "below") {
    moon = `<circle cx="${at(0)[0]}" cy="${cy + 12}" r="4.5" class="dot off"/>`;
  } else {
    const [x, y] = at(Math.max(0, Math.min(90, altitude)));
    moon = `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" class="dot"/>`;
  }
  return `<svg viewBox="0 0 100 100" class="arc">` +
    `<path d="M ${at(0)[0]} ${cy} A ${R} ${R} 0 0 0 ${cx} ${cy - R}" class="ring"/>` +
    `<line x1="6" y1="${cy}" x2="98" y2="${cy}" class="horizon"/>${marks}` +
    `<text x="98" y="${cy + 12}" class="dl end">horizon</text><text x="${cx + 4}" y="9" class="dl start">overhead</text>${moon}</svg>`;
}

// --- Page wiring ---------------------------------------------------------------------------

// Rise and set only change when the IST day changes, so remember them (matters while dragging the slider).
let riseSetCache: { key: string; value: DayRiseSet } | null = null;
let nextRiseCache: { from: number; rise: Date | null } | null = null;

function riseSetFor(time: Date): DayRiseSet {
  const key = istKey(time);
  if (riseSetCache?.key !== key) {
    const [y, m, d] = key.split("-").map(Number);
    riseSetCache = { key, value: moonRiseSet(istDate(y, m - 1, d)) };
  }
  return riseSetCache.value;
}

/** Next moonrise within 48 h, reused until `time` passes it (or goes back before the search start). */
function nextRiseFor(time: Date): Date | null {
  const t = time.getTime();
  const c = nextRiseCache;
  if (c && t >= c.from && c.rise && t < c.rise.getTime()) return c.rise;
  const rise = nextMoonrise(time, undefined, 48);
  nextRiseCache = { from: t, rise };
  return rise;
}

/** Draw the "In the sky" block for the viewing time `time`. */
export function renderSky(time: Date, moon: MoonState): void {
  const sky = moonSky(time);
  const below = sky.geometricAltitude < HORIZON_ALTITUDE;
  const text = describeSky({
    sky,
    sunUp: sunAltitude(time) > HORIZON_ALTITUDE,
    nearNew: moon.ageDays <= 1 || moon.nextNew.getTime() - time.getTime() <= DAY_MS,
    riseSet: riseSetFor(time),
    nextRise: below ? nextRiseFor(time) : null,
    time,
    isToday: istKey(time) === istKey(new Date()),
  });
  byId("whereLabel").textContent = `In the sky · ${LOCATION.name}`;
  byId("whereArt").innerHTML = dialSvg(text.state, sky.azimuth) + arcSvg(text.state, sky.altitude);
  byId("whereText").innerHTML =
    `<div class="w-head">${text.headline}</div>` +
    (text.small ? `<div class="w-small">${text.small}</div>` : "") +
    (text.times ? `<div class="w-times">${text.times}</div>` : "") +
    text.notes.map((n) => `<div class="w-note">${n}</div>`).join("");
}
