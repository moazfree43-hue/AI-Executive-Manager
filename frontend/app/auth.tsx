/**
 * Onboarding / Auth — luxury sign-in with simulated root detection.
 */

import { useRouter, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  Animated,
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppButton } from "@/src/components/AppButton";
import { useApp } from "@/src/app-context";
import { Colors, Radii, Spacing } from "@/src/theme";
import { useToast } from "@/src/components/Toast";

const { width } = Dimensions.get("window");

export default function AuthScreen() {
  const { t, ready, session, signIn } = useApp();
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string }>();
  const initialMode: "signin" | "signup" = params.mode === "signup" ? "signup" : "signin";
  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const { toast } = useToast();
  const [loadingProvider, setLoadingProvider] = useState<null | "google" | "apple" | "email">(null);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");

  // Simulated root/jailbreak heuristic (real apps use jail-monkey in a dev build).
  const rooted = useMemo(() => false, []);

  useEffect(() => {
    if (ready && session) {
      router.replace("/(tabs)/dashboard");
    }
  }, [ready, session, router]);

  useEffect(() => {
    if (params.mode === "signup" || params.mode === "signin") {
      setMode(params.mode);
    }
  }, [params.mode]);

  const handleProvider = async (provider: "google" | "apple") => {
    if (rooted) {
      toast(t("auth.rootDetected"), "danger");
      return;
    }
    try {
      setLoadingProvider(provider);
      await signIn(provider, { intent: mode });
      router.replace("/(tabs)/dashboard");
    } catch (e: unknown) {
      toast((e as Error).message, "danger");
    } finally {
      setLoadingProvider(null);
    }
  };

  const handleEmail = async () => {
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedName = (name || "Executive").trim();
    if (!trimmedEmail.includes("@")) {
      toast("Please enter a valid email", "danger");
      return;
    }
    if (mode === "signup" && trimmedName.length < 2) {
      toast("Please enter your name", "danger");
      return;
    }
    try {
      setLoadingProvider("email");
      await signIn("email", { email: trimmedEmail, displayName: trimmedName, intent: mode });
      router.replace("/(tabs)/dashboard");
    } catch (e: unknown) {
      toast((e as Error).message, "danger");
    } finally {
      setLoadingProvider(null);
    }
  };

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#0B0B0B", "#161616", "#0B0B0B"]}
        style={StyleSheet.absoluteFillObject}
      />
      <Halo />
      <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.brandRow}>
            <View style={styles.crest}>
              <View style={styles.crestInner}>
                <Text style={styles.crestGlyph}>AE</Text>
              </View>
            </View>
            <Text style={styles.brandOverline}>EXECUTIVE OS · v1.0</Text>
          </View>

          <View style={styles.hero}>
            <Text style={styles.heroTitle}>{t("app.title")}</Text>
            <Text style={styles.heroSubtitle}>{t("app.tagline")}</Text>

            <View style={styles.pillRow}>
              <SecurityPill label="SSL · PINNED" tone="blue" />
              <SecurityPill label="JB · GUARD" tone="red" />
              <SecurityPill label="VAULT · KEYCHAIN" tone="gold" />
            </View>
          </View>

          <View style={styles.featureGrid}>
            <FeatureCard
              accent={Colors.gold}
              title="High-profit leads"
              body="Inbox auto-filtered into elite revenue cards."
            />
            <FeatureCard
              accent={Colors.blue}
              title="Voice priority matrix"
              body="Speak. The AI files it under the correct quadrant."
            />
            <FeatureCard
              accent={Colors.red}
              title="Critical TTS alarms"
              body="Overrides silent mode for the moments that matter."
            />
            <FeatureCard
              accent={Colors.gold}
              title="P2P Premium"
              body="USDT direct to wallet. No store cut."
            />
          </View>

          <View style={styles.authBlock}>
            <View style={styles.modeRow}>
              <TouchableOpacity
                onPress={() => setMode("signin")}
                style={[styles.modeChip, mode === "signin" && styles.modeChipActive]}
                testID="auth-mode-signin"
              >
                <Text style={[styles.modeText, mode === "signin" && styles.modeTextActive]}>
                  Sign In
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setMode("signup")}
                style={[styles.modeChip, mode === "signup" && styles.modeChipActive]}
                testID="auth-mode-signup"
              >
                <Text style={[styles.modeText, mode === "signup" && styles.modeTextActive]}>
                  Create Account
                </Text>
              </TouchableOpacity>
            </View>

            {mode === "signup" && (
              <TextInput
                style={styles.input}
                placeholder="Full name"
                placeholderTextColor={Colors.textMuted}
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
                returnKeyType="next"
                testID="auth-name-input"
              />
            )}
            <TextInput
              style={styles.input}
              placeholder="Email address"
              placeholderTextColor={Colors.textMuted}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              returnKeyType="go"
              onSubmitEditing={handleEmail}
              testID="auth-email-input"
            />
            <AppButton
              variant="premium"
              label={
                loadingProvider === "email"
                  ? "Working…"
                  : mode === "signup"
                    ? "Create with Email"
                    : "Continue with Email"
              }
              onPress={handleEmail}
              loading={loadingProvider === "email"}
              full
              testID="auth-email-submit"
            />

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.dividerLine} />
            </View>

            <AppButton
              variant="secondary"
              label={t("auth.continueApple")}
              onPress={() => handleProvider("apple")}
              loading={loadingProvider === "apple"}
              full
              testID="auth-apple-button"
            />
            <View style={{ height: Spacing.sm }} />
            <AppButton
              variant="active"
              label={t("auth.continueGoogle")}
              onPress={() => handleProvider("google")}
              loading={loadingProvider === "google"}
              full
              testID="auth-google-button"
            />
            <Text style={styles.footer}>{t("auth.security")}</Text>
            <Text style={styles.support}>Official contact · moazvip43@gmail.com</Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function Halo() {
  const anim = useMemo(() => new Animated.Value(0), []);
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 5000, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0, duration: 5000, useNativeDriver: true }),
      ]),
    ).start();
  }, [anim]);
  const opacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0.25, 0.55] });
  return (
    <Animated.View pointerEvents="none" style={[styles.halo, { opacity }]}>
      <View style={styles.haloOrbGold} />
      <View style={styles.haloOrbBlue} />
    </Animated.View>
  );
}

