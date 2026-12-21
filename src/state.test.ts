import { describe, expect, it, vi } from "vitest";
import { createViewStore, RANGE_DAYS } from "./state";
import { istDate, istKey } from "./time";

/** A store with a fake clock and a scheduler we trigger by hand (one call = one frame). */
function setup(startMs = Date.UTC(2026, 10, 24, 12, 0)) {
  let clock = startMs;
  const frames: Array<() => void> = [];
  const store = createViewStore(() => new Date(clock), (run) => { frames.push(run); });
  return {
    store,
    advance: (ms: number) => { clock += ms; },
    flush: () => frames.splice(0).forEach((f) => f()),
    pending: () => frames.length,
  };
}

describe("viewing time: live vs fixed", () => {
  it("starts live at the current time", () => {
    const { store } = setup();
    expect(store.get().live).toBe(true);
    expect(store.get().time.getTime()).toBe(Date.UTC(2026, 10, 24, 12, 0));
  });

  it("follows the clock on tick while live", () => {
    const { store, advance } = setup();
    advance(30000);
    store.tick();
    expect(store.get().time.getTime()).toBe(Date.UTC(2026, 10, 24, 12, 0, 30));
    expect(store.get().anchor.getTime()).toBe(store.get().time.getTime());
  });

  it("freezes when a time is set, and ignores tick", () => {
    const { store, advance } = setup();
    const target = new Date(Date.UTC(2026, 10, 26, 12, 0));
    store.setTime(target);
    advance(3600000);
    store.tick();
    expect(store.get().live).toBe(false);
    expect(store.get().time.getTime()).toBe(target.getTime());
  });

  it("Back to now returns to live at the real time", () => {
    const { store, advance } = setup();
    store.setTime(new Date(Date.UTC(2026, 10, 26)));
    advance(7200000);
    store.backToNow();
    expect(store.get().live).toBe(true);
    expect(store.get().time.getTime()).toBe(Date.UTC(2026, 10, 24, 14, 0));
  });
});

describe("viewing time: anchor and range", () => {
  it("clamps the time to ±30 days around the anchor", () => {
    const { store } = setup();
    const anchor = store.get().anchor.getTime();
    store.setTime(new Date(anchor + 99 * 86400000));
    expect(store.get().time.getTime()).toBe(anchor + RANGE_DAYS * 86400000);
    store.setTime(new Date(anchor - 99 * 86400000));
    expect(store.get().time.getTime()).toBe(anchor - RANGE_DAYS * 86400000);
  });

  it("a new anchor recentres the range and leaves live mode", () => {
    const { store } = setup();
    const eight = istDate(2026, 11, 3, 20);
    store.setAnchor(eight);
    expect(store.get()).toMatchObject({ live: false });
    expect(store.get().anchor.getTime()).toBe(eight.getTime());
    expect(store.get().time.getTime()).toBe(eight.getTime());
    store.setTime(new Date(eight.getTime() + 40 * 86400000));
    expect(store.get().time.getTime()).toBe(eight.getTime() + RANGE_DAYS * 86400000);
  });

  it("crosses midnight IST correctly", () => {
    const { store } = setup();
    store.setAnchor(istDate(2026, 11, 3, 23)); // 3 Dec, 11 pm IST
    store.setTime(new Date(store.get().time.getTime() + 3600000));
    expect(istKey(store.get().time)).toBe("2026-12-04");
  });
});

describe("viewing time: batching", () => {
  it("runs subscribers once per frame with the latest state", () => {
    const { store, flush, pending } = setup();
    const seen = vi.fn();
    store.subscribe(seen);
    for (let h = 1; h <= 5; h++) store.setTime(new Date(Date.UTC(2026, 10, 24, 12 + h)));
    expect(seen).not.toHaveBeenCalled();
    expect(pending()).toBe(1);
    flush();
    expect(seen).toHaveBeenCalledTimes(1);
    expect(seen.mock.calls[0][0].time.getTime()).toBe(Date.UTC(2026, 10, 24, 17));
  });

  it("stops calling a subscriber after unsubscribe", () => {
    const { store, flush } = setup();
    const seen = vi.fn();
    const off = store.subscribe(seen);
    off();
    store.backToNow();
    flush();
    expect(seen).not.toHaveBeenCalled();
  });
});
