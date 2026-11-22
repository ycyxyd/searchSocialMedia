import {
  checkDomains,
  checkUsername,
  isValidUsername,
  nameIdeas,
  normalizeUsername,
  selectRules,
  TRADEMARK_SEARCH,
  type Category,
  type DomainResult,
  type Scope,
  type SiteResult,
} from "@gns/core";
import { File, Paths } from "expo-file-system";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import * as Sharing from "expo-sharing";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, Share, StyleSheet, Text, TextInput, View } from "react-native";
import { useRewardedAd } from "react-native-google-mobile-ads";
import { useAds } from "../../lib/ads";
import { FREE, rewardedUnitId } from "../../lib/config";
import { useI18n, type MessageKey } from "../../lib/i18n";
import { useEntitlement } from "../../lib/purchases";
import { canAddToWatchlist, fullScanAccess, normalizeQuota, type Quota } from "../../lib/quota";
import { categoriesIn, countByStatus, shareText, sortResults, toCsv } from "../../lib/results";
import { useRules } from "../../lib/rules";
import { storage, type WatchItem } from "../../lib/storage";
import { Badge, Body, Button, Card, Chip, H1, H2, statusColor, usePalette } from "../../ui/kit";

type ListRow = { key: string; kind: "site"; r: SiteResult } | { key: string; kind: "unclearToggle"; count: number };

const FLUSH_MS = 200;

