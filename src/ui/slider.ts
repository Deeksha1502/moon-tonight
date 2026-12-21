// The time-travel slider: drag through ±30 days around an anchor in 1-hour steps.
// The anchor is now (live), or 8 pm IST of a calendar day you tapped.
import { byId } from "../dom";
import { RANGE_DAYS, STEP_MS, view, type ViewState } from "../state";
import { fmt, fmtTime } from "../time";
import { shareUrl } from "../url";

const SHARE_LABEL = "Share this moment";
const MAX_HOURS = RANGE_DAYS * 24;
const HOURS_PER_DAY = 24;

/** How many whole hours the viewing time is from the anchor (the slider's value). */
export const offsetHours = (s: ViewState): number => Math.round((s.time.getTime() - s.anchor.getTime()) / STEP_MS);

/**
 * The visible label and the sentence a screen reader hears.
 * Looks like "Now · drag to time-travel" or "Viewing Tue 24 Nov, 8:00 pm IST"; the year is added when it isn't the current one.
 */
export function describeView(s: ViewState, today: Date = new Date()): { label: string; spoken: string } {
  const year = fmt(s.time, { year: "numeric" });
  const showYear = year !== fmt(today, { year: "numeric" });
  const time = `${fmtTime(s.time)} IST`;
  if (s.live) return { label: "Now · drag to time-travel", spoken: `Now, ${time}` };
  const part = (o: Intl.DateTimeFormatOptions) => fmt(s.time, o);
  const short = `${part({ weekday: "short" })} ${part({ day: "numeric" })} ${part({ month: "short" })}${showYear ? ` ${year}` : ""}`;
  const long = `${part({ weekday: "long" })} ${part({ day: "numeric" })} ${part({ month: "long" })}${showYear ? ` ${year}` : ""}`;
  return { label: `Viewing ${short}, ${time}`, spoken: `${long}, ${time}` };
}

/** Hours to move for a key: arrows 1 hour, Page Up/Down 1 day. Null for keys we leave alone. */
export function keyStep(key: string): number | null {
  switch (key) {
    case "ArrowLeft": case "ArrowDown": return -1;
    case "ArrowRight": case "ArrowUp": return 1;
    case "PageDown": return -HOURS_PER_DAY;
    case "PageUp": return HOURS_PER_DAY;
    default: return null;
  }
}

/** Show the viewing time `hours` from the anchor (the store keeps it inside the ±30 day range). */
function goToOffset(hours: number): void {
  view.setTime(new Date(view.get().anchor.getTime() + hours * STEP_MS));
}

export function initSlider(): void {
  const range = byId<HTMLInputElement>("tbRange");
  const label = byId("tbLabel");
  const back = byId("tbNow");
  range.min = String(-MAX_HOURS);
  range.max = String(MAX_HOURS);
  range.step = "1";

  range.addEventListener("input", () => goToOffset(Number(range.value)));
  range.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Home") { // Home = back to the anchor (but still not live: only the button does that)
      e.preventDefault();
      goToOffset(0);
      return;
    }
    const step = keyStep(e.key);
    if (step === null) return; // End, Tab etc. keep their normal behaviour
    e.preventDefault();
    goToOffset(offsetHours(view.get()) + step);
  });
  back.addEventListener("click", () => view.backToNow());

  const copy = byId("tbCopy");
  const copyStatus = byId("tbCopyStatus");
  const actions = byId("tbActions");
  const info = byId("tbInfo");
  const infoWrap = byId("tbInfoWrap");
  const setInfoOpen = (open: boolean): void => {
    infoWrap.classList.toggle("open", open);
    info.setAttribute("aria-expanded", String(open));
  };
  info.addEventListener("click", () => setInfoOpen(!infoWrap.classList.contains("open")));
  document.addEventListener("click", (e) => { if (!infoWrap.contains(e.target as Node)) setInfoOpen(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setInfoOpen(false); });
  let copyTimer: number | undefined;
  copy.addEventListener("click", async () => {
    let result = "Link copied!";
    try {
      await navigator.clipboard.writeText(shareUrl(window.location, view.get().time));
    } catch {
      result = "Couldn't copy";
    }
    copy.textContent = result;
    copyStatus.textContent = result; // announced to screen readers
    window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => { copy.textContent = SHARE_LABEL; copyStatus.textContent = ""; }, 1500);
  });

  const sync = (s: ViewState): void => {
    const { label: text, spoken } = describeView(s);
    label.textContent = text;
    const value = String(offsetHours(s));
    if (range.value !== value) range.value = value;
    range.setAttribute("aria-valuetext", spoken);
    actions.hidden = s.live; // Back to now, Share and the info tip only make sense away from the live clock
    const tip = `${SHARE_LABEL}: copy a link that opens the moon at ${text}`.replace("Viewing ", "");
    copy.title = tip;
    copy.setAttribute("aria-label", tip);
    if (s.live) setInfoOpen(false);
  };
  view.subscribe(sync);
  sync(view.get());
}
