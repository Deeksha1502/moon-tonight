// Everything on the page is shown in India Standard Time (UTC+5:30).
export const IST = "Asia/Kolkata";
const IST_OFFSET_MIN = 330;

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
] as const;

// IST here means a fixed UTC+5:30, the same as istDate() assumes. We shift the date by 5:30 and format it as UTC
// rather than asking the browser for the "Asia/Kolkata" zone, because that zone carries India's old offsets
// (+5:21 in 1900, +6:30 in wartime 1943), which would show the wrong clock time on the far ends of the calendar.
const shifted = (d: Date): Date => new Date(d.getTime() + IST_OFFSET_MIN * 60000);

/** Format a date in IST with the given Intl options. */
export const fmt = (d: Date, o: Intl.DateTimeFormatOptions): string =>
  shifted(d).toLocaleString("en-IN", { ...o, timeZone: "UTC" });

/** "8:23 pm" style time in IST. */
export const fmtTime = (d: Date): string => fmt(d, { hour: "numeric", minute: "2-digit", hour12: true });

/** The IST calendar day of a date as "YYYY-MM-DD". */
export const istKey = (d: Date): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "UTC", year: "numeric", month: "2-digit", day: "2-digit" }).format(shifted(d));

/** A Date for a wall-clock time in IST (month is 0-based). */
export const istDate = (y: number, m: number, d: number, h = 0, mi = 0): Date =>
  new Date(Date.UTC(y, m, d, h, mi) - IST_OFFSET_MIN * 60000);

/** "in 9 days, 21 hrs" style countdown; when looking at another time (not live) it reads "9 days, 21 hrs later". */
export function countdown(ms: number, live = true): string {
  const mins = Math.max(0, Math.round(ms / 60000));
  const d = Math.floor(mins / 1440), h = Math.floor((mins % 1440) / 60), m = mins % 60;
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const span = d > 0 ? `${plural(d, "day")}, ${plural(h, "hr")}` : h > 0 ? `${plural(h, "hr")}, ${m} min` : `${m} min`;
  return live ? `in ${span}` : `${span} later`;
}
