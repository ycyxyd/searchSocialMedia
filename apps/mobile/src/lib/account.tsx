import * as SecureStore from "expo-secure-store";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { apiUrl } from "./config";

/**
 * Optional account shared with the website (Open SaaS / Wasp auth).
 * Login returns a session id that is sent as a Bearer token. It is kept in
 * the device keychain / keystore.
 */
const SESSION_KEY = "gns.session.v1";

export interface Me {
  id: string;
  email: string | null;
  isPro: boolean;
  subscriptionStatus: string | null;
  subscriptionSource: string | null;
}

export type AccountError = "invalid_credentials" | "network" | "server" | "not_configured";

interface AccountValue {
  enabled: boolean;
  me: Me | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AccountError | null>;
  signup: (email: string, password: string) => Promise<AccountError | null>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<AccountError | null>;
  refresh: () => Promise<void>;
}

const AccountContext = createContext<AccountValue | null>(null);

async function call(path: string, init: RequestInit & { session?: string | null } = {}): Promise<Response> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (init.body) headers["Content-Type"] = "application/json";
  if (init.session) headers.Authorization = `Bearer ${init.session}`;
  return fetch(`${apiUrl}${path}`, { ...init, headers });
}

export function AccountProvider({ children }: { children: ReactNode }) {
  const enabled = apiUrl !== "";
  const [session, setSession] = useState<string | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(enabled);

  const loadMe = useCallback(async (s: string | null) => {
    if (!s) {
      setMe(null);
      return;
    }
    try {
      const res = await call("/api/mobile/me", { session: s });
      if (res.status === 401) {
        await SecureStore.deleteItemAsync(SESSION_KEY);
        setSession(null);
        setMe(null);
        return;
      }
      if (res.ok) setMe((await res.json()) as Me);
    } catch {
      // Offline: keep whatever we had.
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    (async () => {
      const s = await SecureStore.getItemAsync(SESSION_KEY).catch(() => null);
      setSession(s);
      await loadMe(s);
      setLoading(false);
    })();
  }, [enabled, loadMe]);

  const login = useCallback(
    async (email: string, password: string): Promise<AccountError | null> => {
      if (!enabled) return "not_configured";
      try {
        const res = await call("/auth/email/login", { method: "POST", body: JSON.stringify({ email, password }) });
        if (res.status === 401 || res.status === 400 || res.status === 422) return "invalid_credentials";
        if (!res.ok) return "server";
        const { sessionId } = (await res.json()) as { sessionId: string };
        await SecureStore.setItemAsync(SESSION_KEY, sessionId);
        setSession(sessionId);
        await loadMe(sessionId);
        return null;
      } catch {
        return "network";
      }
    },
    [enabled, loadMe],
  );

  const signup = useCallback(
    async (email: string, password: string): Promise<AccountError | null> => {
      if (!enabled) return "not_configured";
      try {
        const res = await call("/auth/email/signup", { method: "POST", body: JSON.stringify({ email, password }) });
        if (res.status === 400 || res.status === 422) return "invalid_credentials";
        return res.ok ? null : "server";
      } catch {
        return "network";
      }
    },
    [enabled],
  );

  const logout = useCallback(async () => {
    const s = session;
    setSession(null);
    setMe(null);
    await SecureStore.deleteItemAsync(SESSION_KEY).catch(() => undefined);
    if (s) await call("/auth/logout", { method: "POST", session: s }).catch(() => undefined);
  }, [session]);

  const deleteAccount = useCallback(async (): Promise<AccountError | null> => {
    if (!session) return "not_configured";
    try {
      const res = await call("/api/mobile/delete-account", { method: "POST", session, body: "{}" });
      if (!res.ok) return "server";
      await SecureStore.deleteItemAsync(SESSION_KEY).catch(() => undefined);
      setSession(null);
      setMe(null);
      return null;
    } catch {
      return "network";
    }
  }, [session]);

  const refresh = useCallback(() => loadMe(session), [loadMe, session]);

  const value = useMemo(
    () => ({ enabled, me, loading, login, signup, logout, deleteAccount, refresh }),
    [enabled, me, loading, login, signup, logout, deleteAccount, refresh],
  );
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount(): AccountValue {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error("useAccount outside AccountProvider");
  return ctx;
}
