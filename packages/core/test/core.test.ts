import { describe, expect, it } from "vitest";
import vectors from "./vectors.json";
import {
  bundledRuleSet,
  checkDomains,
  checkUsername,
  classify,
  decoyUsername,
  isValidUsername,
  nameIdeas,
  newerRuleSet,
  normalizeUsername,
  parseRuleSet,
  selectRules,
  toDomainLabel,
  type Rule,
} from "../src";

const rules = vectors.rules as unknown as Record<string, Rule>;

describe("classify (shared vectors)", () => {
  for (const c of vectors.cases) {
    it(`${c.rule} ${c.status} ${JSON.stringify(c.body).slice(0, 30)} -> ${c.expect}`, () => {
      const rule = rules[c.rule]!;
      expect(classify(rule, { status: c.status, body: c.body, redirected: false }).status).toBe(c.expect);
    });
  }
});

describe("classify redirect rules", () => {
  const rule: Rule = { id: "r", name: "R", url: "https://r.test/{username}", check: "redirect", tier: 1, category: "other" };
  it("followed redirect means available", () => {
    expect(classify(rule, { status: 200, body: "", redirected: true }).status).toBe("available");
  });
  it("direct 200 means taken", () => {
    expect(classify(rule, { status: 200, body: "", redirected: false }).status).toBe("taken");
  });
  it("blocked stays uncertain", () => {
    expect(classify(rule, { status: 403, body: "", redirected: true }).status).toBe("uncertain");
  });
});

// Fake network: alice exists everywhere it can, "always" answers 200 for any name.
function fakeFetch(): typeof fetch {
  return (async (input: RequestInfo | URL) => {
    const url = new URL(String(input));
    const path = url.pathname;
    const mk = (status: number, body = "", finalUrl = url.toString()) => {
      const r = new Response(status === 204 ? null : body, { status });
      Object.defineProperty(r, "url", { value: finalUrl });
      return r;
    };
    switch (url.host) {
      case "s.test":
        return mk(path === "/alice" ? 200 : 404);
      case "m.test":
        return mk(200, path === "/u/alice" ? '{"name": "alice"}' : "Not Found");
      case "r.test":
        return path === "/alice" ? mk(200) : mk(200, "", "https://r.test/");
      case "always.test":
        return mk(200);
      case "slow.test":
        return new Promise<Response>(() => {});
      case "rdap.org":
        return mk(path.endsWith("/taken.com") ? 200 : 404);
      default:
        return mk(500);
    }
  }) as typeof fetch;
}

const R = (id: string, check: Rule["check"], url: string, extra: Partial<Rule> = {}): Rule => ({
  id, name: id.toUpperCase(), url, check, tier: 1, category: "social", ...extra,
});

describe("checkUsername", () => {
  const set = [
    R("s", "status", "https://s.test/{username}"),
    R("m", "message", "https://m.test/u/{username}", { presence: ['"name":'], absence: ["Not Found"] }),
    R("r", "redirect", "https://r.test/{username}"),
  ];

  it("finds taken and available", async () => {
    const fetchImpl = fakeFetch();
    const taken = await checkUsername("alice", set, { fetchImpl });
    const free = await checkUsername("bob", set, { fetchImpl });
    expect(taken.map((r) => r.status)).toEqual(["taken", "taken", "taken"]);
    expect(free.map((r) => r.status)).toEqual(["available", "available", "available"]);
  });

  it("decoy turns an always-yes site into uncertain", async () => {
    const [r] = await checkUsername("alice", [R("al", "status", "https://always.test/{username}")], { fetchImpl: fakeFetch() });
    expect(r?.status).toBe("uncertain");
    expect(r?.reason).toBe("indistinguishable");
  });

  it("times out as uncertain", async () => {
    const [r] = await checkUsername("alice", [R("sl", "status", "https://slow.test/{username}")], {
      fetchImpl: fakeFetch(),
      timeoutMs: 20,
    });
    expect(r).toMatchObject({ status: "uncertain", reason: "timeout" });
  });

  it("skips names outside the site format", async () => {
    const [r] = await checkUsername("Al", [R("x", "status", "https://s.test/{username}", { regex: "^[a-z]{3,}$" })], {
      fetchImpl: fakeFetch(),
    });
    expect(r?.status).toBe("invalid");
  });

  it("reports progress and keeps order", async () => {
    const seen: string[] = [];
    const res = await checkUsername("alice", set, { fetchImpl: fakeFetch(), concurrency: 2, onResult: (x) => seen.push(x.siteId) });
    expect(res.map((r) => r.siteId)).toEqual(["s", "m", "r"]);
    expect(seen.sort()).toEqual(["m", "r", "s"]);
  });

  it("results carry no profile content", async () => {
    const [r] = await checkUsername("alice", [set[1]!], { fetchImpl: fakeFetch() });
    expect(Object.keys(r!).sort()).toEqual(["category", "main", "name", "reason", "siteId", "status", "url"]);
  });
});

