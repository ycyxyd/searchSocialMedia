import { checkUsername, selectRules } from "@gns/core";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { FREE } from "../../lib/config";
import { useI18n } from "../../lib/i18n";
import { useEntitlement } from "../../lib/purchases";
import { countByStatus } from "../../lib/results";
import { useRules } from "../../lib/rules";
import { storage, type WatchItem } from "../../lib/storage";
import { Body, Button, Card, H1, Screen, usePalette } from "../../ui/kit";

export default function WatchlistScreen() {
  const { t, lang } = useI18n();
  const p = usePalette();
  const { ruleSet, isExcluded } = useRules();
  const { isPro } = useEntitlement();
  const [items, setItems] = useState<WatchItem[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useFocusEffect(
    useCallback(() => {
      storage.getWatchlist().then(setItems);
      return () => abortRef.current?.abort();
    }, []),
  );

  const save = useCallback(async (next: WatchItem[]) => {
    setItems(next);
    await storage.setWatchlist(next);
  }, []);

  const recheckAll = useCallback(async () => {
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    const rules = selectRules(ruleSet, isPro ? "full" : "popular");
    let list = await storage.getWatchlist();
    for (const item of list) {
      if (ac.signal.aborted) break;
      setBusy(item.name);
      if (await isExcluded(item.name)) continue;
      const results = await checkUsername(item.name, rules, { concurrency: 12, timeoutMs: 12_000, signal: ac.signal });
      if (ac.signal.aborted) break;
      const c = countByStatus(results);
      list = list.map((w) =>
        w.name === item.name ? { ...w, lastCheckedAt: Date.now(), available: c.available, taken: c.taken } : w,
      );
      await save(list);
    }
    setBusy(null);
  }, [isExcluded, isPro, ruleSet, save]);

  const remove = useCallback(
    (name: string) => void save(items.filter((w) => w.name !== name)),
    [items, save],
  );

  const fmt = (ts: number) =>
    new Date(ts).toLocaleDateString(lang === "zh" ? "zh-CN" : lang, { day: "numeric", month: "short" });

  return (
    <Screen>
      <H1>{t("watch.title")}</H1>
      {items.length === 0 ? (
        <Body muted>{t("watch.empty")}</Body>
      ) : (
        <>
          <Button title={t("watch.recheck")} onPress={recheckAll} loading={busy !== null} />
          {items.map((w) => (
            <Card key={w.name}>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push({ pathname: "/", params: { q: w.name, n: String(Date.now()) } })}
                style={st.row}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ color: p.text, fontSize: 17, fontWeight: "600" }}>{w.name}</Text>
                  <Text style={{ color: p.muted, fontSize: 14 }}>
                    {w.lastCheckedAt ? t("watch.checked", { date: fmt(w.lastCheckedAt) }) : t("watch.never")}
                    {w.available !== undefined
                      ? ` · ${t("watch.counts", { available: w.available, taken: w.taken ?? 0 })}`
                      : ""}
                  </Text>
                </View>
                {busy === w.name ? <ActivityIndicator color={p.primary} /> : null}
              </Pressable>
              <Button kind="link" title={t("watch.remove")} onPress={() => remove(w.name)} />
            </Card>
          ))}
        </>
      )}
      {!isPro ? (
        <View style={{ gap: 8 }}>
          <Body muted>{t("watch.limit", { n: FREE.watchlistSize })}</Body>
          <Button kind="secondary" title={t("search.getPro")} onPress={() => router.push("/pro")} />
        </View>
      ) : null}
    </Screen>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
});
