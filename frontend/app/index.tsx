/**
 * Welcome / Landing — first impression for app + web.
 * Two CTAs: [Create New Account] → /auth?mode=signup, [Sign In] → /auth?mode=signin.
 * Marketing copy uses fade-in + stagger animation.
 */

import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";

import { useApp } from "@/src/app-context";
import { Colors, Radii, Spacing } from "@/src/theme";

const { width } = Dimensions.get("window");

const BENEFITS = [
  {
    accent: Colors.gold,
    title: "For Brands.",
    body: "Auto-filter your inbox into elite revenue cards. Negotiate at AI speed.",
  },
  {
    accent: Colors.blue,
    title: "For Celebrities.",
    body: "A private, encrypted command center. Off-store. Off-radar.",
  },
  {
    accent: Colors.red,
    title: "For Business.",
    body: "Eisenhower priority matrix, smart voice alarms, AI-drafted contracts.",
  },
];

const SUPPORT_EMAIL = "moazvip43@gmail.com";

export default function Welcome() {
  const { ready, session, t } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (ready && session) {
      router.replace("/(tabs)/dashboard");
    }
  }, [ready, session, router]);

  const fades = useMemo(
    () => Array.from({ length: 6 }, () => new Animated.Value(0)),
    [],
  );
  const ys = useMemo(
    () => Array.from({ length: 6 }, () => new Animated.Value(14)),
    [],
  );

  useEffect(() => {
    Animated.stagger(
      120,
      fades.map((f, i) =>
        Animated.parallel([
          Animated.timing(f, {
            toValue: 1,
            duration: 540,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(ys[i], {
            toValue: 0,
            duration: 540,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      ),
    ).start();
  }, [fades, ys]);

  const fadeStyle = (idx: number) => ({
    opacity: fades[idx],
    transform: [{ translateY: ys[idx] }],
  });

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#0B0B0B", "#161616", "#0B0B0B"]}
        style={StyleSheet.absoluteFillObject}
      />
      <HaloBackdrop />
      <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <Animated.View style={[styles.brandRow, fadeStyle(0)]}>
            <View style={styles.crest}>
              <Text style={styles.crestGlyph}>AE</Text>
            </View>
            <Text style={styles.brandOverline}>EXECUTIVE OS · v1.0</Text>
          </Animated.View>

          <Animated.View style={fadeStyle(1)}>
            <Text style={styles.kicker}>AI EXECUTIVE MANAGER</Text>
          </Animated.View>

          <Animated.Text style={[styles.headline, fadeStyle(2)]}>
            Your <Text style={styles.headlineGold}>elite autonomous{"\n"}assistant</Text>{" "}
            for brands, celebrities,{"\n"}and business management.
          </Animated.Text>

          <Animated.Text style={[styles.sub, fadeStyle(3)]}>
            One private command center. Off-store, encrypted, multi-language.
          </Animated.Text>

          <View style={styles.benefits}>
            {BENEFITS.map((b, i) => (
              <Animated.View
                key={b.title}
                style={[styles.benefitCard, { borderColor: `${b.accent}55` }, fadeStyle(3 + i)]}
              >
                <View style={[styles.benefitBar, { backgroundColor: b.accent }]} />
                <Text style={styles.benefitTitle}>{b.title}</Text>
                <Text style={styles.benefitBody}>{b.body}</Text>
              </Animated.View>
            ))}
          </View>

          <Animated.View style={[styles.ctaBlock, fadeStyle(5)]}>
            <TouchableOpacity
              style={styles.ctaPrimary}
              onPress={() => router.push("/auth?mode=signup")}
              activeOpacity={0.88}
              testID="welcome-create-account"
            >
              <LinearGradient
                colors={[Colors.gold, "#B4912B"]}
                style={StyleSheet.absoluteFillObject}
              />
              <Text style={styles.ctaPrimaryText}>Create New Account</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.ctaSecondary}
              onPress={() => router.push("/auth?mode=signin")}
              activeOpacity={0.88}
              testID="welcome-sign-in"
            >
              <Text style={styles.ctaSecondaryText}>Sign In</Text>
            </TouchableOpacity>
          </Animated.View>

          <Text style={styles.support} testID="welcome-support-email">
            Official contact · {SUPPORT_EMAIL}
          </Text>
          <Text style={styles.footnote}>{t("auth.security")}</Text>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function HaloBackdrop() {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 5000, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0, duration: 5000, useNativeDriver: true }),
      ]),
    ).start();
  }, [anim]);
  const opacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0.22, 0.55] });
  return (
    <Animated.View pointerEvents="none" style={[styles.halo, { opacity }]}>
      <View style={styles.haloGold} />
      <View style={styles.haloBlue} />
      <View style={styles.haloRed} />
    </Animated.View>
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
  halo: { position: "absolute", top: -60, left: -60, right: -60, bottom: -60 },
  haloGold: {
    position: "absolute",
    top: -width * 0.1,
    right: -width * 0.2,
    width: width * 0.9,
    height: width * 0.9,
    borderRadius: width,
    backgroundColor: Colors.gold,
    opacity: 0.08,
  },
  haloBlue: {
    position: "absolute",
    bottom: -width * 0.3,
    left: -width * 0.25,
    width: width * 0.95,
    height: width * 0.95,
    borderRadius: width,
    backgroundColor: Colors.blue,
    opacity: 0.07,
  },
  haloRed: {
    position: "absolute",
    top: width * 0.4,
    left: width * 0.1,
    width: width * 0.4,
    height: width * 0.4,
    borderRadius: width,
    backgroundColor: Colors.red,
    opacity: 0.04,
  },
  brandRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  crest: {
    width: 52,
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    backgroundColor: "#1A1408",
    alignItems: "center",
    justifyContent: "center",
  },
  crestGlyph: { color: Colors.gold, fontWeight: "900", fontSize: 15, letterSpacing: 1.5 },
  brandOverline: { color: Colors.textMuted, fontSize: 10, fontWeight: "700", letterSpacing: 2 },
  kicker: {
    color: Colors.gold,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 3,
    marginTop: Spacing.md,
  },
  headline: {
    color: Colors.textPrimary,
    fontSize: 30,
    fontWeight: "300",
    lineHeight: 38,
    letterSpacing: -0.4,
    marginTop: 6,
    writingDirection: "auto",
  },
  headlineGold: { color: Colors.gold, fontWeight: "400" },
  sub: { color: Colors.textSecondary, fontSize: 14, lineHeight: 20, writingDirection: "auto" },
  benefits: { gap: Spacing.sm, marginTop: Spacing.sm },
  benefitCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 4,
  },
  benefitBar: { width: 28, height: 3, borderRadius: 2, marginBottom: 4 },
  benefitTitle: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: "700",
    writingDirection: "auto",
  },
  benefitBody: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    writingDirection: "auto",
  },
  ctaBlock: { gap: Spacing.sm, marginTop: Spacing.sm },
  ctaPrimary: {
    height: 54,
    borderRadius: Radii.lg,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  ctaPrimaryText: { color: "#0A0A0A", fontSize: 15, fontWeight: "800", letterSpacing: 0.3 },
  ctaSecondary: {
    height: 54,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.blue,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,82,255,0.08)",
  },
  ctaSecondaryText: { color: Colors.blue, fontSize: 15, fontWeight: "800", letterSpacing: 0.3 },
  support: {
    color: Colors.gold,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    textAlign: "center",
    marginTop: Spacing.md,
  },
  footnote: {
    color: Colors.textMuted,
    fontSize: 11,
    textAlign: "center",
    letterSpacing: 0.3,
    marginTop: 2,
  },
});
