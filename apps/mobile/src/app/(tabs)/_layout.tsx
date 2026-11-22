import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs } from "expo-router";
import { useI18n } from "../../lib/i18n";
import { usePalette } from "../../ui/kit";

export default function TabsLayout() {
  const { t } = useI18n();
  const p = usePalette();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: p.primary,
        tabBarInactiveTintColor: p.muted,
        tabBarStyle: { backgroundColor: p.card, borderTopColor: p.border },
        headerStyle: { backgroundColor: p.card },
        headerTintColor: p.text,
        sceneStyle: { backgroundColor: p.bg },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("tabs.search"),
          tabBarIcon: ({ color, size }) => <Ionicons name="search" color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="watchlist"
        options={{
          title: t("tabs.watchlist"),
          tabBarIcon: ({ color, size }) => <Ionicons name="bookmark-outline" color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t("tabs.settings"),
          tabBarIcon: ({ color, size }) => <Ionicons name="settings-outline" color={color as string} size={size} />,
        }}
      />
    </Tabs>
  );
}
