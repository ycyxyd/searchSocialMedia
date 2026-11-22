import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from "react-native";
import { useAccount, type AccountError } from "../lib/account";
import { websiteUrl } from "../lib/config";
import { useI18n } from "../lib/i18n";
import { useEntitlement } from "../lib/purchases";
import { Body, Button, Card, H2, Screen, usePalette } from "../ui/kit";

export default function AccountScreen() {
  const { t } = useI18n();
  const p = usePalette();
  const { enabled, me, login, signup, logout, deleteAccount } = useAccount();
  const { isPro } = useEntitlement();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; error: boolean } | null>(null);

  const errorText = (e: AccountError) =>
    e === "network"
      ? t("account.network")
      : e === "invalid_credentials"
        ? mode === "signup"
          ? t("account.invalidSignup")
          : t("account.invalid")
        : t("common.error");

  const submit = async () => {
    setBusy(true);
    setNote(null);
    const e = email.trim();
    const err = mode === "login" ? await login(e, password) : await signup(e, password);
    setBusy(false);
    if (err) return setNote({ text: errorText(err), error: true });
    setPassword("");
    if (mode === "signup") {
      setMode("login");
      setNote({ text: t("account.signupDone"), error: false });
    }
  };

  const confirmDelete = () =>
    Alert.alert(t("account.delete"), t("account.deleteConfirm"), [
      { text: t("settings.cancel"), style: "cancel" },
      {
        text: t("settings.delete"),
        style: "destructive",
        onPress: async () => {
          const err = await deleteAccount();
          Alert.alert(err ? errorText(err) : t("account.deleted"));
        },
      },
    ]);

  if (!enabled) {
    return (
      <Screen>
        <Body muted>{t("common.error")}</Body>
      </Screen>
    );
  }

  if (me) {
    return (
      <Screen>
        <Card>
          <H2>{t("account.signedIn", { email: me.email ?? "" })}</H2>
          {isPro ? <Body>{t("account.member")}</Body> : null}
          <Button kind="secondary" title={t("account.logout")} onPress={() => void logout()} />
        </Card>
        <Card>
          <Button kind="danger" title={t("account.delete")} onPress={confirmDelete} />
          <Body muted style={{ fontSize: 13 }}>
            {t("account.deleteConfirm")}
          </Body>
        </Card>
      </Screen>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen>
        <Body muted>{t("account.intro")}</Body>
        <Card>
          <H2>{mode === "login" ? t("account.login") : t("account.signup")}</H2>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder={t("account.email")}
            placeholderTextColor={p.muted}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            accessibilityLabel={t("account.email")}
            style={[st.input, { color: p.text, borderColor: p.border, backgroundColor: p.bg }]}
          />
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder={t("account.password")}
            placeholderTextColor={p.muted}
            secureTextEntry
            autoCapitalize="none"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            textContentType={mode === "login" ? "password" : "newPassword"}
            accessibilityLabel={t("account.password")}
            style={[st.input, { color: p.text, borderColor: p.border, backgroundColor: p.bg }]}
          />
          {mode === "signup" ? <Body muted style={{ fontSize: 13 }}>{t("account.passwordHint")}</Body> : null}
          <Button
            title={mode === "login" ? t("account.login") : t("account.signup")}
            onPress={() => void submit()}
            loading={busy}
            disabled={!email.trim() || !password}
          />
          {note ? <Body style={{ color: note.error ? p.danger : p.text }}>{note.text}</Body> : null}
        </Card>
        <View style={{ gap: 4 }}>
          <Button
            kind="link"
            title={mode === "login" ? t("account.toSignup") : t("account.toLogin")}
            onPress={() => {
              setNote(null);
              setMode(mode === "login" ? "signup" : "login");
            }}
          />
          {websiteUrl ? (
            <Button
              kind="link"
              title={t("account.forgot")}
              onPress={() => void WebBrowser.openBrowserAsync(`${websiteUrl.replace(/\/+$/, "")}/request-password-reset`)}
            />
          ) : null}
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  input: { minHeight: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, fontSize: 16 },
});
