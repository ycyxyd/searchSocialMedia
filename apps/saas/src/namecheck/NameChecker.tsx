import { useMemo, useRef, useState, type FormEvent } from "react";
import { HTTPError } from "ky";
import { api } from "wasp/client/api";
import { useAuth } from "wasp/client/auth";
import { Link as WaspRouterLink, routes } from "wasp/client/router";
import { Button } from "../client/components/ui/button";
import { Input } from "../client/components/ui/input";
import { Progress } from "../client/components/ui/progress";
import { totalSiteCount } from "../gns-core/platforms";
import type { DomainResult } from "../gns-core/domains";
import type { SiteResult, Status } from "../gns-core/types";
import { isValidUsername, normalizeUsername } from "../gns-core/username";
import { isUserPro } from "../mobile/entitlement";

const BATCH = 40;
const PARALLEL = 2;
const TRADEMARK_LINKS = [
  { label: "DPMA (Germany)", href: "https://register.dpma.de/DPMAregister/marke/basis" },
  { label: "EUIPO (EU)", href: "https://euipo.europa.eu/eSearch/" },
  { label: "WIPO Brand Database", href: "https://branddb.wipo.int/" },
  { label: "USPTO (USA)", href: "https://tmsearch.uspto.gov/search/search-information" },
];

type Notice =
  | { kind: "invalid" }
  | { kind: "excluded" }
  | { kind: "login" }
  | { kind: "limit"; limit?: number }
  | { kind: "error" }
  | null;

interface StartResponse {
  username: string;
  ids: string[];
  scope: "popular" | "full";
  token?: string;
}

const statusOrder: Record<Status, number> = { available: 0, taken: 1, uncertain: 2, invalid: 3 };

async function readError(err: unknown): Promise<{ status: number; error?: string; limit?: number }> {
  if (err instanceof HTTPError) {
    const body = (await err.response.json().catch(() => ({}))) as { error?: string; limit?: number };
    return { status: err.response.status, ...body };
  }
  return { status: 0 };
}

