import { classify, type Verdict } from "./classify";
import type { Rule, SiteResult } from "./types";
import { decoyUsername, matchesSiteFormat } from "./username";

export const DEFAULT_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36",
  "Accept-Language": "en-US,en;q=0.9",
};

const MAX_BODY_CHARS = 1_000_000;

export interface CheckOptions {
  concurrency?: number;
  timeoutMs?: number;
  /** Re-check every "taken" hit with a random name. Default true. */
  verifyTaken?: boolean;
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
  /** Called as each site finishes, for progressive display. */
  onResult?: (result: SiteResult) => void;
  random?: () => number;
}

function buildUrl(template: string, username: string): string {
  return template.split("{username}").join(encodeURIComponent(username));
}

export async function probe(
  rule: Rule,
  username: string,
  opts: Pick<CheckOptions, "fetchImpl" | "timeoutMs" | "signal"> = {},
): Promise<Verdict> {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const target = buildUrl(rule.probe ?? rule.url, username);
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  opts.signal?.addEventListener("abort", onAbort);
  let timer: ReturnType<typeof setTimeout> | undefined;
  // Race as well as abort: some fetch implementations ignore the signal.
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new Error("timeout"));
    }, opts.timeoutMs ?? 12_000);
  });
  try {
    const needBody = rule.check === "message" || rule.errors !== undefined;
    const work = (async () => {
      const res = await fetchImpl(target, {
        method: rule.head && rule.check === "status" ? "HEAD" : "GET",
        headers: { ...DEFAULT_HEADERS, ...(rule.headers ?? {}) },
        redirect: "follow",
        signal: controller.signal,
      });
      let text = "";
      if (needBody) {
        text = await res.text();
        if (text.length > MAX_BODY_CHARS) text = text.slice(0, MAX_BODY_CHARS);
      }
      return { res, text };
    })();
    work.catch(() => undefined);
    const { res, text: body } = await Promise.race([work, deadline]);
    const redirected = res.redirected || (res.url !== "" && stripSlash(res.url) !== stripSlash(target));
    return classify(rule, { status: res.status, body, redirected });
  } catch (err) {
    if (opts.signal?.aborted) return { status: "uncertain", reason: "cancelled" };
    if (controller.signal.aborted) return { status: "uncertain", reason: "timeout" };
    return { status: "uncertain", reason: `network:${(err as Error)?.name ?? "error"}` };
  } finally {
    clearTimeout(timer);
    opts.signal?.removeEventListener("abort", onAbort);
  }
}

function stripSlash(url: string): string {
  return url.replace(/\/+$/, "").toLowerCase();
}

export async function checkSite(rule: Rule, username: string, opts: CheckOptions = {}): Promise<SiteResult> {
  const result: SiteResult = {
    siteId: rule.id,
    name: rule.name,
    url: buildUrl(rule.url, username),
    main: rule.main,
    category: rule.category,
    status: "uncertain",
    reason: "",
  };
  if (!matchesSiteFormat(username, rule.regex)) {
    result.status = "invalid";
    result.reason = "username_format";
    return result;
  }
  const first = await probe(rule, username, opts);
  result.status = first.status;
  result.reason = first.reason;
  if (first.status === "taken" && opts.verifyTaken !== false) {
    const decoy = await probe(rule, decoyUsername(opts.random), opts);
    if (decoy.status === "taken") {
      result.status = "uncertain";
      result.reason = "indistinguishable";
    }
  }
  return result;
}

/** Check one username against many rules with bounded concurrency. Results keep rule order. */
export async function checkUsername(username: string, rules: Rule[], opts: CheckOptions = {}): Promise<SiteResult[]> {
  const limit = Math.max(1, opts.concurrency ?? 12);
  const results: SiteResult[] = new Array(rules.length);
  let next = 0;
  async function worker() {
    while (next < rules.length) {
      const i = next++;
      const rule = rules[i]!;
      const r = await checkSite(rule, username, opts);
      results[i] = r;
      opts.onResult?.(r);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, rules.length) }, worker));
  return results;
}
