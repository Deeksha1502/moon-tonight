import { describe, expect, it } from "vitest";
import { paramToTime, shareUrl, timeToParam, withTimeParam } from "./url";

describe("timeToParam", () => {
  it("is null while live", () => {
    expect(timeToParam(new Date("2026-12-25T14:30:00Z"), true)).toBeNull();
  });
  it("writes UTC to the minute when fixed", () => {
    expect(timeToParam(new Date("2026-12-25T14:30:45Z"), false)).toBe("2026-12-25T14:30Z");
  });
});

describe("paramToTime", () => {
  it("reads a valid time", () => {
    expect(paramToTime("?t=2026-12-25T14:30Z")?.toISOString()).toBe("2026-12-25T14:30:00.000Z");
  });
  it("round-trips with timeToParam", () => {
    const d = new Date("2027-03-01T08:15:00Z");
    expect(paramToTime("?t=" + timeToParam(d, false))?.getTime()).toBe(d.getTime());
  });
  it("returns null when missing, garbage, or without a Z", () => {
    expect(paramToTime("")).toBeNull();
    expect(paramToTime("?t=garbage")).toBeNull();
    expect(paramToTime("?t=2026-12-25T14:30")).toBeNull();
    expect(paramToTime("?t=2026-13-45T99:99Z")).toBeNull();
  });
  it("rejects dates that roll over, like Feb 31", () => {
    expect(paramToTime("?t=2026-02-31T10:00Z")).toBeNull();
  });
  it("rejects years outside 1900 to 2100", () => {
    expect(paramToTime("?t=0001-01-01T00:00Z")).toBeNull();
    expect(paramToTime("?t=9999-01-01T00:00Z")).toBeNull();
    expect(paramToTime("?t=1900-01-01T00:00Z")).not.toBeNull();
    expect(paramToTime("?t=2100-12-31T00:00Z")).not.toBeNull();
  });
});

describe("withTimeParam", () => {
  it("sets, replaces and removes t, keeping other params", () => {
    expect(withTimeParam("", "2026-12-25T14:30Z")).toBe("?t=2026-12-25T14:30Z");
    expect(withTimeParam("?x=1&t=old", "2026-12-25T14:30Z")).toBe("?x=1&t=2026-12-25T14:30Z");
    expect(withTimeParam("?x=1&t=old", null)).toBe("?x=1");
    expect(withTimeParam("?t=old", null)).toBe("");
  });
});

describe("shareUrl", () => {
  it("builds the full link, replacing any old t", () => {
    const page = { origin: "https://x.dev", pathname: "/moon/", search: "?t=old" };
    expect(shareUrl(page, new Date("2026-12-25T14:30:00Z"))).toBe("https://x.dev/moon/?t=2026-12-25T14:30Z");
  });
});
