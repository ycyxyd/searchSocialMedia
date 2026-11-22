import AsyncStorage from "@react-native-async-storage/async-storage";

/** Everything the app keeps lives on the device. Nothing is sent to our servers. */
const KEYS = {
  watchlist: "gns.watchlist.v1",
  rules: "gns.rules.v1",
  language: "gns.language.v1",
  quota: "gns.quota.v1",
} as const;

async function getJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

async function setJson(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or unavailable: the app keeps working without persistence.
  }
}

export interface WatchItem {
  name: string;
  addedAt: number;
  lastCheckedAt?: number;
  available?: number;
  taken?: number;
}

export const storage = {
  getWatchlist: () => getJson<WatchItem[]>(KEYS.watchlist, []),
  setWatchlist: (items: WatchItem[]) => setJson(KEYS.watchlist, items),
  getCachedRules: () => getJson<unknown>(KEYS.rules, null),
  setCachedRules: (data: unknown) => setJson(KEYS.rules, data),
  getLanguage: () => getJson<string | null>(KEYS.language, null),
  setLanguage: (lang: string | null) => setJson(KEYS.language, lang),
  getQuota: () => getJson<{ day: string; fullScans: number }>(KEYS.quota, { day: "", fullScans: 0 }),
  setQuota: (q: { day: string; fullScans: number }) => setJson(KEYS.quota, q),
  /** Deletes all app data on this device (settings screen). */
  clearAll: async () => {
    try {
      await AsyncStorage.multiRemove(Object.values(KEYS));
    } catch {
      // ignore
    }
  },
};
