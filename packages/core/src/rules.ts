import bundled from "../rules/app-rules.json";
import type { Category, Rule, RuleSet } from "./types";

export const bundledRuleSet = bundled as RuleSet;

export type Scope = "popular" | "full";

export function selectRules(set: RuleSet, scope: Scope, categories?: Category[]): Rule[] {
  let rules = scope === "popular" ? set.rules.filter((r) => r.popular) : set.rules;
  if (categories && categories.length > 0) {
    const wanted = new Set(categories);
    rules = rules.filter((r) => wanted.has(r.category));
  }
  return rules;
}

/** Shape check for rule sets downloaded at runtime. Returns null when invalid. */
export function parseRuleSet(data: unknown): RuleSet | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Partial<RuleSet>;
  if (typeof d.version !== "string" || !Array.isArray(d.rules) || d.rules.length === 0) return null;
  const ok = d.rules.every(
    (r) =>
      r &&
      typeof r.id === "string" &&
      typeof r.name === "string" &&
      typeof r.url === "string" &&
      r.url.includes("{username}") &&
      r.url.startsWith("https://") &&
      (r.check === "status" || r.check === "message" || r.check === "redirect"),
  );
  const optOutOk =
    d.optOut === undefined || (Array.isArray(d.optOut) && d.optOut.every((h) => typeof h === "string" && /^[0-9a-f]{64}$/i.test(h)));
  return ok && optOutOk ? (d as RuleSet) : null;
}

/** Newer version wins. Versions are dates like 2026.11.11. */
export function newerRuleSet(a: RuleSet, b: RuleSet | null): RuleSet {
  if (!b) return a;
  return b.version.localeCompare(a.version, "en", { numeric: true }) > 0 ? b : a;
}
