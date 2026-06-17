/**
 * AI Business Filtration — Gmail sync demo + leads list.
 */

import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

import { LeadCard } from "@/src/components/LeadCard";
import { PulseDot } from "@/src/components/PulseDot";
import { syncGmail, type LeadDTO } from "@/src/api";
import { useApp } from "@/src/app-context";
import { useToast } from "@/src/components/Toast";
import { Colors, Radii, Spacing } from "@/src/theme";

export default function LeadsScreen() {
  const { t } = useApp();
  const { toast } = useToast();
  const router = useRouter();
  const [leads, setLeads] = useState<LeadDTO[]>([]);
  const [scanned, setScanned] = useState<number>(0);
  const [syncing, setSyncing] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [progress] = useState(new Animated.Value(0));

  const runSync = useCallback(async () => {
    setSyncing(true);
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: 1800,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
    try {
      const res = await syncGmail();
      setLeads(res.leads);
      setScanned(res.scanned_messages);
      toast(t("leads.synced"), "success");
    } catch (e: unknown) {
      toast((e as Error).message, "danger");
    } finally {
      setSyncing(false);
    }
  }, [progress, t, toast]);

  useEffect(() => {
    void runSync();
  }, [runSync]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await runSync();
    setRefreshing(false);
  }, [runSync]);

  const progressWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["8%", "100%"],
  });

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.blue}
          />
        }
        testID="leads-scroll"
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>{t("leads.title")}</Text>
            <View style={styles.headerSub}>
              <PulseDot color={Colors.blue} size={6} active={syncing} />
              <Text style={styles.subtitle}>
                {syncing ? t("leads.syncing") : t("leads.scanned", { count: scanned })}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={runSync}
            style={[styles.syncBtn, syncing && { opacity: 0.6 }]}
            disabled={syncing}
            testID="leads-resync-button"
          >
            <Text style={styles.syncBtnText}>↻ Sync</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
        </View>

        {syncing && leads.length === 0 ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator color={Colors.blue} />
            <Text style={styles.loadingText}>{t("leads.syncing")}</Text>
          </View>
        ) : (
          <View style={styles.list}>
            {leads.map((lead) => (
              <LeadCard
                key={lead.id}
                id={lead.id}
                subject={lead.subject}
                senderName={lead.sender_name}
                category={lead.category}
                budget={lead.budget}
                platform={lead.platform}
                deadline={lead.deadline}
                score={lead.priority_score}
              />
            ))}
            {leads.length === 0 && (
              <Text style={styles.empty}>{t("leads.empty")}</Text>
            )}
          </View>
        )}

        <TouchableOpacity
          style={styles.helperRow}
          onPress={() => router.push("/(tabs)/voice")}
        >
          <Text style={styles.helperText}>
            Need to brief the team? Use the voice deck →
          </Text>
        </TouchableOpacity>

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
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 22,
    fontWeight: "300",
    letterSpacing: -0.3,
    writingDirection: "auto",
  },
  headerSub: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
  subtitle: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase",
    writingDirection: "auto",
  },
  syncBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.borderBlue,
    backgroundColor: "rgba(0,82,255,0.08)",
  },
  syncBtnText: {
    color: Colors.blue,
    fontWeight: "800",
    fontSize: 12,
    letterSpacing: 0.6,
  },
  progressTrack: {
    height: 3,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.05)",
    overflow: "hidden",
  },
  progressFill: {
    height: 3,
    backgroundColor: Colors.blue,
  },
  list: { gap: Spacing.md },
  loadingBox: {
    paddingVertical: Spacing.xl,
    alignItems: "center",
    gap: Spacing.sm,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: 12,
    writingDirection: "auto",
  },
  empty: {
    color: Colors.textMuted,
    fontSize: 13,
    textAlign: "center",
    paddingVertical: Spacing.xl,
    writingDirection: "auto",
  },
  helperRow: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    backgroundColor: Colors.surface,
  },
  helperText: {
    color: Colors.textSecondary,
    fontSize: 12,
    writingDirection: "auto",
  },
});
