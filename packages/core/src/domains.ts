import type { Status } from "./types";

export const DEFAULT_TLDS = ["com", "net", "org", "io", "app", "de", "co"] as const;

export interface DomainResult {
  domain: string;
  status: Status;
}

const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

/** Turn a username into a domain label: lowercase, dots and underscores become hyphens. */
export function toDomainLabel(username: string): string | null {
  const label = username.toLowerCase().replace(/[._]+/g, "-").replace(/^-+|-+$/g, "");
  return LABEL.test(label) ? label : null;
}

/**
 * Check registration via RDAP (rdap.org redirects to the registry).
 * 404 = not registered, 200 = registered, anything else = uncertain.
 * Registration status only; no registrant data is read.
 */
export async function checkDomain(
  domain: string,
  opts: { fetchImpl?: typeof fetch; timeoutMs?: number } = {},
): Promise<DomainResult> {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 10_000);
  try {
    const res = await fetchImpl(`https://rdap.org/domain/${domain}`, {
      headers: { Accept: "application/rdap+json" },
      redirect: "follow",
      signal: controller.signal,
    });
    if (res.status === 404) return { domain, status: "available" };
    if (res.status >= 200 && res.status < 300) return { domain, status: "taken" };
    return { domain, status: "uncertain" };
  } catch {
    return { domain, status: "uncertain" };
  } finally {
    clearTimeout(timer);
  }
}

export async function checkDomains(
  username: string,
  tlds: readonly string[] = DEFAULT_TLDS,
  opts: { fetchImpl?: typeof fetch; timeoutMs?: number } = {},
): Promise<DomainResult[]> {
  const label = toDomainLabel(username);
  if (!label) return [];
  return Promise.all(tlds.map((tld) => checkDomain(`${label}.${tld}`, opts)));
}

/** Public trademark search pages. The app only opens these; it does not query them. */
export const TRADEMARK_SEARCH = {
  dpma: "https://register.dpma.de/DPMAregister/marke/basis",
  euipo: "https://euipo.europa.eu/eSearch/",
  wipo: "https://branddb.wipo.int/",
  uspto: "https://tmsearch.uspto.gov/search/search-information",
} as const;
