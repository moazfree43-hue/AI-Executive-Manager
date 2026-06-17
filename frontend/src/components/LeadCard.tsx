/**
 * Lead row card. Three lines: Budget, Platform, Deadline. Tap to detail.
 */

import { useRouter } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { useApp } from "@/src/app-context";
import { Colors, Radii, Spacing } from "@/src/theme";

type Props = {
  id: string;
  subject: string;
  senderName: string;
  category: string;
  budget: string;
  platform: string;
  deadline: string;
  score: number;
};

export function LeadCard(props: Props) {
  const router = useRouter();
  const { t } = useApp();

  const accent =
    props.category === "High-Profit Leads" ? Colors.gold : Colors.blue;

  return (
    <TouchableOpacity
      style={[styles.card, { borderColor: `${accent}55` }]}
      onPress={() => router.push(`/lead/${props.id}`)}
      activeOpacity={0.85}
      testID={`lead-card-${props.id}`}
    >
      <View style={styles.headerRow}>
        <View style={[styles.badge, { borderColor: accent }]}>
          <View style={[styles.dot, { backgroundColor: accent }]} />
          <Text style={[styles.badgeText, { color: accent }]}>
            {props.category}
          </Text>
        </View>
        <View style={styles.scoreWrap}>
          <Text style={styles.scoreLabel}>SCORE</Text>
          <Text style={styles.scoreValue}>{props.score}</Text>
        </View>
      </View>

      <Text style={styles.subject} numberOfLines={1}>
        {props.subject}
      </Text>
      <Text style={styles.sender} numberOfLines={1}>
        {props.senderName}
      </Text>

      <View style={styles.divider} />

      <View style={styles.line}>
        <Text style={styles.lineLabel}>{t("leads.budget")}</Text>
        <Text style={[styles.lineValue, { color: Colors.gold }]} numberOfLines={1}>
          {props.budget}
        </Text>
      </View>
      <View style={styles.line}>
        <Text style={styles.lineLabel}>{t("leads.platform")}</Text>
        <Text style={styles.lineValue} numberOfLines={1}>
          {props.platform}
        </Text>
      </View>
      <View style={styles.line}>
        <Text style={styles.lineLabel}>{t("leads.deadline")}</Text>
        <Text style={[styles.lineValue, { color: Colors.red }]} numberOfLines={1}>
          {props.deadline}
        </Text>
      </View>

      <View style={styles.ctaRow}>
        <Text style={styles.ctaText} testID={`lead-cta-${props.id}`}>
          {t("leads.generate")} →
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 6,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderRadius: Radii.pill,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  scoreWrap: { alignItems: "flex-end" },
  scoreLabel: {
    color: Colors.textMuted,
    fontSize: 9,
    letterSpacing: 1.2,
    fontWeight: "700",
  },
  scoreValue: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: "800",
  },
  subject: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: "600",
    marginTop: 8,
  },
  sender: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderSubtle,
    marginVertical: Spacing.sm,
  },
  line: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 3,
  },
  lineLabel: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  lineValue: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: "600",
    maxWidth: "65%",
    textAlign: "right",
  },
  ctaRow: {
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
  },
  ctaText: {
    color: Colors.blue,
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
});