export default function SearchScreen() {
  const { t } = useI18n();
  const p = usePalette();
  const { ruleSet, isExcluded } = useRules();
  const { isPro } = useEntitlement();
  const ads = useAds();
  const params = useLocalSearchParams<{ q?: string; n?: string }>();

  const [input, setInput] = useState("");
  const [name, setName] = useState<string | null>(null);
  const [scope, setScope] = useState<Scope>("popular");
  const [results, setResults] = useState<SiteResult[]>([]);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [domains, setDomains] = useState<DomainResult[]>([]);
  const [category, setCategory] = useState<Category | "all">("all");
  const [showUnclear, setShowUnclear] = useState(false);
  const [unlocked, setUnlocked] = useState<ReadonlySet<string>>(new Set());
  const [quota, setQuota] = useState<Quota>({ day: "", fullScans: 0 });
  const [watchlist, setWatchlist] = useState<WatchItem[]>([]);

  const abortRef = useRef<AbortController | null>(null);
  const bufferRef = useRef<SiteResult[]>([]);
  const pendingAdName = useRef<string | null>(null);

  const rewarded = useRewardedAd({ adUnitId: !isPro && ads.ready ? rewardedUnitId : null });

  useEffect(() => {
    storage.getQuota().then((q) => setQuota(normalizeQuota(q)));
  }, []);

  useFocusEffect(
    useCallback(() => {
      storage.getWatchlist().then(setWatchlist);
    }, []),
  );

  const fullCount = ruleSet.count || ruleSet.rules.length;

  const run = useCallback(
    async (raw: string, wanted: Scope) => {
      const n = normalizeUsername(raw);
      setMessage(null);
      if (!isValidUsername(n)) {
        setMessage(t("search.invalid"));
        return;
      }
      if (await isExcluded(n)) {
        abortRef.current?.abort();
        setName(null);
        setResults([]);
        setDomains([]);
        setMessage(t("search.excluded"));
        return;
      }
      abortRef.current?.abort();
      const ac = new AbortController();
      abortRef.current = ac;

      // Upgrading the same name to a full scan keeps the clear popular results and checks the rest.
      const sameName = name !== null && name.toLowerCase() === n.toLowerCase();
      const upgrading = sameName && scope === "popular" && wanted === "full";
      const keep = upgrading ? bufferRef.current.filter((r) => r.status !== "uncertain") : [];
      const keepIds = new Set(keep.map((r) => r.siteId));
      const rules = selectRules(ruleSet, wanted).filter((r) => !keepIds.has(r.id));

      bufferRef.current = keep;
      setName(n);
      setInput(n);
      setScope(wanted);
      setResults(keep);
      setProgress({ done: keep.length, total: keep.length + rules.length });
      setRunning(true);
      if (!sameName) {
        setCategory("all");
        setShowUnclear(false);
        setDomains([]);
        checkDomains(n)
          .then((d) => {
            if (!ac.signal.aborted) setDomains(d);
          })
          .catch(() => undefined);
      }

      let done = keep.length;
      const timer = setInterval(() => {
        if (ac.signal.aborted) return;
        setResults([...bufferRef.current]);
        setProgress((pr) => ({ ...pr, done }));
      }, FLUSH_MS);
      try {
        await checkUsername(n, rules, {
          concurrency: 12,
          timeoutMs: 12_000,
          signal: ac.signal,
          onResult: (r) => {
            if (ac.signal.aborted) return;
            bufferRef.current.push(r);
            done += 1;
          },
        });
      } finally {
        clearInterval(timer);
        if (!ac.signal.aborted) {
          setResults([...bufferRef.current]);
          setProgress((pr) => ({ ...pr, done }));
          setRunning(false);
        }
      }
    },
    [isExcluded, name, ruleSet, scope, t],
  );

  const stop = useCallback(() => {
    abortRef.current?.abort();
    setResults([...bufferRef.current]);
    setRunning(false);
  }, []);

  useEffect(() => () => abortRef.current?.abort(), []);

  // Opened from the watchlist or a link: globalnamesearch://?q=name (n makes repeated taps unique).
  const handledParams = useRef<string | null>(null);
  useEffect(() => {
    const q = typeof params.q === "string" ? params.q : "";
    const key = `${q}|${params.n ?? ""}`;
    if (!q || handledParams.current === key) return;
    handledParams.current = key;
    let fired = false;
    const id = setTimeout(() => {
      fired = true;
      void run(q, isPro ? "full" : "popular");
    }, 0);
    return () => {
      clearTimeout(id);
      if (!fired) handledParams.current = null;
    };
  }, [params.q, params.n, run, isPro]);

  const submit = useCallback(() => {
    void run(input, isPro ? "full" : "popular");
  }, [input, isPro, run]);

  // Reward earned: unlock the full scan for this name.
  useEffect(() => {
    const n = pendingAdName.current;
    if (rewarded.earnedReward && n) {
      pendingAdName.current = null;
      setUnlocked((prev) => new Set(prev).add(n.toLowerCase()));
      void run(n, "full");
    }
  }, [rewarded.earnedReward, run]);

  useEffect(() => {
    if (rewarded.status === "closed" && !rewarded.earnedReward) pendingAdName.current = null;
  }, [rewarded.status, rewarded.earnedReward]);

  const adLoading = ads.ready && !isPro && (rewarded.status === "idle" || rewarded.status === "loading");
  const access = name
    ? fullScanAccess({
        isPro,
        unlockedNames: unlocked,
        name,
        adAvailable: rewarded.status === "loaded",
        quota: normalizeQuota(quota),
        fallbackPerDay: FREE.fallbackFullScansPerDay,
      })
    : null;

  const startFull = useCallback(async () => {
    if (!name || !access) return;
    if (access === "pro" || access === "unlocked") return run(name, "full");
    if (access === "watch_ad") {
      pendingAdName.current = name;
      rewarded.show();
      return;
    }
    if (access === "fallback") {
      const q = normalizeQuota(quota);
      const next = { day: q.day, fullScans: q.fullScans + 1 };
      setQuota(next);
      await storage.setQuota(next);
      setUnlocked((prev) => new Set(prev).add(name.toLowerCase()));
      return run(name, "full");
    }
    router.push("/pro");
  }, [access, name, quota, rewarded, run]);

  const counts = useMemo(() => countByStatus(results), [results]);
  const cats = useMemo(() => categoriesIn(results), [results]);

  const rows = useMemo<ListRow[]>(() => {
    const filtered = category === "all" ? results : results.filter((r) => r.category === category);
    const sorted = sortResults(filtered);
    const clear = sorted.filter((r) => r.status !== "uncertain");
    const unclear = sorted.filter((r) => r.status === "uncertain");
    const out: ListRow[] = clear.map((r) => ({ key: r.siteId, kind: "site", r }));
    if (unclear.length > 0) {
      out.push({ key: "__unclear", kind: "unclearToggle", count: unclear.length });
      if (showUnclear) for (const r of unclear) out.push({ key: r.siteId, kind: "site", r });
    }
    return out;
  }, [results, category, showUnclear]);

  const inWatchlist = !!name && watchlist.some((w) => w.name.toLowerCase() === name.toLowerCase());

  const addToWatchlist = useCallback(async () => {
    if (!name) return;
    const list = await storage.getWatchlist();
    if (list.some((w) => w.name.toLowerCase() === name.toLowerCase())) return;
    if (!canAddToWatchlist(isPro, list.length, FREE.watchlistSize)) {
      router.push("/pro");
      return;
    }
    const next = [
      ...list,
      { name, addedAt: Date.now(), lastCheckedAt: Date.now(), available: counts.available, taken: counts.taken },
    ];
    await storage.setWatchlist(next);
    setWatchlist(next);
  }, [name, isPro, counts]);

  const share = useCallback(async () => {
    if (!name) return;
    if (!isPro) return router.push("/pro");
    await Share.share({ message: shareText(name, results, t("status.available")) }).catch(() => undefined);
  }, [isPro, name, results, t]);

  const exportCsv = useCallback(async () => {
    if (!name) return;
    if (!isPro) return router.push("/pro");
    try {
      const file = new File(Paths.cache, `${name.replace(/[^A-Za-z0-9._-]/g, "_")}.csv`);
      if (file.exists) file.delete();
      file.create();
      file.write(toCsv(name, results));
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, { mimeType: "text/csv", UTI: "public.comma-separated-values-text" });
      }
    } catch {
      setMessage(t("common.error"));
    }
  }, [isPro, name, results, t]);

  const open = (url: string) => void WebBrowser.openBrowserAsync(url).catch(() => undefined);

  const header = (
    <View style={{ gap: 16 }}>
      <View style={{ gap: 6 }}>
        <H1>{t("search.title")}</H1>
        <Body muted>{t("search.intro")}</Body>
      </View>
      <View style={st.inputRow}>
        <TextInput
          value={input}
          onChangeText={setInput}
          onSubmitEditing={submit}
          placeholder={t("search.placeholder")}
          placeholderTextColor={p.muted}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
          spellCheck={false}
          returnKeyType="search"
          maxLength={60}
          accessibilityLabel={t("search.placeholder")}
          style={[st.input, { color: p.text, backgroundColor: p.card, borderColor: p.border }]}
        />
        <Button title={t("search.button")} onPress={submit} disabled={!input.trim()} />
      </View>
      {message ? <Body style={{ color: p.danger }}>{message}</Body> : null}

      {name ? (
        <Card>
          <View style={st.between}>
            <H2>{scope === "full" ? t("search.all", { count: fullCount }) : t("search.popular")}</H2>
            {running ? <Button kind="link" title={t("search.stop")} onPress={stop} /> : null}
          </View>
          {running ? (
            <View style={st.progressRow}>
              <ActivityIndicator color={p.primary} />
              <Body muted>{t("search.checking", { done: progress.done, total: progress.total })}</Body>
            </View>
          ) : (
            <Body muted>
              {t("search.summary", { available: counts.available, taken: counts.taken, uncertain: counts.uncertain })}
            </Body>
          )}
          {!running && scope === "popular" && access ? (
            <FullScanCta
              access={access}
              adLoading={adLoading}
              count={fullCount}
              fallbackLeft={Math.max(0, FREE.fallbackFullScansPerDay - normalizeQuota(quota).fullScans)}
              onPress={startFull}
            />
          ) : null}
          <View style={st.wrap}>
            <Button
              kind="secondary"
              title={inWatchlist ? t("search.watching") : t("search.watch")}
              onPress={addToWatchlist}
              disabled={inWatchlist}
              style={st.smallButton}
            />
            <Button kind="secondary" title={t("search.share")} onPress={share} style={st.smallButton} />
            <Button kind="secondary" title={t("search.export")} onPress={exportCsv} style={st.smallButton} />
          </View>
          {!isPro ? <Body muted>{t("search.proFeature")}</Body> : null}
        </Card>
      ) : null}

      {cats.length > 1 ? (
        <View style={st.wrap}>
          <Chip label={t("search.filterAll")} active={category === "all"} onPress={() => setCategory("all")} />
          {cats.map((c) => (
            <Chip
              key={c}
              label={t(`cat.${c}` as MessageKey)}
              active={category === c}
              onPress={() => setCategory(c)}
            />
          ))}
        </View>
      ) : null}
    </View>
  );

  const footer = name ? (
    <View style={{ gap: 16, marginTop: 16 }}>
      {domains.length > 0 ? (
        <Card>
          <H2>{t("search.domains")}</H2>
          {domains.map((d) => (
            <View key={d.domain} style={st.between}>
              <Text style={{ color: p.text, fontSize: 15 }}>{d.domain}</Text>
              <Badge
                label={
                  d.status === "available"
                    ? t("search.free")
                    : d.status === "taken"
                      ? t("search.registered")
                      : t("status.uncertain")
                }
                color={statusColor(p, d.status)}
              />
            </View>
          ))}
        </Card>
      ) : null}
      <Card>
        <H2>{t("search.trademarks")}</H2>
        <Body muted>{t("search.trademarksHint")}</Body>
        <View style={st.wrap}>
          <Chip label="DPMA" onPress={() => open(TRADEMARK_SEARCH.dpma)} />
          <Chip label="EUIPO" onPress={() => open(TRADEMARK_SEARCH.euipo)} />
          <Chip label="WIPO" onPress={() => open(TRADEMARK_SEARCH.wipo)} />
          <Chip label="USPTO" onPress={() => open(TRADEMARK_SEARCH.uspto)} />
        </View>
      </Card>
      <Card>
        <H2>{t("search.ideas")}</H2>
        <Body muted>{t("search.ideasHint")}</Body>
        <View style={st.wrap}>
          {nameIdeas(name, 12).map((idea) => (
            <Chip key={idea} label={idea} onPress={() => void run(idea, isPro ? "full" : "popular")} />
          ))}
        </View>
      </Card>
      <Body muted style={{ fontSize: 13 }}>
        {t("search.disclaimer")}
      </Body>
    </View>
  ) : null;

  return (
    <FlatList
      style={{ backgroundColor: p.bg }}
      contentContainerStyle={st.content}
      data={rows}
      keyExtractor={(row) => row.key}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={header}
      ListHeaderComponentStyle={{ marginBottom: 12 }}
      ListFooterComponent={footer ?? undefined}
      initialNumToRender={30}
      renderItem={({ item }) =>
        item.kind === "unclearToggle" ? (
          <View style={{ paddingVertical: 10, gap: 4 }}>
            <Button
              kind="link"
              title={showUnclear ? t("search.hideUnclear") : t("search.showUnclear", { count: item.count })}
              onPress={() => setShowUnclear((v) => !v)}
            />
            {showUnclear ? <Body muted>{t("search.uncertainHint")}</Body> : null}
          </View>
        ) : (
          <SiteRow r={item.r} onOpen={open} />
        )
      }
    />
  );
}

