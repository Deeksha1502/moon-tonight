// Shareable links: the viewing time lives in the address bar as ?t=<UTC time>.

/** Links outside these years are ignored: the astronomy is only meaningful in a sane range. */
export const MIN_YEAR = 1900;
export const MAX_YEAR = 2100;

/** The `?t=` value for a fixed time, or null while the page is live (so the URL stays clean). */
export function timeToParam(time: Date, live: boolean): string | null {
  if (live) return null;
  return time.toISOString().slice(0, 16) + "Z"; // minute precision, e.g. 2026-12-25T14:30Z
}

/** The time in a `?t=` query string, or null if it's missing or not a valid date. */
export function paramToTime(search: string): Date | null {
  const raw = new URLSearchParams(search).get("t");
  if (!raw || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?Z$/.test(raw)) return null;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return null;
  const year = date.getUTCFullYear();
  if (year < MIN_YEAR || year > MAX_YEAR) return null;
  // Reject dates the engine rolls over (e.g. Feb 31 becoming Mar 3): the date part must survive a round trip.
  if (date.toISOString().slice(0, 10) !== raw.slice(0, 10)) return null;
  return date;
}

/** `search` with `t` set (or removed when `param` is null); other query values are kept. */
export function withTimeParam(search: string, param: string | null): string {
  const params = new URLSearchParams(search);
  if (param === null) params.delete("t"); else params.set("t", param);
  const out = params.toString().replace(/%3A/g, ":"); // keep colons readable
  return out ? `?${out}` : "";
}

/** The full address that opens the page at `time`, for sharing. Not tied to the debounced address bar. */
export function shareUrl(page: { origin: string; pathname: string; search: string }, time: Date): string {
  return page.origin + page.pathname + withTimeParam(page.search, timeToParam(time, false));
}
