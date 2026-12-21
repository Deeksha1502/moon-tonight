import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { throttle } from "./throttle";

describe("throttle", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it("runs the first call at once and folds a burst into one trailing run", () => {
    const fn = vi.fn();
    const t = throttle(fn, 100);
    t();
    expect(fn).toHaveBeenCalledTimes(1);
    for (let i = 0; i < 10; i++) { vi.advanceTimersByTime(5); t(); }
    expect(fn).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledTimes(2); // the trailing run
    vi.advanceTimersByTime(500);
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("never runs more than once per interval during a long drag", () => {
    const fn = vi.fn();
    const t = throttle(fn, 100);
    for (let ms = 0; ms < 1000; ms += 16) { t(); vi.advanceTimersByTime(16); }
    vi.advanceTimersByTime(100);
    expect(fn.mock.calls.length).toBeLessThanOrEqual(11);
    expect(fn.mock.calls.length).toBeGreaterThanOrEqual(9);
  });

  it("runs again straight away after a quiet period", () => {
    const fn = vi.fn();
    const t = throttle(fn, 100);
    t();
    vi.advanceTimersByTime(500);
    t();
    expect(fn).toHaveBeenCalledTimes(2);
  });
});
