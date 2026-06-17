/**
 * AdMob native banner placeholder.
 *
 * Production behaviour:
 *   • When the app is built with EAS, `react-native-google-mobile-ads` is
 *     wired in via the app.json plugin (added at publish time) and a
 *     <BannerAd unitId={...}/> mounts in this exact slot.
 *   • App ID:  ca-app-pub-1753578127151117~9956634268
 *   • Banner:  ca-app-pub-1753578127151117/1025381013
 *
 * Expo Go behaviour (this preview):
 *   • The Google ads SDK is a native module — not available in Expo Go.
 *     We render a high-fidelity placeholder so the layout and tap target
 *     stay identical between preview and production builds.
 *
 * Premium kill-switch:
 *   • The PARENT decides whether to mount this component. When
 *     session.isPremium === true the parent removes this from the tree
 *     entirely — there is no hidden ad request thread alive.
 */

import { StyleSheet, Text, View } from "react-native";

import { Colors, Radii, Spacing } from "@/src/theme";
import { useApp } from "@/src/app-context";

const ADMOB_BANNER_UNIT_ID = "ca-app-pub-1753578127151117/1025381013";

export function AdBanner() {
  const { t } = useApp();
  return (
    <View
      style={styles.wrap}
      accessibilityRole="banner"
      testID="admob-native-banner"
    >
      <View style={styles.row}>
        <View style={styles.thumb}>
          <Text style={styles.thumbGlyph}>Ad</Text>
        </View>
        <View style={styles.body}>
          <Text style={styles.label}>{t("dashboard.adBanner")}</Text>
          <Text style={styles.copy} numberOfLines={2}>
            {t("dashboard.adPlaceholder")}
          </Text>
        </View>
        <View style={styles.cta}>
          <Text style={styles.ctaText}>1.025…013</Text>
        </View>
      </View>
      <Text style={styles.unit} numberOfLines={1}>
        {ADMOB_BANNER_UNIT_ID}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: Colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.borderSubtle,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  thumb: {
    width: 36,
    height: 36,
    borderRadius: Radii.sm,
    backgroundColor: "#222",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  thumbGlyph: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
  },
  body: { flex: 1 },
  label: {
    color: Colors.textSecondary,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  copy: {
    color: Colors.textPrimary,
    fontSize: 12,
    marginTop: 2,
  },
  cta: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  ctaText: {
    color: Colors.textSecondary,
    fontSize: 10,
    fontWeight: "600",
  },
  unit: {
    color: Colors.textMuted,
    fontSize: 9,
    marginTop: 4,
    letterSpacing: 0.4,
  },
});
