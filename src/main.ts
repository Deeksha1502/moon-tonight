// Moon Tonight: wires the page together.
import "./styles.css";
import { moonNow } from "./astro/phases";
import { byId } from "./dom";
import { view } from "./state";
import { paramToTime, timeToParam, withTimeParam } from "./url";
import { throttle } from "./throttle";
import type { MoonGlobe } from "./render/globe";
import { drawMoon } from "./render/moonArt";
import { startStars } from "./render/stars";
import { MoonCalendar } from "./ui/calendar";
import { moonDistance, moonScale, renderDistance } from "./ui/distance";
import { renderClock, renderHero } from "./ui/hero";
import { initSlider } from "./ui/slider";
import { renderSky } from "./ui/sky";
import { NasaPhoto } from "./ui/nasaPhoto";

let globe: MoonGlobe | null = null;

const photo = new NasaPhoto((showingPhoto) => {
  byId("globe").hidden = showingPhoto;
  byId("moon").hidden = showingPhoto || globe !== null;
  byId("hint").hidden = showingPhoto;
  byId("reset").style.display = showingPhoto ? "none" : "";
});

/** Redraw the flat 2D moon. Only used when there is no 3D globe (no WebGL). */
function draw2d(): void {
  if (globe || photo.isShowing) return;
  const { lit, waxing } = moonNow(view.get().time);
  const canvas = byId<HTMLCanvasElement>("moon");
  const px = Math.round(canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1)) || 520;
  if (canvas.width !== px) canvas.width = canvas.height = px;
  drawMoon(canvas, lit, waxing);
  const wrap = byId("wrap");
  wrap.style.setProperty("--glow", `${20 + lit * 50}px`);
  wrap.style.setProperty("--glowa", (0.04 + lit * 0.16).toFixed(2));
}
const draw2dLimited = throttle(draw2d, 100); // painting the 2D moon is slow, so at most 10 times a second

/** The moon itself: phase and size. This follows the slider on every frame. */
function renderMoon(): void {
  if (!globe) { draw2dLimited(); return; }
  const { time } = view.get();
  const moon = moonNow(time);
  globe.setSun(moon.lit, moon.waxing);
  globe.setScale(moonScale(moonDistance(time)));
}

/** All the text and diagrams. While the slider is dragged this runs at most every 100 ms. */
const renderText = throttle(() => {
  const { time, live } = view.get();
  const moon = moonNow(time);
  renderHero(moon, time, live);
  renderDistance(time);
  renderSky(time, moon);
}, 100);

/** Draw everything that depends on the viewing time. */
function render(): void {
  renderMoon();
  renderText();
}

const updateClock = (): void => renderClock(new Date());

// NASA photo lookups wait until the slider has been still for a moment, so dragging doesn't start a request per hour.
let photoTimer: number | undefined;
function schedulePhoto(): void {
  window.clearTimeout(photoTimer);
  photoTimer = window.setTimeout(() => {
    const { time, live } = view.get();
    void photo.update(time, live);
  }, 250);
}

/** Keep the address bar in step with the viewing time, so the URL can be shared. */
function writeUrl(): void {
  const { time, live } = view.get();
  const search = withTimeParam(window.location.search, timeToParam(time, live));
  if (search === window.location.search) return;
  try {
    history.replaceState(null, "", window.location.pathname + search + window.location.hash);
  } catch {
    // Browsers limit how often the address can change; losing one update is harmless.
  }
}
// Waits until the slider has been still, so dragging doesn't hammer the history API.
let urlTimer: number | undefined;
function syncUrl(): void {
  window.clearTimeout(urlTimer);
  urlTimer = window.setTimeout(writeUrl, 300);
}

// A shared link opens at its time (any date, not just within 30 days of now).
const sharedTime = paramToTime(window.location.search);
if (sharedTime) view.setAnchor(sharedTime);

startStars(byId<HTMLCanvasElement>("sky"));
updateClock();
render();
view.subscribe(() => {
  render();
  schedulePhoto();
  syncUrl();
});
initSlider();
new MoonCalendar();

// Load three.js and build the 3D globe after the first paint, so the page appears instantly.
window.setTimeout(async () => {
  const { MoonGlobe } = await import("./render/globe");
  globe = MoonGlobe.create(byId("globe"));
  if (!globe) return;
  byId("moon").hidden = true;
  byId("spin").hidden = false;
  const resetBtn = byId("reset");
  resetBtn.addEventListener("click", () => globe?.reset());
  window.setInterval(() => { resetBtn.hidden = !globe?.isTurned(); }, 250);
  render();
}, 30);

void photo.update(view.get().time).then(render);
window.setInterval(() => {
  updateClock();
  view.tick(); // while live, this re-renders the page (and photo) through the subscription
}, 30000);
