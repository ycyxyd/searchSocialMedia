import type { Category, SiteResult, Status } from "@gns/core";

/** Pure helpers for the results list, kept separate so they can be unit tested. */

const ORDER: Record<Status, number> = { available: 0, taken: 1, invalid: 2, uncertain: 3 };

export function sortResults(results: readonly SiteResult[]): SiteResult[] {
  return [...results].sort((a, b) => ORDER[a.status] - ORDER[b.status] || a.name.localeCompare(b.name));
}

export function countByStatus(results: readonly SiteResult[]): Record<Status, number> {
  const c: Record<Status, number> = { available: 0, taken: 0, uncertain: 0, invalid: 0 };
  for (const r of results) c[r.status] += 1;
  return c;
}

export function categoriesIn(results: readonly SiteResult[]): Category[] {
  return [...new Set(results.map((r) => r.category))].sort();
}

function csvCell(v: string): string {
  return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

/** CSV with one line per site. Values starting with formula characters are prefixed to stay inert in Excel. */
export function toCsv(name: string, results: readonly SiteResult[]): string {
  const safe = (v: string) => (/^[=+\-@]/.test(v) ? `'${v}` : v);
  const lines = ["name,site,category,status,url"];
  for (const r of sortResults(results)) {
    lines.push([name, r.name, r.category, r.status, r.url].map((v) => csvCell(safe(v))).join(","));
  }
  return lines.join("\n") + "\n";
}

export function shareText(name: string, results: readonly SiteResult[], labelAvailable: string): string {
  const free = sortResults(results).filter((r) => r.status === "available").map((r) => r.name);
  return `${name}\n${labelAvailable}: ${free.join(", ")}`;
}
