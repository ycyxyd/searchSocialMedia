import { router } from "expo-router";
import { Alert, Linking, View } from "react-native";
import { useAccount } from "../../lib/account";
import { useAds } from "../../lib/ads";
import { appVersion, supportEmail } from "../../lib/config";
import { useI18n, type Language } from "../../lib/i18n";
import { useEntitlement } from "../../lib/purchases";
import { useRules } from "../../lib/rules";
import { storage } from "../../lib/storage";
import { Body, Card, Chip, H2, Row, Screen } from "../../ui/kit";

const LANGS: { id: Language | null; label: string }[] = [
  { id: null, label: "" },
  { id: "en", label: "English" },
  { id: "de", label: "Deutsch" },
  { id: "zh", label: "中文" },
];

export default function SettingsScreen() {
  const { t, lang, override, setOverride } = useI18n();
  const { ruleSet } = useRules();
  const { enabled: accountEnabled, me } = useAccount();
  const { isPro } = useEntitlement();
  const ads = useAds();

  const mail = (subject: string) => {
    if (!supportEmail) return;
    void Linking.openURL(`mailto:${supportEmail}?subject=${encodeURIComponent(subject)}`).catch(() => undefined);
  };

  const privacyDoc = lang === "de" ? "datenschutz.de" : "privacy.en";
  const termsDoc = lang === "de" ? "agb.de" : "terms.en";

  const deleteLocal = () =>
    Alert.alert(t("settings.deleteData"), t("settings.deleteConfirm"), [
      { text: t("settings.cancel"), style: "cancel" },
      {
        text: t("settings.delete"),
        style: "destructive",
        onPress: async () => {
          await storage.clearAll();
          setOverride(null);
          Alert.alert(t("settings.deleted"));
        },
      },
    ]);

  return (
    <Screen>
      <Card>
        <H2>{t("settings.language")}</H2>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {LANGS.map((l) => (
            <Chip
              key={l.id ?? "system"}
              label={l.id ? l.label : t("settings.system")}
              active={override === l.id}
              onPress={() => setOverride(l.id)}
            />
          ))}
        </View>
      </Card>

      <Card>
        {accountEnabled ? (
          <Row
            title={t("settings.account")}
            value={me?.email ?? t("settings.notSignedIn")}
            onPress={() => router.push("/account")}
          />
        ) : null}
        <Row title={t("settings.pro")} value={isPro ? t("pro.active") : ""} onPress={() => router.push("/pro")} />
        {ads.privacyOptionsRequired ? (
          <Row title={t("settings.privacyChoices")} onPress={() => void ads.showPrivacyOptions()} />
        ) : null}
      </Card>

      <Card>
        <Row title={t("settings.privacy")} onPress={() => router.push(`/legal/${privacyDoc}`)} />
        <Row title={t("settings.terms")} onPress={() => router.push(`/legal/${termsDoc}`)} />
        <Row title={t("settings.imprint")} onPress={() => router.push("/legal/imprint")} />
        <Row title={t("settings.licenses")} onPress={() => router.push("/legal/licenses")} />
      </Card>

      <Card>
        <H2>{t("settings.optOut")}</H2>
        <Body muted>{t("settings.optOutBody")}</Body>
        {supportEmail ? <Row title={supportEmail} onPress={() => mail("Opt-out")} /> : null}
        {supportEmail ? <Row title={t("settings.contact")} onPress={() => mail("globalNameSearch")} /> : null}
      </Card>

      <Card>
        <Row title={t("settings.deleteData")} onPress={deleteLocal} danger />
      </Card>

      <Body muted style={{ fontSize: 13, textAlign: "center" }}>
        {t("settings.version", { v: appVersion, r: ruleSet.version, n: ruleSet.count || ruleSet.rules.length })}
      </Body>
    </Screen>
  );
}
