// Where the moon is among the stars. Jean Meeus, "Astronomical Algorithms":
// ch. 47 (moon's longitude, latitude, distance), ch. 22 (tilt of Earth's axis, wobble), ch. 13 (RA/Dec).
// Pure functions. Angles are in degrees, distances in km.

export const RAD = Math.PI / 180;
export const normDeg = (deg: number): number => ((deg % 360) + 360) % 360;

/** Julian Day: days counted continuously from 4713 BC, the standard "one number" date for astronomy. */
export const julianDay = (date: Date): number => date.getTime() / 86400000 + 2440587.5;

/** Earth's spin is slightly irregular, so astronomical tables run on "dynamical time", about 69 s ahead of UT now. */
const DELTA_T_DAYS = 69 / 86400;

/** Julian centuries (36525 days) since the year 2000, on the dynamical time scale. Meeus's "T". */
export const centuries = (date: Date): number => (julianDay(date) + DELTA_T_DAYS - 2451545) / 36525;

/**
 * Nutation: a small wobble of Earth's axis (period about 18.6 years) that shifts every
 * position slightly. Low-accuracy series from ch. 22 (good to about 0.5 arc-seconds).
 * Returns the shift in ecliptic longitude (dpsi) and in the tilt (deps), in degrees.
 */
export function nutation(T: number): { dpsi: number; deps: number } {
  const omega = (125.04452 - 1934.136261 * T) * RAD; // longitude of the moon's rising node
  const L = (280.4665 + 36000.7698 * T) * RAD; // sun's mean longitude
  const Lm = (218.3165 + 481267.8813 * T) * RAD; // moon's mean longitude
  const dpsi = -17.2 * Math.sin(omega) - 1.32 * Math.sin(2 * L) - 0.23 * Math.sin(2 * Lm) + 0.21 * Math.sin(2 * omega);
  const deps = 9.2 * Math.cos(omega) + 0.57 * Math.cos(2 * L) + 0.1 * Math.cos(2 * Lm) - 0.09 * Math.cos(2 * omega);
  return { dpsi: dpsi / 3600, deps: deps / 3600 };
}

/** Mean tilt of Earth's axis to its orbit (ch. 22), about 23.44°. */
export const meanObliquity = (T: number): number =>
  23 + 26 / 60 + 21.448 / 3600 - (46.815 * T + 0.00059 * T * T - 0.001813 * T * T * T) / 3600;

/** Tilt including nutation, the one to use for converting positions. */
export const trueObliquity = (T: number): number => meanObliquity(T) + nutation(T).deps;

/**
 * Meeus Table 47.A. Each row: multiples of [D, M, M', F] and the size of the term's
 * contribution to longitude (millionths of a degree) and distance (metres).
 * D = moon's elongation from the sun, M = sun's anomaly, M' = moon's anomaly, F = distance from its node.
 */
