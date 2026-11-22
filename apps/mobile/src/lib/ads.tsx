import { getTrackingPermissionsAsync, requestTrackingPermissionsAsync } from "expo-tracking-transparency";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Platform } from "react-native";
import mobileAds, { AdsConsent, AdsConsentPrivacyOptionsRequirementStatus } from "react-native-google-mobile-ads";

interface AdsValue {
  /** Consent flow done and the SDK initialised; ads may be requested. */
  ready: boolean;
  /** Show the "Privacy choices for ads" entry in settings (EEA/UK/CH). */
  privacyOptionsRequired: boolean;
  showPrivacyOptions: () => Promise<void>;
}

const AdsContext = createContext<AdsValue | null>(null);

/**
 * Order required by Google and Apple:
 * 1. Google UMP consent (TCF) where required,
 * 2. iOS App Tracking Transparency prompt,
 * 3. initialise the Mobile Ads SDK, and only then request ads.
 * Pro users never see this flow because no ad is ever requested for them.
 */
export function AdsProvider({ children, enabled }: { children: ReactNode; enabled: boolean }) {
  const [ready, setReady] = useState(false);
  const [privacyOptionsRequired, setPrivacyOptionsRequired] = useState(false);

  useEffect(() => {
    if (!enabled || ready) return;
    let alive = true;
    (async () => {
      try {
        const info = await AdsConsent.gatherConsent();
        if (!alive) return;
        setPrivacyOptionsRequired(
          info.privacyOptionsRequirementStatus === AdsConsentPrivacyOptionsRequirementStatus.REQUIRED,
        );
        if (Platform.OS === "ios") {
          const current = await getTrackingPermissionsAsync();
          if (current.canAskAgain && current.status === "undetermined") await requestTrackingPermissionsAsync();
        }
        if (!info.canRequestAds) return;
        await mobileAds().initialize();
        if (alive) setReady(true);
      } catch {
        // Consent or SDK unavailable: the app keeps working; full scans fall back to the daily quota.
      }
    })();
    return () => {
      alive = false;
    };
  }, [enabled, ready]);

  const showPrivacyOptions = useCallback(async () => {
    try {
      await AdsConsent.showPrivacyOptionsForm();
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo(
    () => ({ ready, privacyOptionsRequired, showPrivacyOptions }),
    [ready, privacyOptionsRequired, showPrivacyOptions],
  );
  return <AdsContext.Provider value={value}>{children}</AdsContext.Provider>;
}

export function useAds(): AdsValue {
  const ctx = useContext(AdsContext);
  if (!ctx) throw new Error("useAds outside AdsProvider");
  return ctx;
}
