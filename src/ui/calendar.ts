// Month calendar with each day's moon (as it looks at 8 pm IST) and the four main phases marked.
import { illumination, phaseName, phasesBetween, type PhaseEvent, type PhaseKind } from "../astro/phases";
import { byId } from "../dom";
import { drawMoon } from "../render/moonArt";
import { view } from "../state";
import { fmt, fmtTime, istDate, istKey, MONTHS } from "../time";
import { formatKm, fullMoonSize, moonDistance, SIZE_NAME, type MoonSize } from "./distance";

const PHASE_NAME: Record<PhaseKind, string> = { new: "New Moon", first: "First Quarter", full: "Full Moon", last: "Last Quarter" };
const SHORT: Record<PhaseKind, string> = { new: "New", first: "1st Q", full: "Full", last: "Last Q" };
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const EVENING_HOUR = 20; // calendar moons show the moon at 8 pm IST
/** The calendar covers January 1900 to December 2100. */
const FIRST_YEAR = 1900;
const LAST_YEAR = 2100;

/** The month `delta` months away, or null if that is outside January 1900 – December 2100. `month` is 0-based. */
export function shiftedMonth(year: number, month: number, delta: number): { year: number; month: number } | null {
  const index = year * 12 + month + delta;
  const y = Math.floor(index / 12);
  if (y < FIRST_YEAR || y > LAST_YEAR) return null;
  return { year: y, month: index - y * 12 };
}

interface DayInfo {
  day: number;
  lit: number;
  waxing: boolean;
  event?: PhaseEvent;
  /** Set on a full moon that is a Supermoon or Micromoon. */
  size?: MoonSize;
}

const pad = (n: number) => String(n).padStart(2, "0");

export class MoonCalendar {
  private year: number;
  private month: number; // 0-based
  private selected: string;
  private days = new Map<string, DayInfo>();

  constructor() {
    const shown = istKey(view.get().time); // open on the day being viewed
    const [y, m] = shown.split("-").map(Number);
    this.year = y;
    this.month = m - 1;
    this.selected = shown;

    byId("calGrid").addEventListener("click", (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>(".day");
      const key = btn?.dataset.key;
      if (!key) return;
      this.select(key);
      // Tapping a day shows that evening in the sky: the slider re-centres on 8 pm IST of that day.
      const [y, m, d] = key.split("-").map(Number);
      view.setAnchor(istDate(y, m - 1, d, EVENING_HOUR));
    });
    byId("calPrev").addEventListener("click", () => this.shiftMonth(-1));
    byId("calNext").addEventListener("click", () => this.shiftMonth(1));
    byId("calToday").addEventListener("click", () => this.goToToday());
    this.render();
    // When the page returns to live mode (Back to now), show today here too.
    let wasLive = view.get().live;
    view.subscribe((s) => {
      if (s.live && !wasLive) this.goToToday();
      wasLive = s.live;
    });
  }

  private goToToday(): void {
    const key = istKey(new Date());
    const [ty, tm] = key.split("-").map(Number);
    this.year = ty; this.month = tm - 1; this.selected = key;
    this.render();
  }

  private shiftMonth(delta: number): void {
    const next = shiftedMonth(this.year, this.month, delta);
    if (!next) return;
    this.year = next.year;
    this.month = next.month;
    this.render();
  }

  render(): void {
    const { year, month } = this;
    const prefix = `${year}-${pad(month + 1)}`;
    const events = new Map<string, PhaseEvent>();
    for (const e of phasesBetween(istDate(year, month, 1), istDate(year, month + 1, 1))) events.set(istKey(e.date), e);

    const startDow = new Date(Date.UTC(year, month, 1)).getUTCDay();
    const nDays = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const todayKey = istKey(new Date());
    byId("calTitle").textContent = `${MONTHS[month]} ${year}`;
    byId("calToday").hidden = todayKey.startsWith(prefix);
    byId<HTMLButtonElement>("calPrev").disabled = shiftedMonth(year, month, -1) === null;
    byId<HTMLButtonElement>("calNext").disabled = shiftedMonth(year, month, 1) === null;
    byId("calDows").innerHTML = WEEKDAYS.map((d) => `<div class="dow">${d}</div>`).join("");

    let html = `<div class="blank"></div>`.repeat(startDow);
    this.days.clear();
    for (let d = 1; d <= nDays; d++) {
      const key = `${prefix}-${pad(d)}`;
      const t = istDate(year, month, d, EVENING_HOUR);
      const lit = illumination(t);
      const waxing = illumination(new Date(t.getTime() + 3 * 3600000)) > lit;
      const event = events.get(key);
      const size = event?.kind === "full" ? fullMoonSize(event.date) ?? undefined : undefined;
      this.days.set(key, { day: d, lit, waxing, event, size });
      const cls = ["day", key === todayKey && "today", event && `ev ev-${event.kind}`, key === this.selected && "sel"].filter(Boolean).join(" ");
      const short = size ? (size === "super" ? "Super" : "Micro") : event ? SHORT[event.kind] : "";
      const tag = event
        ? `<span class="tag${size ? ` ${size}` : ""}">${short}<span class="t"> ${fmtTime(event.date).replace(" ", "")}</span></span>`
        : `<span class="tag"></span>`;
      const label = event ? PHASE_NAME[event.kind] + (size ? `, ${SIZE_NAME[size]}` : "") : phaseName(lit, waxing);
      html += `<button type="button" class="${cls}" data-key="${key}"${key === todayKey ? ' aria-current="date"' : ""} aria-pressed="${key === this.selected}" aria-label="${d} ${MONTHS[month]}: ${label}"><span class="num">${d}</span><canvas class="mini" width="64" height="64"></canvas>${tag}</button>`;
    }
    const trailing = (7 - ((startDow + nDays) % 7)) % 7; // fill the last week
    html += `<div class="blank"></div>`.repeat(trailing);

    const grid = byId("calGrid");
    grid.innerHTML = html;
    grid.querySelectorAll<HTMLButtonElement>(".day").forEach((btn) => {
      const info = this.days.get(btn.dataset.key ?? "");
      const canvas = btn.querySelector("canvas");
      if (info && canvas) drawMoon(canvas, info.lit, info.waxing);
    });

    const firstEvent = events.keys().next().value as string | undefined;
    this.select(this.days.has(this.selected) ? this.selected : firstEvent ?? `${prefix}-01`);
  }

  private select(key: string): void {
    this.selected = key;
    byId("calGrid").querySelectorAll<HTMLElement>(".day").forEach((b) => {
      b.classList.toggle("sel", b.dataset.key === key);
      b.setAttribute("aria-pressed", String(b.dataset.key === key));
    });
    const info = this.days.get(key);
    if (!info) return;
    const dayText = fmt(istDate(this.year, this.month, info.day, 12), { weekday: "long", day: "numeric", month: "long" });
    byId("calInfo").innerHTML = info.event
      ? `<b>${dayText}</b> · <span class="nw">${PHASE_NAME[info.event.kind]}</span> <span class="nw">at ${fmtTime(info.event.date)} IST</span>` +
        (info.size ? ` · <span class="nw">${SIZE_NAME[info.size]}, ${formatKm(moonDistance(info.event.date))} away</span>` : "")
      : `<b>${dayText}</b> · <span class="nw">${phaseName(info.lit, info.waxing)}</span> · <span class="nw">${Math.round(info.lit * 100)}% lit at 8 pm</span>`;
  }
}