function SecurityPill({ label, tone }: { label: string; tone: "blue" | "red" | "gold" }) {
  const color = tone === "blue" ? Colors.blue : tone === "red" ? Colors.red : Colors.gold;
  return (
    <View style={[styles.pill, { borderColor: `${color}66` }]}>
      <View style={[styles.pillDot, { backgroundColor: color }]} />
      <Text style={[styles.pillText, { color }]}>{label}</Text>
    </View>
  );
}

function FeatureCard({ accent, title, body }: { accent: string; title: string; body: string }) {
  return (
    <View style={[styles.feature, { borderColor: `${accent}55` }]} testID={`feature-${title}`}>
      <View style={[styles.featureBar, { backgroundColor: accent }]} />
      <Text style={styles.featureTitle}>{title}</Text>
      <Text style={styles.featureBody}>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },
  safe: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xl,
    gap: Spacing.lg,
  },
  halo: {
    position: "absolute",
    top: -60,
    left: -60,
    right: -60,
    bottom: -60,
  },
  haloOrbGold: {
    position: "absolute",
    top: width * 0.1,
    right: -width * 0.2,
    width: width * 0.9,
    height: width * 0.9,
    borderRadius: width,
    backgroundColor: Colors.gold,
    opacity: 0.08,
  },
  haloOrbBlue: {
    position: "absolute",
    bottom: -width * 0.4,
    left: -width * 0.2,
    width: width * 0.9,
    height: width * 0.9,
    borderRadius: width,
    backgroundColor: Colors.blue,
    opacity: 0.06,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  crest: {
    width: 56,
    height: 56,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  crestInner: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "#1A1408",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: `${Colors.gold}44`,
  },
  crestGlyph: {
    color: Colors.gold,
    fontSize: 16,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  brandOverline: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 2,
  },
  hero: { marginTop: Spacing.md, gap: 10 },
  heroTitle: {
    color: Colors.textPrimary,
    fontSize: 34,
    fontWeight: "300",
    letterSpacing: -0.5,
    writingDirection: "auto",
  },
  heroSubtitle: {
    color: Colors.textSecondary,
    fontSize: 15,
    lineHeight: 22,
    writingDirection: "auto",
  },
  pillRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: Spacing.sm,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderRadius: Radii.pill,
    backgroundColor: "rgba(255,255,255,0.02)",
  },
  pillDot: { width: 6, height: 6, borderRadius: 3 },
  pillText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.4,
  },
  featureGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  feature: {
    flexGrow: 1,
    flexBasis: "47%",
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 6,
  },
  featureBar: {
    width: 28,
    height: 3,
    borderRadius: 2,
    marginBottom: 4,
  },
  featureTitle: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: "700",
    writingDirection: "auto",
  },
  featureBody: {
    color: Colors.textSecondary,
    fontSize: 11.5,
    lineHeight: 16,
    writingDirection: "auto",
  },
  authBlock: { marginTop: Spacing.lg, gap: Spacing.sm },
  modeRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: Radii.pill,
    padding: 4,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    marginBottom: Spacing.sm,
  },
  modeChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Radii.pill,
    alignItems: "center",
  },
  modeChipActive: { backgroundColor: "rgba(212,175,55,0.14)" },
  modeText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  modeTextActive: { color: Colors.gold },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    color: Colors.textPrimary,
    fontSize: 14,
    writingDirection: "auto",
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginVertical: Spacing.xs,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.borderSubtle },
  dividerText: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.4,
  },
  footer: {
    color: Colors.textMuted,
    fontSize: 11,
    textAlign: "center",
    marginTop: Spacing.md,
    letterSpacing: 0.4,
    writingDirection: "auto",
  },
  support: {
    color: Colors.gold,
    fontSize: 11,
    fontWeight: "700",
    textAlign: "center",
    letterSpacing: 0.6,
    marginTop: 2,
  },
});
