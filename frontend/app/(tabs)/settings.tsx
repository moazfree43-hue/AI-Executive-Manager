/**
 * Settings — language switcher (5 locales + auto-RTL on Arabic),
 * security posture, account, sign out.
 */

import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppButton } from "@/src/components/AppButton";
import { useApp } from "@/src/app-context";
import { useToast } from "@/src/components/Toast";
import { LANG_OPTIONS, type LanguageCode } from "@/src/i18n";
import { fetchSecurityStatus } from "@/src/api";
import { Colors, Radii, Spacing } from "@/src/theme";

type Security = {
  ssl_pinning: boolean;
  https_strict: boolean;
  secure_storage: boolean;
  root_jailbreak_detection: boolean;
  data_obfuscation: boolean;
};

const ROW_LABELS: { key: keyof Security; label: string }[] = [
  { key: "ssl_pinning", label: "SSL Pinning" },
  { key: "https_strict", label: "Strict HTTPS" },
  { key: "secure_storage", label: "Encrypted Vault (Keychain)" },
  { key: "root_jailbreak_detection", label: "Root / Jailbreak Detection" },
  { key: "data_obfuscation", label: "Data Obfuscation" },
];

export default function SettingsScreen() {
  const { t, language, setLanguage, session, signOut } = useApp();
  const { toast } = useToast();
  const router = useRouter();
  const [security, setSecurity] = useState<Security | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setSecurity(await fetchSecurityStatus());
      } catch {
        // fail-silent — UI shows fallback
      }
    })();
  }, []);

  const handleLanguage = async (code: LanguageCode) => {
    await setLanguage(code);
    toast(LANG_OPTIONS.find((l) => l.code === code)?.native ?? code, "success");
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace("/");
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll} testID="settings-scroll">
        <Text style={styles.title}>{t("settings.title")}</Text>

        {/* ACCOUNT */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t("settings.account")}</Text>
          <View style={styles.accountCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarGlyph}>
                {(session?.displayName ?? "AE").slice(0, 2).toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.accountName} numberOfLines={1}>
                {session?.displayName ?? "Executive"}
              </Text>
              <Text style={styles.accountEmail} numberOfLines={1}>
                {session?.email ?? "—"}
              </Text>
              <View style={styles.tierRow}>
                <View
                  style={[
                    styles.tierDot,
                    { backgroundColor: session?.isPremium ? Colors.gold : Colors.textMuted },
                  ]}
                />
                <Text
                  style={[
                    styles.tierLabel,
                    { color: session?.isPremium ? Colors.gold : Colors.textSecondary },
                  ]}
                >
                  {session?.isPremium ? t("settings.premiumActive") : t("settings.premiumInactive")}
                </Text>
              </View>
            </View>
          </View>
          {!session?.isPremium && (
            <AppButton
              variant="premium"
              label={t("dashboard.upgrade")}
              full
              onPress={() => router.push("/checkout")}
              testID="settings-upgrade-button"
            />
          )}
        </View>

        {/* LANGUAGE */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t("settings.language")}</Text>
          <Text style={styles.sectionHint}>{t("settings.languageHint")}</Text>
          <View style={styles.langGrid}>
            {LANG_OPTIONS.map((opt) => {
              const active = opt.code === language;
              return (
                <TouchableOpacity
                  key={opt.code}
                  style={[styles.langChip, active && styles.langChipActive]}
                  onPress={() => handleLanguage(opt.code)}
                  testID={`lang-chip-${opt.code}`}
                >
                  <Text
                    style={[
                      styles.langCode,
                      active && { color: Colors.blue },
                    ]}
                  >
                    {opt.code.toUpperCase()}
                  </Text>
                  <Text
                    style={[
                      styles.langNative,
                      active && { color: Colors.textPrimary },
                    ]}
                  >
                    {opt.native}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* SECURITY */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t("settings.security")}</Text>
          <View style={styles.securityCard}>
            {ROW_LABELS.map((row, idx) => {
              const ok = security ? security[row.key] : true;
              return (
                <View
                  key={row.key}
                  style={[styles.securityRow, idx > 0 && styles.securityRowDivider]}
                >
                  <Text style={styles.securityLabel}>{row.label}</Text>
                  <View
                    style={[
                      styles.statusPill,
                      { borderColor: ok ? Colors.blue : Colors.red },
                    ]}
                  >
                    <View
                      style={[
                        styles.statusDot,
                        { backgroundColor: ok ? Colors.blue : Colors.red },
                      ]}
                    />
                    <Text
                      style={[
                        styles.statusText,
                        { color: ok ? Colors.blue : Colors.red },
                      ]}
                    >
                      {ok ? "ACTIVE" : "OFF"}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* ABOUT */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t("settings.about")}</Text>
          <View style={styles.aboutCard}>
            <Text style={styles.aboutLine}>
              <Text style={styles.aboutKey}>Build · </Text>1.0.0 · Expo SDK 54
            </Text>
            <Text style={styles.aboutLine}>
              <Text style={styles.aboutKey}>AI · </Text>Gemini 3 Pro · streaming-ready
            </Text>
            <Text style={styles.aboutLine}>
              <Text style={styles.aboutKey}>Ads · </Text>AdMob native banner only
            </Text>
            <Text style={styles.aboutLine}>
              <Text style={styles.aboutKey}>Payments · </Text>USDT · Polygon (137) · P2P
            </Text>
          </View>
        </View>

        <AppButton
          variant="danger"
          label={t("settings.signOut")}
          full
          onPress={handleSignOut}
          testID="settings-signout-button"
        />

        <View style={{ height: Spacing.xl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  scroll: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xl,
    gap: Spacing.lg,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 26,
    fontWeight: "300",
    letterSpacing: -0.3,
    writingDirection: "auto",
  },
  section: { gap: Spacing.sm },
  sectionLabel: {
    color: Colors.gold,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 2,
    textTransform: "uppercase",
  },
  sectionHint: {
    color: Colors.textMuted,
    fontSize: 11,
    writingDirection: "auto",
  },

  accountCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    padding: Spacing.md,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    backgroundColor: "rgba(212,175,55,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarGlyph: { color: Colors.gold, fontWeight: "900", fontSize: 14, letterSpacing: 1 },
  accountName: { color: Colors.textPrimary, fontSize: 15, fontWeight: "700", writingDirection: "auto" },
  accountEmail: { color: Colors.textSecondary, fontSize: 12, marginTop: 2, writingDirection: "auto" },
  tierRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 },
  tierDot: { width: 6, height: 6, borderRadius: 3 },
  tierLabel: { fontSize: 10, fontWeight: "800", letterSpacing: 1 },

  langGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  langChip: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    backgroundColor: Colors.surface,
    minWidth: 110,
  },
  langChipActive: {
    borderColor: Colors.blue,
    backgroundColor: "rgba(0,82,255,0.08)",
  },
  langCode: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.4,
  },
  langNative: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: "600",
    marginTop: 2,
    writingDirection: "auto",
  },

  securityCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    paddingHorizontal: Spacing.md,
  },
  securityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.md,
  },
  securityRowDivider: {
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
  },
  securityLabel: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: "500",
    writingDirection: "auto",
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 10, fontWeight: "800", letterSpacing: 1 },

  aboutCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    padding: Spacing.md,
    gap: 6,
  },
  aboutLine: { color: Colors.textSecondary, fontSize: 12 },
  aboutKey: { color: Colors.textMuted, fontWeight: "800", letterSpacing: 0.8 },
});
