/**
 * Free plan logic, kept pure so it can be unit tested.
 *
 * - Popular sites: always free, no ad.
 * - Full scan: Pro, or one rewarded ad per name. If no ad can be loaded the
 *   user still gets a few full scans per day so they are never stuck.
 */
export interface Quota {
  day: string;
  fullScans: number;
}

export function today(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function normalizeQuota(q: Quota, now = new Date()): Quota {
  return q.day === today(now) ? q : { day: today(now), fullScans: 0 };
}

export type FullScanAccess = "pro" | "unlocked" | "watch_ad" | "fallback" | "limit";

export function fullScanAccess(opts: {
  isPro: boolean;
  unlockedNames: ReadonlySet<string>;
  name: string;
  adAvailable: boolean;
  quota: Quota;
  fallbackPerDay: number;
}): FullScanAccess {
  if (opts.isPro) return "pro";
  if (opts.unlockedNames.has(opts.name.toLowerCase())) return "unlocked";
  if (opts.adAvailable) return "watch_ad";
  return opts.quota.fullScans < opts.fallbackPerDay ? "fallback" : "limit";
}

export function canAddToWatchlist(isPro: boolean, current: number, freeLimit: number): boolean {
  return isPro || current < freeLimit;
}
