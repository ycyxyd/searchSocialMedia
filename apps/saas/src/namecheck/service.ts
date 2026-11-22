import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { ProxyAgent, fetch as undiciFetch } from "undici";
import { env } from "wasp/server";
import {
  bundledRuleSet,
  checkDomains,
  checkUsername,
  isValidUsername,
  normalizeUsername,
  selectRules,
  type DomainResult,
  type Rule,
  type SiteResult,
} from "../gns-core";

export const BATCH_MAX = 40;

const rulesById = new Map(bundledRuleSet.rules.map((r) => [r.id, r]));
export const popularIds = selectRules(bundledRuleSet, "popular").map((r) => r.id);
export const allIds = bundledRuleSet.rules.map((r) => r.id);
export const ruleSetVersion = bundledRuleSet.version;

// Tokens that unlock a full scan for one user, one name and one day.
// The secret lives in memory: after a restart a running scan simply restarts.
const TOKEN_SECRET = randomBytes(32);

export function today(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

// Hashes from the shipped rule set plus NAMECHECK_OPT_OUT_SHA256 (comma separated) for immediate effect.
const optOut = new Set(
  [...(bundledRuleSet.optOut ?? []), ...env.NAMECHECK_OPT_OUT_SHA256.split(",")]
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean),
);

export function isOptedOut(username: string): boolean {
  return optOut.has(sha256(username.toLowerCase()));
}

export function parseUsername(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const name = normalizeUsername(input);
  return isValidUsername(name) ? name : null;
}

export function fullScanToken(subject: string, username: string, day = today()): string {
  return createHmac("sha256", TOKEN_SECRET).update(`${subject}|${username.toLowerCase()}|${day}`).digest("hex");
}

export function verifyFullScanToken(token: unknown, subject: string, username: string): boolean {
  if (typeof token !== "string" || token.length !== 64) return false;
  const expected = Buffer.from(fullScanToken(subject, username), "hex");
  const given = Buffer.from(token, "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export function rulesFor(ids: unknown): Rule[] | null {
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > BATCH_MAX) return null;
  const rules: Rule[] = [];
  for (const id of ids) {
    const rule = typeof id === "string" ? rulesById.get(id) : undefined;
    if (rule) rules.push(rule);
  }
  return rules.length > 0 ? rules : null;
}

const proxyAgent = env.NAMECHECK_PROXY_URL ? new ProxyAgent(env.NAMECHECK_PROXY_URL) : null;

// undici's own fetch is used with the proxy so the dispatcher and fetch come from the same version.
const outgoingFetch: typeof fetch = proxyAgent
  ? ((input, init) =>
      undiciFetch(String(input), {
        ...(init as Record<string, unknown>),
        dispatcher: proxyAgent,
      } as Parameters<typeof undiciFetch>[1]) as unknown as Promise<Response>)
  : fetch;

/** Runs the checks. Results contain status only; no page content leaves this function. */
export function runChecks(username: string, rules: Rule[]): Promise<SiteResult[]> {
  return checkUsername(username, rules, { fetchImpl: outgoingFetch, concurrency: 8, timeoutMs: 10_000 });
}

export function runDomainChecks(username: string): Promise<DomainResult[]> {
  // RDAP is public registry data and does not need the proxy.
  return checkDomains(username);
}
