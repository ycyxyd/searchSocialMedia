import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import type { ReactNode } from "react";
import { AccountProvider } from "../lib/account";
import { AdsProvider } from "../lib/ads";
import { I18nProvider, useI18n } from "../lib/i18n";
import { EntitlementProvider, useEntitlement } from "../lib/purchases";
import { RulesProvider } from "../lib/rules";
import { usePalette } from "../ui/kit";

/** Ads (and their consent prompts) are only set up for free users. */
function AdsGate({ children }: { children: ReactNode }) {
  const { isPro, known } = useEntitlement();
  return <AdsProvider enabled={known && !isPro}>{children}</AdsProvider>;
}

function Navigator() {
  const { t } = useI18n();
  const p = usePalette();
  return (
    <>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: p.card },
          headerTintColor: p.text,
          contentStyle: { backgroundColor: p.bg },
          headerBackButtonDisplayMode: "minimal",
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="pro" options={{ title: t("pro.title"), presentation: "modal" }} />
        <Stack.Screen name="account" options={{ title: t("account.title") }} />
        <Stack.Screen name="legal/[doc]" options={{ title: "" }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <I18nProvider>
      <RulesProvider>
        <AccountProvider>
          <EntitlementProvider>
            <AdsGate>
              <Navigator />
            </AdsGate>
          </EntitlementProvider>
        </AccountProvider>
      </RulesProvider>
    </I18nProvider>
  );
}
