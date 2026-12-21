// The one shared "viewing time" the page draws from.
// Live mode follows the real clock; otherwise the time is fixed (slider or calendar tap).
// Changes are batched: subscribers run at most once per animation frame, with the latest state.

/** The slider reaches this many days either side of the anchor. */
export const RANGE_DAYS = 30;
export const STEP_MS = 3600000; // slider moves in 1-hour steps
const DAY_MS = 86400000;

export interface ViewState {
  /** The moment the page is showing. */
  readonly time: Date;
  /** Centre of the slider's range: now when live, or 8 pm IST of a tapped day. */
  readonly anchor: Date;
  /** True while the page follows the real clock. */
  readonly live: boolean;
}

type Listener = (state: ViewState) => void;

export interface ViewStore {
  get(): ViewState;
  /** Run `fn` after changes, once per frame. Returns a function that stops listening. */
  subscribe(fn: Listener): () => void;
  /** Show a fixed moment (clamped to the slider range). Leaves live mode. */
  setTime(date: Date): void;
  /** Centre the slider on `date` and show it. Leaves live mode. */
  setAnchor(date: Date): void;
  /** Return to live mode. */
  backToNow(): void;
  /** Re-read the real clock. Does nothing unless live. */
  tick(): void;
}

/** `now` and `schedule` are injectable so tests don't need a browser. */
export function createViewStore(
  now: () => Date = () => new Date(),
  schedule: (run: () => void) => void =
    typeof requestAnimationFrame === "function" ? (run) => { requestAnimationFrame(run); } : (run) => { setTimeout(run, 0); },
): ViewStore {
  const start = now();
  let state: ViewState = { time: start, anchor: start, live: true };
  const listeners = new Set<Listener>();
  let queued = false;

  function change(next: ViewState): void {
    state = next;
    if (queued) return;
    queued = true;
    schedule(() => {
      queued = false;
      for (const fn of [...listeners]) fn(state);
    });
  }

  return {
    get: () => state,
    subscribe(fn) {
      listeners.add(fn);
      return () => { listeners.delete(fn); };
    },
    setTime(date) {
      const lo = state.anchor.getTime() - RANGE_DAYS * DAY_MS;
      const hi = state.anchor.getTime() + RANGE_DAYS * DAY_MS;
      const t = Math.min(hi, Math.max(lo, date.getTime()));
      change({ ...state, time: new Date(t), live: false });
    },
    setAnchor(date) {
      change({ time: date, anchor: date, live: false });
    },
    backToNow() {
      const n = now();
      change({ time: n, anchor: n, live: true });
    },
    tick() {
      if (!state.live) return;
      const n = now();
      change({ time: n, anchor: n, live: true });
    },
  };
}

/** The store the page uses. */
export const view = createViewStore();
