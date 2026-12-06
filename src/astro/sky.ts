// Where to point your finger: the moon's and sun's direction and height from a place on Earth.
// Meeus ch. 12 (sidereal time), ch. 25 (sun), ch. 40 (parallax). Angles in degrees.
import { LOCATION, type Location } from "../location";
import {
  centuries, eclipticToEquatorial, julianDay, moonPosition, normDeg, nutation, RAD, trueObliquity,
} from "./position";

/**
 * Sidereal time: how far the stars have turned. It tells us which part of the sky is overhead
 * (ch. 12). Apparent Greenwich sidereal time, in degrees, from a UT date.
 */
export function siderealTime(date: Date): number {
  const jd = julianDay(date);
  const T = (jd - 2451545) / 36525;
  const mean = 280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * T * T - (T * T * T) / 38710000;
  const Tdyn = centuries(date);
  return normDeg(mean + nutation(Tdyn).dpsi * Math.cos(trueObliquity(Tdyn) * RAD));
}

/** The sun's position (ch. 25, low precision, about 0.01°). */
export function sunPosition(date: Date): { longitude: number; ra: number; dec: number } {
  const T = centuries(date);
  const L0 = normDeg(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
  const M = normDeg(357.52911 + 35999.05029 * T - 0.0001537 * T * T) * RAD;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M)
    + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
  const omega = (125.04 - 1934.136 * T) * RAD;
  const longitude = normDeg(L0 + C - 0.00569 - 0.00478 * Math.sin(omega)); // apparent
  const obliquity = trueObliquity(T) + 0.00256 * Math.cos(omega) - nutation(T).deps; // as in ch. 25
  const { ra, dec } = eclipticToEquatorial(longitude, 0, obliquity);
  return { longitude, ra, dec };
}

/**
 * Turn a spot on the celestial sphere into "how high, which way" for someone standing at `loc`.
 * `hourAngle` is how far west of the south point the spot has moved (radians); `dec` in radians.
 */
function toHorizontal(hourAngle: number, dec: number, lat: number): { azimuth: number; altitude: number } {
  const alt = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(hourAngle));
  // atan2 gives the angle from due south, turning west; add 180° to count from north, turning east.
  const az = Math.atan2(Math.sin(hourAngle), Math.cos(hourAngle) * Math.sin(lat) - Math.tan(dec) * Math.cos(lat)) + Math.PI;
  return { azimuth: normDeg(az / RAD), altitude: alt / RAD };
}

/** Sun's height above the horizon, degrees (its centre, no refraction). Negative = below. */
export function sunAltitude(date: Date, loc: Location = LOCATION): number {
  const { ra, dec } = sunPosition(date);
  const H = (siderealTime(date) + loc.lon - ra) * RAD;
  return toHorizontal(H, dec * RAD, loc.lat * RAD).altitude;
}

/**
 * Geometric position of the moon's centre as seen from `loc`: its height without bending
 * of light by the air. Corrected for parallax (ch. 40): the moon is so close that the sky behind it
 * shifts by up to about 1° depending on where on Earth you stand, so Earth's centre is not good enough.
 */
export function moonTopocentric(date: Date, loc: Location = LOCATION): { azimuth: number; altitude: number } {
  const pos = moonPosition(date);
  const lat = loc.lat * RAD, dec = pos.dec * RAD;
  const H = (siderealTime(date) + loc.lon - pos.ra) * RAD;
  // Observer's position relative to Earth's centre. Earth is slightly flattened, hence the 0.99664719.
  const u = Math.atan(0.99664719 * Math.tan(lat));
  const rhoSin = 0.99664719 * Math.sin(u), rhoCos = Math.cos(u);
  const parallax = Math.asin(6378.14 / pos.distance);
  const dRa = Math.atan2(-rhoCos * Math.sin(parallax) * Math.sin(H), Math.cos(dec) - rhoCos * Math.sin(parallax) * Math.cos(H));
  const decT = Math.atan2((Math.sin(dec) - rhoSin * Math.sin(parallax)) * Math.cos(dRa), Math.cos(dec) - rhoCos * Math.sin(parallax) * Math.cos(H));
  return toHorizontal(H - dRa, decT, lat);
}

/**
 * Bennett's formula (1982): how much the air lifts an object that is truly `h` degrees up.
 * Only used above −1°; below that it returns 0 (the formula blows up near −4.4°).
 */
export function refraction(h: number): number {
  if (h <= -1) return 0;
  const arcmin = 1 / Math.tan((h + 7.31 / (h + 4.4)) * RAD);
  return Math.max(0, arcmin) / 60;
}

export interface MoonSky {
  /** Compass bearing in degrees: 0 = north, 90 = east, 180 = south, 270 = west. */
  azimuth: number;
  /** Height above the horizon as you would see it (air bending included), degrees. */
  altitude: number;
  /** Height of the moon's centre without air bending: what rise/set are measured from. */
  geometricAltitude: number;
}

/** Where to look for the moon from `loc` at `date`. */
export function moonSky(date: Date, loc: Location = LOCATION): MoonSky {
  const { azimuth, altitude } = moonTopocentric(date, loc);
  return { azimuth, altitude: altitude + refraction(altitude), geometricAltitude: altitude };
}

const WORDS = ["North", "North-east", "East", "South-east", "South", "South-west", "West", "North-west"] as const;

/** Eight compass words in 45° sectors centred on N, NE, E… Each sector includes its start edge (22.5° is North-east). */
export function compassWord(azimuth: number): (typeof WORDS)[number] {
  return WORDS[Math.floor(((normDeg(azimuth) + 22.5) % 360) / 45)];
}
