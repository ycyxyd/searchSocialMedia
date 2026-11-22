import { isValidUsername } from "./username";

const PREFIXES = ["the", "its", "hey", "iam", "get", "real"];
const SUFFIXES = ["hq", "official", "app", "studio", "lab", "io", "co", "daily", "tv", "x"];

/**
 * Variations of a name to try when the original is taken.
 * Deterministic, offline, no AI service involved.
 */
export function nameIdeas(base: string, max = 24): string[] {
  const core = base.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!core) return [];
  const out: string[] = [];
  const add = (s: string) => {
    if (s !== base.toLowerCase() && isValidUsername(s) && s.length <= 30 && !out.includes(s)) out.push(s);
  };
  add(`${core}_`);
  add(`_${core}`);
  add(`${core}.${"official"}`);
  for (const s of SUFFIXES) add(`${core}${s}`);
  for (const p of PREFIXES) add(`${p}${core}`);
  for (const s of SUFFIXES.slice(0, 3)) add(`${core}_${s}`);
  add(`${core}${new Date().getFullYear() % 100}`);
  return out.slice(0, max);
}
