import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useColorScheme,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import type { Status } from "@gns/core";

export interface Palette {
  bg: string;
  card: string;
  text: string;
  muted: string;
  border: string;
  primary: string;
  onPrimary: string;
  available: string;
  taken: string;
  uncertain: string;
  danger: string;
}

const light: Palette = {
  bg: "#F6F7F9",
  card: "#FFFFFF",
  text: "#14171F",
  muted: "#5F6675",
  border: "#E2E5EB",
  primary: "#2F5BEA",
  onPrimary: "#FFFFFF",
  available: "#14804A",
  taken: "#6B7280",
  uncertain: "#B45309",
  danger: "#C62828",
};

const dark: Palette = {
  bg: "#0E1116",
  card: "#171B22",
  text: "#EEF1F6",
  muted: "#9AA3B2",
  border: "#2A303B",
  primary: "#6C8CFF",
  onPrimary: "#0E1116",
  available: "#3DD68C",
  taken: "#9AA3B2",
  uncertain: "#F5A524",
  danger: "#FF6B6B",
};

export function usePalette(): Palette {
  return useColorScheme() === "dark" ? dark : light;
}

export function statusColor(p: Palette, s: Status): string {
  if (s === "available") return p.available;
  if (s === "taken") return p.taken;
  return p.uncertain;
}

export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  const p = usePalette();
  if (!scroll) return <View style={[styles.screen, { backgroundColor: p.bg }]}>{children}</View>;
  return (
    <ScrollView
      style={{ backgroundColor: p.bg }}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const p = usePalette();
  return <View style={[styles.card, { backgroundColor: p.card, borderColor: p.border }, style]}>{children}</View>;
}

export function H1({ children }: { children: ReactNode }) {
  const p = usePalette();
  return <Text style={[styles.h1, { color: p.text }]}>{children}</Text>;
}

export function H2({ children }: { children: ReactNode }) {
  const p = usePalette();
  return <Text style={[styles.h2, { color: p.text }]}>{children}</Text>;
}

export function Body({
  children,
  muted,
  style,
  selectable,
}: {
  children: ReactNode;
  muted?: boolean;
  style?: StyleProp<TextStyle>;
  selectable?: boolean;
}) {
  const p = usePalette();
  return (
    <Text selectable={selectable} style={[styles.body, { color: muted ? p.muted : p.text }, style]}>
      {children}
    </Text>
  );
}

export function Button({
  title,
  onPress,
  kind = "primary",
  disabled,
  loading,
  style,
}: {
  title: string;
  onPress: () => void;
  kind?: "primary" | "secondary" | "danger" | "link";
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const p = usePalette();
  const bg = kind === "primary" ? p.primary : kind === "danger" ? p.danger : "transparent";
  const fg = kind === "primary" || kind === "danger" ? p.onPrimary : p.primary;
  const border = kind === "secondary" ? p.primary : "transparent";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled || !!loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        kind === "link" ? styles.link : styles.button,
        { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.5 : pressed ? 0.8 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <Text style={[styles.buttonText, { color: fg }, kind === "link" && styles.linkText]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress: () => void }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      style={[
        styles.chip,
        { borderColor: active ? p.primary : p.border, backgroundColor: active ? p.primary : p.card },
      ]}
    >
      <Text style={{ color: active ? p.onPrimary : p.text, fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

export function Badge({ label, color }: { label: string; color: string }) {
  return (
    <View style={[styles.badge, { borderColor: color }]}>
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

/** A tappable settings style row. */
export function Row({
  title,
  value,
  onPress,
  danger,
}: {
  title: string;
  value?: string;
  onPress?: () => void;
  danger?: boolean;
}) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderBottomColor: p.border, opacity: pressed ? 0.6 : 1 }]}
    >
      <Text style={[styles.rowTitle, { color: danger ? p.danger : p.text }]}>{title}</Text>
      {value ? <Text style={[styles.rowValue, { color: p.muted }]}>{value}</Text> : null}
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 48, gap: 16 },
  card: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: 16, gap: 10 },
  h1: { fontSize: 26, fontWeight: "700" },
  h2: { fontSize: 18, fontWeight: "600" },
  body: { fontSize: 15, lineHeight: 21 },
  button: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: { fontSize: 16, fontWeight: "600", textAlign: "center" },
  link: { minHeight: 36, justifyContent: "center" },
  linkText: { fontWeight: "500" },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  badge: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontSize: 12, fontWeight: "600" },
  row: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  rowTitle: { fontSize: 16, flexShrink: 1 },
  rowValue: { fontSize: 15, flexShrink: 1, textAlign: "right" },
});
