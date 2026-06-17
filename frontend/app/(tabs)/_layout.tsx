/**
 * Bottom tabs for authenticated experience. Guards against missing session.
 */

import { Tabs, useRouter } from "expo-router";
import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";

import { useApp } from "@/src/app-context";
import { Colors } from "@/src/theme";

type IconProps = { focused: boolean; color: string };

function makeIcon(symbol: string) {
  const TabIcon = ({ focused, color }: IconProps) => (
    <View
      style={[
        tabIconStyles.wrap,
        focused && { backgroundColor: "rgba(0,82,255,0.12)" },
      ]}
    >
      <Text style={[tabIconStyles.glyph, { color }]}>{symbol}</Text>
    </View>
  );
  TabIcon.displayName = `TabIcon(${symbol})`;
  return TabIcon;
}

const tabIconStyles = StyleSheet.create({
  wrap: {
    width: 36,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  glyph: { fontSize: 14, fontWeight: "800", letterSpacing: 1 },
});

export default function TabsLayout() {
  const { session, ready, t } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (ready && !session) {
      router.replace("/");
    }
  }, [ready, session, router]);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.blue,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "700",
          letterSpacing: 0.6,
          marginBottom: 4,
        },
        tabBarStyle: {
          backgroundColor: "#0A0A0A",
          borderTopColor: Colors.borderSubtle,
          borderTopWidth: StyleSheet.hairlineWidth,
          height: 64,
          paddingTop: 4,
        },
        sceneStyle: { backgroundColor: Colors.bg },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{ title: t("nav.dashboard"), tabBarIcon: makeIcon("◐") }}
      />
      <Tabs.Screen
        name="leads"
        options={{ title: t("nav.leads"), tabBarIcon: makeIcon("✦") }}
      />
      <Tabs.Screen
        name="matrix"
        options={{ title: t("nav.matrix"), tabBarIcon: makeIcon("▦") }}
      />
      <Tabs.Screen
        name="voice"
        options={{ title: t("nav.voice"), tabBarIcon: makeIcon("◊") }}
      />
      <Tabs.Screen
        name="settings"
        options={{ title: t("nav.settings"), tabBarIcon: makeIcon("⚙") }}
      />
    </Tabs>
  );
}
