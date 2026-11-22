import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import Purchases, {
  LOG_LEVEL,
  PURCHASES_ERROR_CODE,
  type CustomerInfo,
  type PurchasesPackage,
} from "react-native-purchases";
import { useAccount } from "./account";
import { entitlementId, revenueCatKey } from "./config";

export type PurchaseOutcome = "purchased" | "cancelled" | "error" | "unavailable";
export type RestoreOutcome = "restored" | "nothing" | "error" | "unavailable";

interface EntitlementValue {
  /** Pro from an in-app subscription or from the website account. */
  isPro: boolean;
  /** False while the store and account status are still loading. */
  known: boolean;
  purchasesEnabled: boolean;
  packages: PurchasesPackage[];
  loadingPackages: boolean;
  purchase: (pkg: PurchasesPackage) => Promise<PurchaseOutcome>;
  restore: () => Promise<RestoreOutcome>;
  manage: () => Promise<void>;
}

const EntitlementContext = createContext<EntitlementValue | null>(null);

const purchasesEnabled = revenueCatKey !== "";
if (purchasesEnabled) {
  if (__DEV__) void Purchases.setLogLevel(LOG_LEVEL.WARN);
  Purchases.configure({ apiKey: revenueCatKey });
}

function hasPro(info: CustomerInfo | null): boolean {
  return !!info?.entitlements.active[entitlementId];
}

export function EntitlementProvider({ children }: { children: ReactNode }) {
  const { me, loading: accountLoading } = useAccount();
  const [info, setInfo] = useState<CustomerInfo | null>(null);
  const [infoDone, setInfoDone] = useState(!purchasesEnabled);
  const [packages, setPackages] = useState<PurchasesPackage[]>([]);
  const [loadingPackages, setLoadingPackages] = useState(purchasesEnabled);

  useEffect(() => {
    if (!purchasesEnabled) return;
    const listener = (ci: CustomerInfo) => setInfo(ci);
    Purchases.addCustomerInfoUpdateListener(listener);
    Purchases.getCustomerInfo()
      .then(setInfo)
      .catch(() => undefined)
      .finally(() => setInfoDone(true));
    Purchases.getOfferings()
      .then((o) => setPackages(o.current?.availablePackages ?? []))
      .catch(() => setPackages([]))
      .finally(() => setLoadingPackages(false));
    return () => {
      Purchases.removeCustomerInfoUpdateListener(listener);
    };
  }, []);

  // Link purchases to the website account, so the RevenueCat webhook can
  // update the same membership. Anonymous purchases stay on the device.
  useEffect(() => {
    if (!purchasesEnabled) return;
    if (me?.id) {
      Purchases.logIn(me.id)
        .then((r) => setInfo(r.customerInfo))
        .catch(() => undefined);
    }
  }, [me?.id]);

  const purchase = useCallback(
    async (pkg: PurchasesPackage): Promise<PurchaseOutcome> => {
      if (!purchasesEnabled) return "unavailable";
      try {
        const r = await Purchases.purchasePackage(pkg);
        setInfo(r.customerInfo);
        return hasPro(r.customerInfo) ? "purchased" : "error";
      } catch (e) {
        const code = (e as { code?: string })?.code;
        return code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR ? "cancelled" : "error";
      }
    },
    [],
  );

  const restore = useCallback(async (): Promise<RestoreOutcome> => {
    if (!purchasesEnabled) return "unavailable";
    try {
      const ci = await Purchases.restorePurchases();
      setInfo(ci);
      return hasPro(ci) ? "restored" : "nothing";
    } catch {
      return "error";
    }
  }, []);

  const manage = useCallback(async () => {
    if (purchasesEnabled) await Purchases.showManageSubscriptions().catch(() => undefined);
  }, []);

  const isPro = hasPro(info) || !!me?.isPro;
  const known = isPro || (infoDone && !accountLoading);
  const value = useMemo(
    () => ({ isPro, known, purchasesEnabled, packages, loadingPackages, purchase, restore, manage }),
    [isPro, known, packages, loadingPackages, purchase, restore, manage],
  );
  return <EntitlementContext.Provider value={value}>{children}</EntitlementContext.Provider>;
}

export function useEntitlement(): EntitlementValue {
  const ctx = useContext(EntitlementContext);
  if (!ctx) throw new Error("useEntitlement outside EntitlementProvider");
  return ctx;
}
