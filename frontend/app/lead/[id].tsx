/**
 * Lead detail — full email card + Gemini 3 Pro contract negotiation reply.
 */

import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Clipboard from "expo-clipboard";

import { AppButton } from "@/src/components/AppButton";
import { PulseDot } from "@/src/components/PulseDot";
import { generateLeadResponse, getLead, type LeadDTO } from "@/src/api";
import { useApp } from "@/src/app-context";
import { useToast } from "@/src/components/Toast";
import { Colors, Radii, Spacing } from "@/src/theme";

export default function LeadDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { t, language } = useApp();
  const { toast } = useToast();

  const [lead, setLead] = useState<LeadDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [reply, setReply] = useState<{ subject: string; body: string } | null>(null);
  const [tone, setTone] = useState<"formal" | "warm" | "assertive">("formal");

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        setLead(await getLead(id));
      } catch (e: unknown) {
        toast((e as Error).message, "danger");
      } finally {
        setLoading(false);
      }
    })();
  }, [id, toast]);

  const generate = async () => {
    if (!lead) return;
    setGenerating(true);
    setReply(null);
    try {
      const r = await generateLeadResponse(lead.id, language, tone);
      setReply({ subject: r.subject, body: r.body });
    } catch (e: unknown) {
      toast((e as Error).message, "danger");
    } finally {
      setGenerating(false);
    }
  };

  const copy = async () => {
    if (!reply) return;
    await Clipboard.setStringAsync(`${reply.subject}\n\n${reply.body}`);
    toast(t("leads.copied"), "success");
  };

  if (loading || !lead) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={styles.loading}>
          <ActivityIndicator color={Colors.gold} />
        </View>
      </SafeAreaView>
    );
  }

  const accent =
    lead.category === "High-Profit Leads" ? Colors.gold : Colors.blue;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.headerBar}>
        <TouchableOpacity onPress={() => router.back()} testID="lead-back">
          <Text style={styles.back}>← Back</Text>
        </TouchableOpacity>
        <View style={[styles.categoryChip, { borderColor: accent }]}>
          <View style={[styles.catDot, { backgroundColor: accent }]} />
          <Text style={[styles.catText, { color: accent }]}>{lead.category}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} testID="lead-scroll">
        <Text style={styles.subject}>{lead.subject}</Text>
        <Text style={styles.from}>
          {lead.sender_name} · <Text style={styles.email}>{lead.sender_email}</Text>
        </Text>

        <View style={styles.summary}>
          <SummaryRow label={t("leads.budget")} value={lead.budget} accent={Colors.gold} />
          <SummaryRow label={t("leads.platform")} value={lead.platform} accent={Colors.blue} />
          <SummaryRow label={t("leads.deadline")} value={lead.deadline} accent={Colors.red} />
        </View>

        <View style={styles.preview}>
          <Text style={styles.previewLabel}>EMAIL PREVIEW</Text>
          <Text style={styles.previewBody}>{lead.body_preview}</Text>
        </View>

        <View style={styles.toneRow}>
          {(["formal", "warm", "assertive"] as const).map((opt) => (
            <TouchableOpacity
              key={opt}
              onPress={() => setTone(opt)}
              style={[
                styles.toneChip,
                tone === opt && { borderColor: Colors.gold, backgroundColor: "rgba(212,175,55,0.08)" },
              ]}
              testID={`tone-${opt}`}
            >
              <Text
                style={[
                  styles.toneText,
                  { color: tone === opt ? Colors.gold : Colors.textSecondary },
                ]}
              >
                {opt.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <AppButton
          variant="premium"
          label={generating ? t("leads.generating") : t("leads.generate")}
          full
          loading={generating}
          onPress={generate}
          testID="lead-generate-button"
        />

        {generating && (
          <View style={styles.streaming}>
            <PulseDot color={Colors.gold} size={6} />
            <Text style={styles.streamingText}>Gemini 3 Pro · drafting reply…</Text>
          </View>
        )}

        {reply && (
          <View style={styles.replyCard}>
            <View style={styles.replyHead}>
              <Text style={styles.replyLabel}>{t("leads.responseTitle")}</Text>
              <Text style={styles.replyEngine}>Gemini · {language.toUpperCase()}</Text>
            </View>
            <Text style={styles.replySubject}>{reply.subject}</Text>
            <View style={styles.replyDivider} />
            <Text style={styles.replyBody}>{reply.body}</Text>

            <AppButton
              variant="active"
              label={t("leads.copy")}
              full
              onPress={copy}
              testID="lead-copy-reply"
            />
          </View>
        )}

        <View style={{ height: Spacing.xl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function SummaryRow({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent: string;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.rowLabelWrap}>
        <View style={[styles.rowDot, { backgroundColor: accent }]} />
        <Text style={styles.rowLabel}>{label}</Text>
      </View>
      <Text style={[styles.rowValue, { color: accent }]} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  headerBar: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  back: { color: Colors.blue, fontSize: 13, fontWeight: "700" },
  categoryChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  catDot: { width: 6, height: 6, borderRadius: 3 },
  catText: { fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  scroll: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
  },
  subject: {
    color: Colors.textPrimary,
    fontSize: 22,
    fontWeight: "400",
    lineHeight: 30,
    writingDirection: "auto",
  },
  from: { color: Colors.textSecondary, fontSize: 13, writingDirection: "auto" },
  email: { color: Colors.textMuted, fontWeight: "600" },
  summary: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    padding: Spacing.md,
    gap: 6,
    marginTop: Spacing.sm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  rowLabelWrap: { flexDirection: "row", alignItems: "center", gap: 8 },
  rowDot: { width: 6, height: 6, borderRadius: 3 },
  rowLabel: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  rowValue: {
    fontSize: 13,
    fontWeight: "700",
    maxWidth: "60%",
    textAlign: "right",
  },
  preview: {
    backgroundColor: Colors.surfaceDeep,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    padding: Spacing.md,
    gap: 8,
  },
  previewLabel: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.4,
  },
  previewBody: {
    color: Colors.textPrimary,
    fontSize: 14,
    lineHeight: 22,
    writingDirection: "auto",
  },
  toneRow: { flexDirection: "row", gap: Spacing.sm },
  toneChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    alignItems: "center",
    backgroundColor: Colors.surface,
  },
  toneText: { fontSize: 10, fontWeight: "800", letterSpacing: 1.4 },
  streaming: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  streamingText: { color: Colors.textSecondary, fontSize: 12 },
  replyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  replyHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  replyLabel: {
    color: Colors.gold,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  replyEngine: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
  },
  replySubject: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: "700",
    writingDirection: "auto",
  },
  replyDivider: { height: 1, backgroundColor: Colors.borderSubtle },
  replyBody: {
    color: Colors.textSecondary,
    fontSize: 14,
    lineHeight: 22,
    writingDirection: "auto",
  },
});
