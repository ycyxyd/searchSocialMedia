import Constants from "expo-constants";
import { Platform } from "react-native";
import { TestIds } from "react-native-google-mobile-ads";

type Extra = {
  admobRewardedAndroid?: string;
  admobRewardedIos?: string;
  revenueCatAppleKey?: string;
  revenueCatGoogleKey?: string;
  revenueCatEntitlement?: string;
  rulesUrl?: string;
  apiUrl?: string;
  websiteUrl?: string;
  supportEmail?: string;
};

const extra = (Constants.expoConfig?.extra ?? {}) as Extra;

export const appName = Constants.expoConfig?.name ?? "globalNameSearch";
export const appVersion = Constants.expoConfig?.version ?? "1.0.0";

/** Rewarded unit for this platform. Debug builds and missing config use Google's test unit. */
export const rewardedUnitId: string = (() => {
  const real = Platform.OS === "ios" ? extra.admobRewardedIos : extra.admobRewardedAndroid;
  return __DEV__ || !real ? TestIds.REWARDED : real;
})();

export const revenueCatKey: string =
  (Platform.OS === "ios" ? extra.revenueCatAppleKey : extra.revenueCatGoogleKey) ?? "";
export const entitlementId = extra.revenueCatEntitlement || "pro";

export const rulesUrl = extra.rulesUrl ?? "";
export const apiUrl = (extra.apiUrl ?? "").replace(/\/+$/, "");
export const websiteUrl = extra.websiteUrl ?? "";
export const supportEmail = extra.supportEmail ?? "";

/** Limits for the free plan. */
export const FREE = {
  /** Full scans per day when no ad could be loaded, so users are never stuck. */
  fallbackFullScansPerDay: 2,
  watchlistSize: 3,
} as const;
