/**
 * Main dashboard — Eisenhower quick-grid + stats + premium CTA + AdMob slot.
 */

import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Animated,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";

import { AdBanner } from "@/src/components/AdBanner";
import { AppButton } from "@/src/components/AppButton";
import { PulseDot } from "@/src/components/PulseDot";
import { listLeads, listTasks, type LeadDTO, type TaskDTO } from "@/src/api";
import { useApp } from "@/src/app-context";
import { Colors, Radii, Spacing } from "@/src/theme";

type QuadrantKey = "q1" | "q2" | "q3" | "q4";

const QUAD_LAYOUT: { key: QuadrantKey; tone: string; labelKey: string }[] = [
  { key: "q1", tone: Colors.red, labelKey: "matrix.q1" },
  { key: "q2", tone: Colors.blue, labelKey: "matrix.q2" },
  { key: "q3", tone: Colors.gold, labelKey: "matrix.q3" },
  { key: "q4", tone: Colors.textMuted, labelKey: "matrix.q4" },
];

export default function DashboardScreen() {
  const { t, session } = useApp();
  const router = useRouter();
  const [tasks, setTasks] = useState<TaskDTO[]>([]);
  const [leads, setLeads] = useState<LeadDTO[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [taskList, leadList] = await Promise.all([listTasks(), listLeads()]);
    setTasks(taskList);
    setLeads(leadList);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  }, [load]);

  const counts = useMemo(() => {
    const c: Record<QuadrantKey, number> = { q1: 0, q2: 0, q3: 0, q4: 0 };
    tasks.forEach((x) => {
      if (!x.done) c[x.quadrant]++;
    });
    return c;
  }, [tasks]);

  const openTasks = tasks.filter((x) => !x.done).length;
  const eliteLeads = leads.filter((l) => l.category === "High-Profit Leads").length;
  const pipeline = leads
    .filter((l) => l.category === "High-Profit Leads")
    .reduce((acc, l) => {
      const num = Number(l.budget.replace(/[^0-9.]/g, ""));
      return acc + (Number.isFinite(num) ? num : 0);
    }, 0);

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return t("dashboard.greetingMorning");
    if (h < 18) return t("dashboard.greetingAfternoon");
    return t("dashboard.greetingEvening");
  }, [t]);

  const isPremium = !!session?.isPremium;
  const name = session?.displayName?.split(" ")[0] ?? "Executive";

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Colors.gold}
            />
          }
          testID="dashboard-scroll"
        >
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.greeting}>{greeting},</Text>
              <Text style={styles.name} numberOfLines={1}>
                {name}.
              </Text>
            </View>
            <PremiumChip premium={isPremium} label={t("settings.premiumActive")} lockedLabel={t("settings.premiumInactive")} />
          </View>

          <View style={styles.statRow}>
            <StatCard
              accent={Colors.blue}
              label={t("dashboard.statTasks")}
              value={String(openTasks)}
            />
            <StatCard
              accent={Colors.gold}
              label={t("dashboard.statLeads")}
              value={String(eliteLeads)}
            />
            <StatCard
              accent={Colors.red}
              label={t("dashboard.statRevenue")}
              value={pipeline >= 1_000_000 ? `$${(pipeline / 1_000_000).toFixed(2)}M` : `$${(pipeline / 1000).toFixed(0)}k`}
            />
          </View>

          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>{t("dashboard.matrixTitle")}</Text>
              <View style={styles.subtitleRow}>
                <PulseDot color={Colors.red} size={6} />
                <Text style={styles.sectionSubtitle}>{t("dashboard.matrixSubtitle")}</Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => router.push("/(tabs)/matrix")}
              testID="dashboard-view-all-matrix"
            >
              <Text style={styles.linkText}>{t("dashboard.viewAll")} →</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.matrixGrid}>
            {QUAD_LAYOUT.map((q) => (
              <QuadrantCell
                key={q.key}
                count={counts[q.key]}
                tone={q.tone}
                label={t(q.labelKey)}
                urgent={q.key === "q1"}
                onPress={() => router.push("/(tabs)/matrix")}
                testID={`dashboard-quadrant-${q.key}`}
              />
            ))}
          </View>

          {!isPremium && (
            <TouchableOpacity
              style={styles.premiumCta}
              onPress={() => router.push("/checkout")}
              activeOpacity={0.9}
              testID="dashboard-upgrade-button"
            >
              <LinearGradient
                colors={["#1A1408", "#252013"]}
                style={StyleSheet.absoluteFillObject}
              />
              <View style={styles.premiumCtaInner}>
                <View style={styles.premiumIconBox}>
                  <Text style={styles.premiumGlyph}>★</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.premiumTitle}>{t("dashboard.upgrade")}</Text>
                  <Text style={styles.premiumSubtitle} numberOfLines={2}>
                    Polygon · USDT · direct to wallet · ads removed forever.
                  </Text>
                </View>
                <Text style={styles.premiumArrow}>›</Text>
              </View>
            </TouchableOpacity>
          )}

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Top elite leads</Text>
            <TouchableOpacity onPress={() => router.push("/(tabs)/leads")} testID="dashboard-view-leads">
              <Text style={styles.linkText}>{t("dashboard.viewAll")} →</Text>
            </TouchableOpacity>
          </View>

          {leads.slice(0, 3).map((l) => (
            <TouchableOpacity
              key={l.id}
              style={styles.miniLead}
              onPress={() => router.push(`/lead/${l.id}`)}
              activeOpacity={0.85}
              testID={`dashboard-mini-lead-${l.id}`}
            >
              <View
                style={[
                  styles.miniLeadBar,
                  { backgroundColor: l.category === "High-Profit Leads" ? Colors.gold : Colors.blue },
                ]}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.miniLeadSubject} numberOfLines={1}>
                  {l.subject}
                </Text>
                <Text style={styles.miniLeadMeta} numberOfLines={1}>
                  {l.budget} · {l.platform}
                </Text>
              </View>
              <Text style={[styles.miniLeadScore, { color: Colors.gold }]}>{l.priority_score}</Text>
            </TouchableOpacity>
          ))}

          <View style={{ height: Spacing.xl }} />
        </ScrollView>
      </SafeAreaView>

      {!isPremium && <AdBanner />}
    </View>
  );
}

