import { bundledRuleSet, newerRuleSet, parseRuleSet, type RuleSet } from "@gns/core";
import { CryptoDigestAlgorithm, digestStringAsync } from "expo-crypto";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { rulesUrl } from "./config";
import { storage } from "./storage";

interface RulesValue {
  ruleSet: RuleSet;
  /** True when the owner of this name asked to be excluded (hash list in the rule set). */
  isExcluded: (username: string) => Promise<boolean>;
}

const RulesContext = createContext<RulesValue | null>(null);

/**
 * Uses the rule set shipped with the app, a newer cached one, or a newer one
 * downloaded from RULES_URL. Downloads contain no personal data.
 */
export function RulesProvider({ children }: { children: ReactNode }) {
  const [ruleSet, setRuleSet] = useState<RuleSet>(bundledRuleSet);

  useEffect(() => {
    let alive = true;
    (async () => {
      const cached = parseRuleSet(await storage.getCachedRules());
      let best = newerRuleSet(bundledRuleSet, cached);
      if (alive) setRuleSet(best);
      if (!rulesUrl) return;
      try {
        const res = await fetch(rulesUrl, { headers: { Accept: "application/json" } });
        if (!res.ok) return;
        const remote = parseRuleSet(await res.json());
        if (remote && newerRuleSet(best, remote) === remote) {
          best = remote;
          await storage.setCachedRules(remote);
          if (alive) setRuleSet(remote);
        }
      } catch {
        // Offline or host unavailable: keep the current set.
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const optOut = useMemo(() => new Set((ruleSet.optOut ?? []).map((h) => h.toLowerCase())), [ruleSet]);
  const isExcluded = useCallback(
    async (username: string) => {
      if (optOut.size === 0) return false;
      const hash = await digestStringAsync(CryptoDigestAlgorithm.SHA256, username.toLowerCase());
      return optOut.has(hash.toLowerCase());
    },
    [optOut],
  );

  const value = useMemo(() => ({ ruleSet, isExcluded }), [ruleSet, isExcluded]);
  return <RulesContext.Provider value={value}>{children}</RulesContext.Provider>;
}

export function useRules(): RulesValue {
  const ctx = useContext(RulesContext);
  if (!ctx) throw new Error("useRules outside RulesProvider");
  return ctx;
}
