import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { PACKAGE_TYPE, type PurchasesPackage } from "react-native-purchases";
import { useAccount } from "../lib/account";
import { useI18n } from "../lib/i18n";
import { useEntitlement } from "../lib/purchases";
import { Body, Button, Card, H1, H2, Screen, usePalette } from "../ui/kit";

export default function ProScreen() {
  const { t, lang } = useI18n();
  const p = usePalette();
  const { isPro, purchasesEnabled, packages, loadingPackages, purchase, restore, manage } = useEntitlement();
  const { me } = useAccount();
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const label = (pkg: PurchasesPackage) => {
    const price = pkg.product.priceString;
    if (pkg.packageType === PACKAGE_TYPE.ANNUAL) return t("pro.perYear", { price });
    if (pkg.packageType === PACKAGE_TYPE.MONTHLY) return t("pro.perMonth", { price });
    return `${pkg.product.title} ${price}`;
  };

  const buy = async (pkg: PurchasesPackage) => {
    setBusy(pkg.identifier);
    setNote(null);
    const r = await purchase(pkg);
    setBusy(null);
    if (r === "purchased") setNote(t("pro.active"));
    else if (r === "error") setNote(t("pro.error"));
    else if (r === "unavailable") setNote(t("pro.unavailable"));
  };

  const doRestore = async () => {
    setBusy("restore");
    setNote(null);
    const r = await restore();
    setBusy(null);
    setNote(
      r === "restored"
        ? t("pro.restored")
        : r === "nothing"
          ? t("pro.nothing")
          : r === "unavailable"
            ? t("pro.unavailable")
            : t("pro.error"),
    );
  };

  const terms = lang === "de" ? "agb.de" : "terms.en";
  const privacy = lang === "de" ? "datenschutz.de" : "privacy.en";

  return (
    <Screen>
      <View style={{ gap: 6 }}>
        <H1>{t("pro.title")}</H1>
        <Body muted>{t("pro.subtitle")}</Body>
      </View>
      <Card>
        {(["pro.f1", "pro.f2", "pro.f3", "pro.f4"] as const).map((k) => (
          <Body key={k}>{`✓  ${t(k)}`}</Body>
        ))}
      </Card>

      {isPro ? (
        <Card>
          <H2>{t("pro.active")}</H2>
          {me?.subscriptionSource === "paddle" ? null : (
            <Button kind="secondary" title={t("pro.manage")} onPress={() => void manage()} />
          )}
        </Card>
      ) : !purchasesEnabled ? (
        <Body muted>{t("pro.unavailable")}</Body>
      ) : loadingPackages ? (
        <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
          <ActivityIndicator color={p.primary} />
          <Body muted>{t("pro.loading")}</Body>
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          {packages.map((pkg) => (
            <Button
              key={pkg.identifier}
              title={`${t("pro.subscribe")}: ${label(pkg)}`}
              onPress={() => void buy(pkg)}
              loading={busy === pkg.identifier}
              disabled={busy !== null}
            />
          ))}
          {packages.length === 0 ? <Body muted>{t("pro.unavailable")}</Body> : null}
        </View>
      )}

      {note ? <Body>{note}</Body> : null}

      {purchasesEnabled ? (
        <Button
          kind="link"
          title={t("pro.restore")}
          onPress={() => void doRestore()}
          loading={busy === "restore"}
          disabled={busy !== null && busy !== "restore"}
        />
      ) : null}

      <Body muted style={{ fontSize: 13 }}>
        {t("pro.legal")}
      </Body>
      <View style={{ flexDirection: "row", gap: 16, flexWrap: "wrap" }}>
        <Button kind="link" title={t("settings.terms")} onPress={() => router.push(`/legal/${terms}`)} />
        <Button kind="link" title={t("settings.privacy")} onPress={() => router.push(`/legal/${privacy}`)} />
      </View>
    </Screen>
  );
}