function PremiumChip({ premium, label, lockedLabel }: { premium: boolean; label: string; lockedLabel: string }) {
  return (
    <View
      style={[
        styles.premiumChip,
        { borderColor: premium ? Colors.gold : Colors.borderStrong },
      ]}
      testID="dashboard-premium-chip"
    >
      <View
        style={[
          styles.premiumChipDot,
          { backgroundColor: premium ? Colors.gold : Colors.textMuted },
        ]}
      />
      <Text
        style={[
          styles.premiumChipText,
          { color: premium ? Colors.gold : Colors.textSecondary },
        ]}
      >
        {premium ? label : lockedLabel}
      </Text>
    </View>
  );
}

function StatCard({ accent, label, value }: { accent: string; label: string; value: string }) {
  return (
    <View style={[styles.stat, { borderColor: `${accent}44` }]}>
      <View style={[styles.statBar, { backgroundColor: accent }]} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function QuadrantCell({
  count,
  tone,
  label,
  urgent,
  onPress,
  testID,
}: {
  count: number;
  tone: string;
  label: string;
  urgent: boolean;
  onPress: () => void;
  testID?: string;
}) {
  const glow = useMemo(() => new Animated.Value(0), []);
  useEffect(() => {
    if (!urgent) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 1100, useNativeDriver: false }),
        Animated.timing(glow, { toValue: 0, duration: 1100, useNativeDriver: false }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [urgent, glow]);

  const borderColor = urgent
    ? glow.interpolate({
        inputRange: [0, 1],
        outputRange: [`${tone}44`, tone],
      })
    : `${tone}33`;

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={{ flexBasis: "48%", flexGrow: 1 }} testID={testID}>
      <Animated.View style={[styles.quadrant, { borderColor }]}>
        <View style={styles.quadrantHead}>
          <View style={[styles.quadrantDot, { backgroundColor: tone }]} />
          <Text style={[styles.quadrantLabel, { color: tone }]} numberOfLines={2}>
            {label}
          </Text>
        </View>
        <Text style={styles.quadrantCount}>{count}</Text>
        <Text style={styles.quadrantHint}>open</Text>
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },
  safe: { flex: 1 },
  scroll: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xl,
    gap: Spacing.lg,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  greeting: { color: Colors.textSecondary, fontSize: 13, writingDirection: "auto" },
  name: {
    color: Colors.textPrimary,
    fontSize: 26,
    fontWeight: "300",
    letterSpacing: -0.4,
    marginTop: 2,
    writingDirection: "auto",
  },
  premiumChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    borderWidth: 1,
    backgroundColor: "rgba(255,255,255,0.02)",
  },
  premiumChipDot: { width: 6, height: 6, borderRadius: 3 },
  premiumChipText: { fontSize: 10, fontWeight: "800", letterSpacing: 1 },

  statRow: { flexDirection: "row", gap: Spacing.sm },
  stat: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 4,
    minHeight: 90,
  },
  statBar: { width: 24, height: 3, borderRadius: 2, marginBottom: 6 },
  statValue: { color: Colors.textPrimary, fontSize: 20, fontWeight: "800" },
  statLabel: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    writingDirection: "auto",
  },

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  sectionTitle: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: "600",
    writingDirection: "auto",
  },
  subtitleRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 },
  sectionSubtitle: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  linkText: { color: Colors.blue, fontSize: 12, fontWeight: "700" },

  matrixGrid: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
  quadrant: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: Spacing.md,
    minHeight: 110,
    justifyContent: "space-between",
  },
  quadrantHead: { flexDirection: "row", alignItems: "center", gap: 6 },
  quadrantDot: { width: 6, height: 6, borderRadius: 3 },
  quadrantLabel: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.6,
    textTransform: "uppercase",
    flex: 1,
    writingDirection: "auto",
  },
  quadrantCount: {
    color: Colors.textPrimary,
    fontSize: 32,
    fontWeight: "800",
    marginTop: Spacing.sm,
  },
  quadrantHint: { color: Colors.textMuted, fontSize: 10, letterSpacing: 1.2, textTransform: "uppercase" },

  premiumCta: {
    borderRadius: Radii.xl,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.borderGold,
  },
  premiumCtaInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.md,
  },
  premiumIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(212,175,55,0.08)",
  },
  premiumGlyph: { color: Colors.gold, fontSize: 18, fontWeight: "900" },
  premiumTitle: {
    color: Colors.gold,
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: 0.4,
    writingDirection: "auto",
  },
  premiumSubtitle: { color: Colors.textSecondary, fontSize: 12, marginTop: 2, writingDirection: "auto" },
  premiumArrow: { color: Colors.gold, fontSize: 24, fontWeight: "300" },

  miniLead: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  miniLeadBar: { width: 3, height: 36, borderRadius: 2 },
  miniLeadSubject: { color: Colors.textPrimary, fontSize: 13, fontWeight: "600", writingDirection: "auto" },
  miniLeadMeta: { color: Colors.textMuted, fontSize: 11, marginTop: 2 },
  miniLeadScore: { fontSize: 16, fontWeight: "800" },
});