type LonDistTerm = readonly [d: number, m: number, mp: number, f: number, lon: number, dist: number];
const LON_DIST: readonly LonDistTerm[] = [
  [0, 0, 1, 0, 6288774, -20905355], [2, 0, -1, 0, 1274027, -3699111], [2, 0, 0, 0, 658314, -2955968],
  [0, 0, 2, 0, 213618, -569925], [0, 1, 0, 0, -185116, 48888], [0, 0, 0, 2, -114332, -3149],
  [2, 0, -2, 0, 58793, 246158], [2, -1, -1, 0, 57066, -152138], [2, 0, 1, 0, 53322, -170733],
  [2, -1, 0, 0, 45758, -204586], [0, 1, -1, 0, -40923, -129620], [1, 0, 0, 0, -34720, 108743],
  [0, 1, 1, 0, -30383, 104755], [2, 0, 0, -2, 15327, 10321], [0, 0, 1, 2, -12528, 0],
  [0, 0, 1, -2, 10980, 79661], [4, 0, -1, 0, 10675, -34782], [0, 0, 3, 0, 10034, -23210],
  [4, 0, -2, 0, 8548, -21636], [2, 1, -1, 0, -7888, 24208], [2, 1, 0, 0, -6766, 30824],
  [1, 0, -1, 0, -5163, -8379], [1, 1, 0, 0, 4987, -16675], [2, -1, 1, 0, 4036, -12831],
  [2, 0, 2, 0, 3994, -10445], [4, 0, 0, 0, 3861, -11650], [2, 0, -3, 0, 3665, 14403],
  [0, 1, -2, 0, -2689, -7003], [2, 0, -1, 2, -2602, 0], [2, -1, -2, 0, 2390, 10056],
  [1, 0, 1, 0, -2348, 6322], [2, -2, 0, 0, 2236, -9884], [0, 1, 2, 0, -2120, 5751],
  [0, 2, 0, 0, -2069, 0], [2, -2, -1, 0, 2048, -4950], [2, 0, 1, -2, -1773, 4130],
  [2, 0, 0, 2, -1595, 0], [4, -1, -1, 0, 1215, -3958], [0, 0, 2, 2, -1110, 0],
  [3, 0, -1, 0, -892, 3258], [2, 1, 1, 0, -810, 2616], [4, -1, -2, 0, 759, -1897],
  [0, 2, -1, 0, -713, -2117], [2, 2, -1, 0, -700, 2354], [2, 1, -2, 0, 691, 0],
  [2, -1, 0, -2, 596, 0], [4, 0, 1, 0, 549, -1423], [0, 0, 4, 0, 537, -1117],
  [4, -1, 0, 0, 520, -1571], [1, 0, -2, 0, -487, -1739], [2, 1, 0, -2, -399, 0],
  [0, 0, 2, -2, -381, -4421], [1, 1, 1, 0, 351, 0], [3, 0, -2, 0, -340, 0],
  [4, 0, -3, 0, 330, 0], [2, -1, 2, 0, 327, 0], [0, 2, 1, 0, -323, 1165],
  [1, 1, -1, 0, 299, 0], [2, 0, 3, 0, 294, 0], [2, 0, -1, -2, 0, 8752],
];

/** Meeus Table 47.B. Each row: multiples of [D, M, M', F] and the term's contribution to latitude (millionths of a degree). */
type LatTerm = readonly [d: number, m: number, mp: number, f: number, lat: number];
const LAT: readonly LatTerm[] = [
  [0, 0, 0, 1, 5128122], [0, 0, 1, 1, 280602], [0, 0, 1, -1, 277693], [2, 0, 0, -1, 173237],
  [2, 0, -1, 1, 55413], [2, 0, -1, -1, 46271], [2, 0, 0, 1, 32573], [0, 0, 2, 1, 17198],
  [2, 0, 1, -1, 9266], [0, 0, 2, -1, 8822], [2, -1, 0, -1, 8216], [2, 0, -2, -1, 4324],
  [2, 0, 1, 1, 4200], [2, 1, 0, -1, -3359], [2, -1, -1, 1, 2463], [2, -1, 0, 1, 2211],
  [2, -1, -1, -1, 2065], [0, 1, -1, -1, -1870], [4, 0, -1, -1, 1828], [0, 1, 0, 1, -1794],
  [0, 0, 0, 3, -1749], [0, 1, -1, 1, -1565], [1, 0, 0, 1, -1491], [0, 1, 1, 1, -1475],
  [0, 1, 1, -1, -1410], [0, 1, 0, -1, -1344], [1, 0, 0, -1, -1335], [0, 0, 3, 1, 1107],
  [4, 0, 0, -1, 1021], [4, 0, -1, 1, 833], [0, 0, 1, -3, 777], [4, 0, -2, 1, 671],
  [2, 0, 0, -3, 607], [2, 0, 2, -1, 596], [2, -1, 1, -1, 491], [2, 0, -2, 1, -451],
  [0, 0, 3, -1, 439], [2, 0, 2, 1, 422], [2, 0, -3, -1, 421], [2, 1, -1, 1, -366],
  [2, 1, 0, 1, -351], [4, 0, 0, 1, 331], [2, -1, 1, 1, 315], [2, -2, 0, -1, 302],
  [0, 0, 1, 3, -283], [2, 1, 1, -1, -229], [1, 1, 0, -1, 223], [1, 1, 0, 1, 223],
  [0, 1, -2, -1, -220], [2, 1, -1, -1, -220], [1, 0, 1, 1, -185], [2, -1, -2, -1, 181],
  [0, 1, 2, 1, -177], [4, 0, -2, -1, 176], [4, -1, -1, -1, 166], [1, 0, 1, -1, -164],
  [4, 0, 1, -1, 132], [1, 0, -1, -1, -119], [4, -1, 0, -1, 115], [2, -2, 0, 1, 107],
];

