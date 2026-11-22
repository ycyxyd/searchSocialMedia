import { describe, expect, it } from "vitest";
import { canAddToWatchlist, fullScanAccess, normalizeQuota, today } from "./quota";

const base = {
  isPro: false,
  unlockedNames: new Set<string>(),
  name: "Alice",
  adAvailable: true,
  quota: { day: today(), fullScans: 0 },
  fallbackPerDay: 2,
};

describe("fullScanAccess", () => {
  it("pro always scans", () => expect(fullScanAccess({ ...base, isPro: true, adAvailable: false })).toBe("pro"));
  it("unlocked name stays unlocked, case insensitive", () =>
    expect(fullScanAccess({ ...base, unlockedNames: new Set(["alice"]) })).toBe("unlocked"));
  it("free user with ad watches ad", () => expect(fullScanAccess(base)).toBe("watch_ad"));
  it("no ad falls back within the daily limit", () =>
    expect(fullScanAccess({ ...base, adAvailable: false, quota: { day: today(), fullScans: 1 } })).toBe("fallback"));
  it("no ad and limit used up", () =>
    expect(fullScanAccess({ ...base, adAvailable: false, quota: { day: today(), fullScans: 2 } })).toBe("limit"));
});

describe("quota day reset", () => {
  it("resets on a new day", () => {
    const q = normalizeQuota({ day: "2000-01-01", fullScans: 5 }, new Date("2026-11-22T10:00:00Z"));
    expect(q).toEqual({ day: "2026-11-22", fullScans: 0 });
  });
  it("keeps the same day", () => {
    const now = new Date("2026-11-22T10:00:00Z");
    expect(normalizeQuota({ day: "2026-11-22", fullScans: 1 }, now).fullScans).toBe(1);
  });
});

describe("watchlist limit", () => {
  it("free users get 3", () => {
    expect(canAddToWatchlist(false, 2, 3)).toBe(true);
    expect(canAddToWatchlist(false, 3, 3)).toBe(false);
    expect(canAddToWatchlist(true, 300, 3)).toBe(true);
  });
});