describe("usernames", () => {
  it("validates", () => {
    for (const ok of ["alice", "a", "a.b", "a_b-c", "_x_", "A1"]) expect(isValidUsername(ok)).toBe(true);
    for (const bad of ["", ".a", "a.", "a..b", "a b", "a/b", "x".repeat(41), "ä"]) expect(isValidUsername(bad)).toBe(false);
  });
  it("normalizes", () => expect(normalizeUsername("  @@alice ")).toBe("alice"));
  it("decoy is random hex", () => expect(decoyUsername()).toMatch(/^zq[0-9a-f]{14}$/));
  it("ideas are valid and exclude the base", () => {
    const ideas = nameIdeas("Alice");
    expect(ideas.length).toBeGreaterThan(10);
    expect(ideas).not.toContain("alice");
    expect(ideas.every(isValidUsername)).toBe(true);
  });
});

describe("domains", () => {
  it("label conversion", () => {
    expect(toDomainLabel("My.Name_x")).toBe("my-name-x");
    expect(toDomainLabel("___")).toBeNull();
  });
  it("rdap status", async () => {
    const res = await checkDomains("taken", ["com", "de"], { fetchImpl: fakeFetch() });
    expect(res).toEqual([
      { domain: "taken.com", status: "taken" },
      { domain: "taken.de", status: "available" },
    ]);
  });
});

describe("rule sets", () => {
  it("bundled set is valid and has popular sites", () => {
    expect(parseRuleSet(bundledRuleSet)).not.toBeNull();
    const popular = selectRules(bundledRuleSet, "popular");
    expect(popular.length).toBeGreaterThan(20);
    expect(selectRules(bundledRuleSet, "full").length).toBeGreaterThan(popular.length);
    expect(selectRules(bundledRuleSet, "full", ["dev"]).every((r) => r.category === "dev")).toBe(true);
  });
  it("bundled set contains no sensitive categories", () => {
    const names = bundledRuleSet.rules.map((r) => r.name.toLowerCase());
    for (const bad of ["pornhub", "tinder", "grindr", "onlyfans"]) expect(names).not.toContain(bad);
  });
  it("rejects malformed downloads", () => {
    expect(parseRuleSet({ version: "1", rules: [] })).toBeNull();
    expect(parseRuleSet({ version: "1", rules: [{ id: "x", name: "x", url: "http://x/{username}", check: "status" }] })).toBeNull();
  });
  it("picks the newer version", () => {
    const older = { ...bundledRuleSet, version: "2026.11.01" };
    const newer = { ...bundledRuleSet, version: "2026.11.20" };
    expect(newerRuleSet(older, newer).version).toBe("2026.11.20");
    expect(newerRuleSet(newer, older).version).toBe("2026.11.20");
    expect(newerRuleSet(newer, null).version).toBe("2026.11.20");
  });
});

describe("rule set opt-out list", () => {
  const base = { version: "2026.1.1", count: 1, popular: 0, source: { project: "x", file: "y", sha256: "z" } };
  const rule = { id: "a", name: "A", url: "https://a.example/{username}", check: "status", tier: 1, category: "other" };
  it("accepts a valid hash list", () => {
    expect(parseRuleSet({ ...base, rules: [rule], optOut: ["a".repeat(64)] })).not.toBeNull();
  });
  it("rejects a malformed hash list", () => {
    expect(parseRuleSet({ ...base, rules: [rule], optOut: ["nope"] })).toBeNull();
  });
});