export interface MoonPosition {
  /** Ecliptic longitude: the moon's angle along the sun's yearly path, apparent (nutation included). */
  longitude: number;
  /** Ecliptic latitude: how far it sits above or below that path (never more than about 5.3°). */
  latitude: number;
  /** Distance from Earth's centre, km. */
  distance: number;
  /** Right ascension (celestial "longitude", measured from the March equinox), 0–360°. */
  ra: number;
  /** Declination (celestial "latitude"), −90 to +90°. */
  dec: number;
}

/** Convert ecliptic (sun's-path) coordinates to equatorial (Earth's-equator) ones, Meeus ch. 13. */
export function eclipticToEquatorial(lon: number, lat: number, obliquity: number): { ra: number; dec: number } {
  const l = lon * RAD, b = lat * RAD, e = obliquity * RAD;
  const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
  const dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
  return { ra: normDeg(ra / RAD), dec: dec / RAD };
}

/** The moon's position as seen from Earth's centre at `date` (ch. 47). */
export function moonPosition(date: Date): MoonPosition {
  const T = centuries(date);
  const T2 = T * T, T3 = T2 * T, T4 = T3 * T;
  // The five fundamental angles that drive the moon's motion, in degrees.
  const Lp = normDeg(218.3164477 + 481267.88123421 * T - 0.0015786 * T2 + T3 / 538841 - T4 / 65194000); // mean longitude
  const D = normDeg(297.8501921 + 445267.1114034 * T - 0.0018819 * T2 + T3 / 545868 - T4 / 113065000);
  const M = normDeg(357.5291092 + 35999.0502909 * T - 0.0001536 * T2 + T3 / 24490000);
  const Mp = normDeg(134.9633964 + 477198.8675055 * T + 0.0087414 * T2 + T3 / 69699 - T4 / 14712000);
  const F = normDeg(93.272095 + 483202.0175233 * T - 0.0036539 * T2 - T3 / 3526000 + T4 / 863310000);
  const A1 = normDeg(119.75 + 131.849 * T); // Venus
  const A2 = normDeg(53.09 + 479264.29 * T); // Jupiter
  const A3 = normDeg(313.45 + 481266.484 * T);
  const E = 1 - 0.002516 * T - 0.0000074 * T2; // shrinks terms involving the sun's anomaly (Earth's orbit is getting rounder)

  let sumL = 0, sumR = 0, sumB = 0;
  for (const [d, m, mp, f, l, r] of LON_DIST) {
    const arg = (d * D + m * M + mp * Mp + f * F) * RAD;
    const e = Math.abs(m) === 1 ? E : Math.abs(m) === 2 ? E * E : 1;
    sumL += l * e * Math.sin(arg);
    sumR += r * e * Math.cos(arg);
  }
  for (const [d, m, mp, f, b] of LAT) {
    const arg = (d * D + m * M + mp * Mp + f * F) * RAD;
    const e = Math.abs(m) === 1 ? E : Math.abs(m) === 2 ? E * E : 1;
    sumB += b * e * Math.sin(arg);
  }
  // Extra terms: pull from Venus and Jupiter, and the flattening of the Earth.
  sumL += 3958 * Math.sin(A1 * RAD) + 1962 * Math.sin((Lp - F) * RAD) + 318 * Math.sin(A2 * RAD);
  sumB += -2235 * Math.sin(Lp * RAD) + 382 * Math.sin(A3 * RAD) + 175 * Math.sin((A1 - F) * RAD)
    + 175 * Math.sin((A1 + F) * RAD) + 127 * Math.sin((Lp - Mp) * RAD) - 115 * Math.sin((Lp + Mp) * RAD);

  const longitude = normDeg(Lp + sumL / 1e6 + nutation(T).dpsi);
  const latitude = sumB / 1e6;
  const distance = 385000.56 + sumR / 1000;
  const { ra, dec } = eclipticToEquatorial(longitude, latitude, trueObliquity(T));
  return { longitude, latitude, distance, ra, dec };
}
