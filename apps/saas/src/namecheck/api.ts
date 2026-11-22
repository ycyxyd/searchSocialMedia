import type { Request } from "express";
import type { NameCheckBatch, NameCheckDomains, NameCheckStart } from "wasp/server/api";
import { env } from "wasp/server";
import { isUserPro } from "../mobile/entitlement";
import { RateLimiter } from "./rateLimit";
import {
  allIds,
  isOptedOut,
  parseUsername,
  popularIds,
  ruleSetVersion,
  rulesFor,
  runChecks,
  runDomainChecks,
  today,
  verifyFullScanToken,
  fullScanToken,
} from "./service";

// Batches of up to 40 sites. A full scan is about 16 batches.
const anonLimiter = new RateLimiter(60, 10 * 60_000);
const userLimiter = new RateLimiter(400, 10 * 60_000);

function clientIp(req: Request): string {
  const fly = req.headers["fly-client-ip"];
  if (typeof fly === "string" && fly) return fly;
  return req.ip ?? "unknown";
}

function allow(req: Request, userId: string | undefined): boolean {
  return userId ? userLimiter.take(`u:${userId}`) : anonLimiter.take(`ip:${clientIp(req)}`);
}

/**
 * POST /api/check/start  { username, scope: "popular" | "full" }
 * Returns the site ids to check and, for full scans, a token for the batches.
 * Full scans need an account: Pro is unlimited, free accounts get a daily quota.
 */
export const nameCheckStart: NameCheckStart = async (req, res, context) => {
  const username = parseUsername(req.body?.username);
  if (!username) return res.status(400).json({ error: "invalid_username" });
  if (isOptedOut(username)) return res.status(451).json({ error: "excluded" });

  const user = context.user;
  if (req.body?.scope !== "full") {
    return res.json({ username, ids: popularIds, rulesVersion: ruleSetVersion, scope: "popular" });
  }
  if (!user) return res.status(401).json({ error: "login_required" });

  if (!isUserPro(user)) {
    const day = today();
    const used = user.fullScansDay === day ? user.fullScansCount : 0;
    const limit = env.NAMECHECK_FREE_FULL_SCANS_PER_DAY;
    if (used >= limit) return res.status(402).json({ error: "limit", limit });
    await context.entities.User.update({
      where: { id: user.id },
      data: { fullScansDay: day, fullScansCount: used + 1 },
    });
  }
  return res.json({
    username,
    ids: allIds,
    rulesVersion: ruleSetVersion,
    scope: "full",
    token: fullScanToken(user.id, username),
  });
};

/** POST /api/check/batch  { username, ids: string[] (max 40), token? } */
export const nameCheckBatch: NameCheckBatch = async (req, res, context) => {
  const username = parseUsername(req.body?.username);
  if (!username) return res.status(400).json({ error: "invalid_username" });
  if (isOptedOut(username)) return res.status(451).json({ error: "excluded" });

  const rules = rulesFor(req.body?.ids);
  if (!rules) return res.status(400).json({ error: "invalid_ids" });

  const needsToken = rules.some((r) => !r.popular);
  if (needsToken) {
    const subject = context.user?.id;
    if (!subject || !verifyFullScanToken(req.body?.token, subject, username)) {
      return res.status(403).json({ error: "full_scan_not_unlocked" });
    }
  }
  if (!allow(req, context.user?.id)) return res.status(429).json({ error: "rate_limited" });

  const results = await runChecks(username, rules);
  res.setHeader("Cache-Control", "no-store");
  return res.json({ results });
};

/** POST /api/check/domains  { username } */
export const nameCheckDomains: NameCheckDomains = async (req, res, context) => {
  const username = parseUsername(req.body?.username);
  if (!username) return res.status(400).json({ error: "invalid_username" });
  if (!allow(req, context.user?.id)) return res.status(429).json({ error: "rate_limited" });
  return res.json({ results: await runDomainChecks(username) });
};