function SiteRow({ r, onOpen }: { r: SiteResult; onOpen: (url: string) => void }) {
  const { t } = useI18n();
  const p = usePalette();
  const target = r.status === "available" ? (r.main ?? r.url) : r.url;
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => onOpen(target)}
      style={({ pressed }) => [st.siteRow, { borderBottomColor: p.border, opacity: pressed ? 0.6 : 1 }]}
    >
      <View style={{ flex: 1 }}>
        <Text style={{ color: p.text, fontSize: 16 }} numberOfLines={1}>
          {r.name}
        </Text>
        <Text style={{ color: p.muted, fontSize: 13 }}>
          {t(`cat.${r.category}` as MessageKey)}
          {r.status === "available" ? ` · ${t("search.signUp")}` : ` · ${t("search.open")}`}
        </Text>
      </View>
      <Badge label={t(`status.${r.status}` as MessageKey)} color={statusColor(p, r.status)} />
    </Pressable>
  );
}

function FullScanCta({
  access,
  adLoading,
  count,
  fallbackLeft,
  onPress,
}: {
  access: ReturnType<typeof fullScanAccess>;
  adLoading: boolean;
  count: number;
  fallbackLeft: number;
  onPress: () => void;
}) {
  const { t } = useI18n();
  if (access === "pro" || access === "unlocked") {
    return <Button title={t("search.fullCta", { count })} onPress={onPress} />;
  }
  if (access === "watch_ad") {
    return <Button title={t("search.watchAd", { count })} onPress={onPress} />;
  }
  if (adLoading) {
    return <Button title={t("search.adLoading")} onPress={onPress} disabled />;
  }
  if (access === "fallback") {
    return (
      <View style={{ gap: 8 }}>
        <Body muted>{t("search.fallback", { left: fallbackLeft })}</Body>
        <Button title={t("search.fullCta", { count })} onPress={onPress} />
      </View>
    );
  }
  return (
    <View style={{ gap: 8 }}>
      <Body muted>{t("search.limit")}</Body>
      <Button title={t("search.getPro")} onPress={onPress} />
    </View>
  );
}

const st = StyleSheet.create({
  content: { padding: 16, paddingBottom: 48 },
  inputRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  input: { flex: 1, minHeight: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, fontSize: 17 },
  between: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  progressRow: { flexDirection: "row", gap: 10, alignItems: "center" },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  smallButton: { minHeight: 40, paddingHorizontal: 12 },
  siteRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
