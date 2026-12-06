// How far away the moon is, how big it looks, and Supermoon / Micromoon labels.
import { moonPosition } from "../astro/position";
import { byId } from "../dom";

/** The moon's average distance from Earth's centre, km. */
export const AVERAGE_DISTANCE_KM = 384400;
/** A full moon closer than this is a Supermoon. */
export const SUPERMOON_BELOW_KM = 360000;
/** A full moon farther than this is a Micromoon. */
export const MICROMOON_ABOVE_KM = 405000;

export type MoonSize = "super" | "micro";

export const SIZE_NAME: Record<MoonSize, string> = { super: "Supermoon", micro: "Micromoon" };

/** "362,145 km" with international grouping (commas every three digits, not the Indian lakh style). */
export const formatKm = (km: number): string => `${new Intl.NumberFormat("en-US").format(Math.round(km))} km`;

/** Distance from Earth's centre at `date`, km. */
export const moonDistance = (date: Date): number => moonPosition(date).distance;

/** Super, micro, or neither, for a full moon at this distance. */
export function classifyDistance(km: number): MoonSize | null {
  if (km < SUPERMOON_BELOW_KM) return "super";
  if (km > MICROMOON_ABOVE_KM) return "micro";
  return null;
}

/** Label for a full moon, decided by the distance at the exact full-moon instant. */
export const fullMoonSize = (fullMoon: Date): MoonSize | null => classifyDistance(moonDistance(fullMoon));

/** "looks 6% larger than average": apparent size goes as 1 / distance. */
export function sizeComparison(km: number): string {
  const percent = Math.round(Math.abs(AVERAGE_DISTANCE_KM / km - 1) * 100);
  if (percent === 0) return "looks about average size";
  return `looks ${percent}% ${km < AVERAGE_DISTANCE_KM ? "larger" : "smaller"} than average`;
}

/** The distance line text: "362,145 km away · looks 6% larger than average". */
export const distanceLine = (km: number): string => `<b>${formatKm(km)}</b> away · ${sizeComparison(km)}`;

/** Draw the distance line for the viewing time. */
export function renderDistance(time: Date): void {
  byId("dist").innerHTML = distanceLine(moonDistance(time));
}

/** Size of the 3D moon when it is at its average distance. Leaves room for the closest moon to still fit. */
export const NORMAL_SCALE = 0.93;

/** How big to draw the 3D moon: bigger when close, smaller when far (size goes as 1 / distance). Never over 1, the frame size. */
export const moonScale = (km: number): number => Math.min(1, NORMAL_SCALE * (AVERAGE_DISTANCE_KM / km));
