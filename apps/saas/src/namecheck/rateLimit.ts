/**
 * Small in-memory sliding-window limiter. Good enough for one server instance;
 * with several instances behind a load balancer, move this to Redis or Postgres.
 * Keys are IPs or user ids, never usernames being checked.
 */
export class RateLimiter {
  private hits = new Map<string, number[]>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}

  /** Returns true when the call is allowed and records it. */
  take(key: string, now = Date.now()): boolean {
    const from = now - this.windowMs;
    const list = (this.hits.get(key) ?? []).filter((t) => t > from);
    if (list.length >= this.limit) {
      this.hits.set(key, list);
      return false;
    }
    list.push(now);
    this.hits.set(key, list);
    if (this.hits.size > 50_000) this.prune(from);
    return true;
  }

  private prune(from: number) {
    for (const [k, v] of this.hits) {
      if (!v.some((t) => t > from)) this.hits.delete(k);
    }
  }
}