export function NameChecker({ highlightId, initialName = "" }: { highlightId?: string; initialName?: string }) {
  const { data: user } = useAuth();
  const isPro = isUserPro(user);
  const [input, setInput] = useState(initialName);
  const [checkedName, setCheckedName] = useState<string | null>(null);
  const [scope, setScope] = useState<"popular" | "full">("popular");
  const [results, setResults] = useState<SiteResult[]>([]);
  const [domains, setDomains] = useState<DomainResult[]>([]);
  const [total, setTotal] = useState(0);
  const [running, setRunning] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [showUnclear, setShowUnclear] = useState(false);
  const runId = useRef(0);

  async function run(name: string, wanted: "popular" | "full") {
    const id = ++runId.current;
    setNotice(null);
    setRunning(true);
    setResults([]);
    setShowUnclear(false);
    setCheckedName(name);
    if (wanted === "popular") {
      setDomains([]);
      api
        .post("api/check/domains", { json: { username: name } })
        .json<{ results: DomainResult[] }>()
        .then((r) => runId.current === id && setDomains(r.results))
        .catch(() => undefined);
    }
    try {
      const start = await api.post("api/check/start", { json: { username: name, scope: wanted } }).json<StartResponse>();
      setScope(start.scope);
      setTotal(start.ids.length);
      const chunks: string[][] = [];
      for (let i = 0; i < start.ids.length; i += BATCH) chunks.push(start.ids.slice(i, i + BATCH));
      let next = 0;
      const worker = async () => {
        while (next < chunks.length && runId.current === id) {
          const ids = chunks[next++]!;
          const r = await api
            .post("api/check/batch", { json: { username: name, ids, token: start.token }, timeout: 120_000 })
            .json<{ results: SiteResult[] }>();
          if (runId.current === id) setResults((prev) => [...prev, ...r.results]);
        }
      };
      await Promise.all(Array.from({ length: PARALLEL }, worker));
    } catch (err) {
      const e = await readError(err);
      if (e.error === "excluded") setNotice({ kind: "excluded" });
      else if (e.error === "login_required") setNotice({ kind: "login" });
      else if (e.error === "limit") setNotice({ kind: "limit", limit: e.limit });
      else setNotice({ kind: "error" });
    } finally {
      if (runId.current === id) setRunning(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const name = normalizeUsername(input);
    if (!isValidUsername(name)) {
      setNotice({ kind: "invalid" });
      return;
    }
    void run(name, isPro ? "full" : "popular");
  }

  const sorted = useMemo(() => {
    const list = [...results].sort(
      (a, b) =>
        Number(b.siteId === highlightId) - Number(a.siteId === highlightId) ||
        statusOrder[a.status] - statusOrder[b.status] ||
        a.name.localeCompare(b.name),
    );
    return {
      clear: list.filter((r) => r.status === "available" || r.status === "taken"),
      unclear: list.filter((r) => r.status === "uncertain"),
      counts: {
        available: list.filter((r) => r.status === "available").length,
        taken: list.filter((r) => r.status === "taken").length,
        uncertain: list.filter((r) => r.status === "uncertain").length,
      },
    };
  }, [results, highlightId]);

  const done = results.length;
  return (
    <div className="mx-auto w-full max-w-3xl">
      <form onSubmit={onSubmit} className="flex gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="your-name"
          aria-label="Username to check"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={40}
          className="h-12 text-lg"
        />
        <Button type="submit" size="lg" className="h-12" disabled={running}>
          {running ? "Checking..." : "Check"}
        </Button>
      </form>
      <p className="text-muted-foreground mt-2 text-xs">
        Only availability is checked. Profile content is never read or stored.
      </p>

      {notice && <NoticeBox notice={notice} />}

      {checkedName && (
        <section className="mt-8">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-semibold">
              @{checkedName}{" "}
              <span className="text-muted-foreground text-sm font-normal">
                {scope === "full" ? `all ${total} sites` : "popular platforms"}
              </span>
            </h2>
            <span className="text-muted-foreground text-sm">
              {sorted.counts.available} available, {sorted.counts.taken} taken, {sorted.counts.uncertain} unclear
            </span>
          </div>
          {running && total > 0 && (
            <div className="mb-4">
              <Progress value={(done / total) * 100} />
              <p className="text-muted-foreground mt-1 text-xs">
                Checking {done} of {total} sites
              </p>
            </div>
          )}

          <ul className="divide-border divide-y rounded-lg border">
            {sorted.clear.map((r) => (
              <ResultRow key={r.siteId} r={r} highlight={r.siteId === highlightId} />
            ))}
          </ul>

          {sorted.unclear.length > 0 && (
            <div className="mt-4">
              <button className="text-muted-foreground text-sm underline" onClick={() => setShowUnclear((v) => !v)}>
                {showUnclear ? "Hide unclear" : `Show ${sorted.unclear.length} unclear`}
              </button>
              {showUnclear && (
                <>
                  <p className="text-muted-foreground mt-2 text-xs">
                    These sites blocked the check or answer the same for every name. Open the site to see for yourself.
                  </p>
                  <ul className="divide-border mt-2 divide-y rounded-lg border">
                    {sorted.unclear.map((r) => (
                      <ResultRow key={r.siteId} r={r} />
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}

          {!running && scope === "popular" && (
            <FullScanCta
              signedIn={!!user}
              onRun={() => checkedName && run(checkedName, "full")}
            />
          )}

          {domains.length > 0 && (
            <div className="mt-8">
              <h3 className="mb-2 font-semibold">Domains</h3>
              <div className="flex flex-wrap gap-2">
                {domains.map((d) => (
                  <span
                    key={d.domain}
                    className={
                      "rounded-full border px-3 py-1 text-sm " +
                      (d.status === "available"
                        ? "border-green-600 text-green-700 dark:text-green-400"
                        : d.status === "taken"
                          ? "text-muted-foreground"
                          : "border-amber-500 text-amber-600")
                    }
                  >
                    {d.domain} {d.status === "available" ? "free" : d.status === "taken" ? "taken" : "?"}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8">
            <h3 className="mb-1 font-semibold">Trademarks</h3>
            <p className="text-muted-foreground mb-2 text-sm">
              Before you build a brand, check the official trademark registers.
            </p>
            <div className="flex flex-wrap gap-3 text-sm">
              {TRADEMARK_LINKS.map((l) => (
                <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="underline">
                  {l.label}
                </a>
              ))}
            </div>
          </div>

          <p className="text-muted-foreground mt-8 text-xs">
            Automatic checks can be wrong. Confirm on the site before you rely on a result.
          </p>
        </section>
      )}
    </div>
  );
}

function ResultRow({ r, highlight }: { r: SiteResult; highlight?: boolean }) {
  const available = r.status === "available";
  const href = available ? (r.main ?? r.url) : r.url;
  return (
    <li className={"flex items-center justify-between gap-3 px-4 py-3 " + (highlight ? "bg-accent/40" : "")}>
      <span className="font-medium">{r.name}</span>
      <span className="flex items-center gap-3">
        <span
          className={
            "text-sm " +
            (available
              ? "font-semibold text-green-700 dark:text-green-400"
              : r.status === "taken"
                ? "text-muted-foreground"
                : "text-amber-600")
          }
        >
          {available ? "Available" : r.status === "taken" ? "Taken" : "Unclear"}
        </span>
        <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="text-sm underline">
          {available ? "Sign up" : "Open"}
        </a>
      </span>
    </li>
  );
}

function FullScanCta({ signedIn, onRun }: { signedIn: boolean; onRun: () => void }) {
  return (
    <div className="bg-muted/40 mt-6 rounded-lg border p-4">
      <p className="font-medium">Check all {totalSiteCount} sites</p>
      {signedIn ? (
        <>
          <p className="text-muted-foreground mt-1 text-sm">
            Free accounts get a few full scans per day. Pro has unlimited full scans.
          </p>
          <div className="mt-3 flex gap-2">
            <Button onClick={onRun}>Run full scan</Button>
            <WaspRouterLink to={routes.PricingPageRoute.to}>
              <Button variant="outline">Get Pro</Button>
            </WaspRouterLink>
          </div>
        </>
      ) : (
        <>
          <p className="text-muted-foreground mt-1 text-sm">
            Create a free account to run full scans. The same account works in the iPhone and Android app.
          </p>
          <div className="mt-3 flex gap-2">
            <WaspRouterLink to={routes.SignupRoute.to}>
              <Button>Create free account</Button>
            </WaspRouterLink>
            <WaspRouterLink to={routes.LoginRoute.to}>
              <Button variant="outline">Log in</Button>
            </WaspRouterLink>
          </div>
        </>
      )}
    </div>
  );
}

function NoticeBox({ notice }: { notice: NonNullable<Notice> }) {
  const text: Record<NonNullable<Notice>["kind"], string> = {
    invalid: "Use 1 to 40 letters, numbers, dots, hyphens or underscores.",
    excluded: "The owner of this name asked us not to check it.",
    login: "Please log in to run a full scan.",
    limit: "Today's free full scans are used up. Pro has unlimited full scans.",
    error: "Something went wrong. Please try again in a moment.",
  };
  return (
    <div className="mt-4 rounded-md border border-amber-500/50 bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
      {text[notice.kind]}
      {notice.kind === "limit" && (
        <>
          {" "}
          <WaspRouterLink to={routes.PricingPageRoute.to} className="underline">
            See plans
          </WaspRouterLink>
        </>
      )}
    </div>
  );
}
