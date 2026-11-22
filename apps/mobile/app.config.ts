import type { ConfigContext, ExpoConfig } from "expo/config";

/**
 * All store and account specific values come from environment variables so the
 * same code builds for test and production. Set them in EAS (eas env:create) or
 * in a local .env file. See .env.example and docs/release/RELEASE_CHECKLIST.md.
 *
 * Without production values the app builds with Google's official test ad IDs
 * and with purchases disabled, which is safe for internal testing.
 */
const env = (key: string, fallback = "") => process.env[key] ?? fallback;

// Google's public sample app IDs. They only ever serve test ads.
const TEST_ADMOB_ANDROID_APP_ID = "ca-app-pub-3940256099942544~3347511713";
const TEST_ADMOB_IOS_APP_ID = "ca-app-pub-3940256099942544~1458002511";

const APP_NAME = env("APP_NAME", "globalNameSearch");
const BUNDLE_ID = env("APP_BUNDLE_ID", "de.globalnamesearch.app");
const VERSION = "1.0.0";

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: APP_NAME,
  slug: env("EXPO_SLUG", "globalnamesearch"),
  scheme: "globalnamesearch",
  version: VERSION,
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "automatic",
  owner: env("EXPO_OWNER") || undefined,
  runtimeVersion: { policy: "appVersion" },
  ios: {
    bundleIdentifier: BUNDLE_ID,
    supportsTablet: true,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      CFBundleAllowMixedLocalizations: true,
    },
    privacyManifests: {
      NSPrivacyTracking: false,
      NSPrivacyAccessedAPITypes: [
        {
          NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryUserDefaults",
          NSPrivacyAccessedAPITypeReasons: ["CA92.1"],
        },
      ],
    },
  },
  android: {
    package: BUNDLE_ID,
    adaptiveIcon: {
      backgroundColor: "#0F172A",
      foregroundImage: "./assets/android-icon-foreground.png",
      backgroundImage: "./assets/android-icon-background.png",
      monochromeImage: "./assets/android-icon-monochrome.png",
    },
    predictiveBackGestureEnabled: false,
    // Only what the app needs: network access. Ads add AD_ID through their SDK.
    blockedPermissions: [
      "android.permission.RECORD_AUDIO",
      "android.permission.SYSTEM_ALERT_WINDOW",
      "android.permission.READ_EXTERNAL_STORAGE",
      "android.permission.WRITE_EXTERNAL_STORAGE",
    ],
  },
  web: { favicon: "./assets/favicon.png" },
  locales: {
    de: "./locales/de.json",
    en: "./locales/en.json",
    "zh-Hans": "./locales/zh-Hans.json",
  },
  plugins: [
    "expo-router",
    "expo-system-ui",
    "expo-localization",
    "expo-web-browser",
    "expo-sharing",
    [
      "expo-tracking-transparency",
      {
        userTrackingPermission:
          "Your choice decides whether ads in the app can be personalised. The app works the same either way.",
      },
    ],
    [
      "react-native-google-mobile-ads",
      {
        androidAppId: env("ADMOB_ANDROID_APP_ID", TEST_ADMOB_ANDROID_APP_ID),
        iosAppId: env("ADMOB_IOS_APP_ID", TEST_ADMOB_IOS_APP_ID),
        delayAppMeasurementInit: true,
        // Google's own SKAdNetwork ID. Add the full list from Google's AdMob iOS docs before release
        // if you enable third-party bidding (see docs/release/RELEASE_CHECKLIST.md).
        skAdNetworkItems: ["cstr6suwn9.skadnetwork"],
      },
    ],
    ["expo-build-properties", { android: { usesCleartextTraffic: false } }],
  ],
  experiments: { typedRoutes: false },
  extra: {
    // Ad units. Empty = Google test unit (see src/lib/config.ts).
    admobRewardedAndroid: env("ADMOB_REWARDED_ANDROID"),
    admobRewardedIos: env("ADMOB_REWARDED_IOS"),
    // RevenueCat public SDK keys. Empty = purchases disabled.
    revenueCatAppleKey: env("REVENUECAT_APPLE_KEY"),
    revenueCatGoogleKey: env("REVENUECAT_GOOGLE_KEY"),
    revenueCatEntitlement: env("REVENUECAT_ENTITLEMENT", "pro"),
    // Optional URL of a newer rule set (same format as packages/core/rules/app-rules.json).
    rulesUrl: env("RULES_URL"),
    // Base URL of the website server (Open SaaS / Wasp), e.g. https://api.example.com.
    // Empty = account features hidden, the app works fully offline-first without login.
    apiUrl: env("API_URL"),
    websiteUrl: env("WEBSITE_URL"),
    supportEmail: env("SUPPORT_EMAIL"),
    eas: env("EAS_PROJECT_ID") ? { projectId: env("EAS_PROJECT_ID") } : undefined,
  },
});
