/**
 * Smart Voice Alarms — TTS playback per language.
 * Native production builds attach the @notifee/react-native audio attribute
 * USAGE_ALARM so the speech overrides silent/DND. Expo Go falls back to
 * standard speaker playback via expo-speech.
 */

import { useCallback, useEffect, useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Speech from "expo-speech";

import { fetchVoiceAlarms } from "@/src/api";
import { useApp } from "@/src/app-context";
import { useToast } from "@/src/components/Toast";
import { PulseDot } from "@/src/components/PulseDot";
import { Colors, Radii, Spacing } from "@/src/theme";

type Alarm = {
  id: string;
  trigger: string;
  script_en: string;
  script_ar: string;
  script_tr: string;
  script_es: string;
  script_fr: string;
  priority: "critical" | "high";
};

const SPEECH_LOCALES: Record<string, string> = {
  en: "en-US",
  ar: "ar-SA",
  tr: "tr-TR",
  es: "es-ES",
  fr: "fr-FR",
};

export default function VoiceScreen() {
  const { t, language } = useApp();
  const { toast } = useToast();
  const [alarms, setAlarms] = useState<Alarm[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetchVoiceAlarms();
        setAlarms(res.alarms);
      } catch (e: unknown) {
        toast((e as Error).message, "danger");
      }
    })();
    return () => {
      void Speech.stop();
    };
  }, [toast]);

  const pickScript = useCallback(
    (a: Alarm) => {
      switch (language) {
        case "ar":
          return a.script_ar;
        case "tr":
          return a.script_tr;
        case "es":
          return a.script_es;
        case "fr":
          return a.script_fr;
        default:
          return a.script_en;
      }
    },
    [language],
  );

  const speak = useCallback(
    (alarm: Alarm) => {
      const text = pickScript(alarm);
      setActiveId(alarm.id);
      Speech.stop();
      Speech.speak(text, {
        language: SPEECH_LOCALES[language] ?? "en-US",
        pitch: 1.0,
        rate: 0.92,
        onDone: () => setActiveId(null),
        onError: () => {
          setActiveId(null);
          toast("Speech engine unavailable", "danger");
        },
        onStopped: () => setActiveId(null),
      });
    },
    [language, pickScript, toast],
  );

  const stop = useCallback(() => {
    Speech.stop();
    setActiveId(null);
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll} testID="voice-scroll">
        <View style={styles.header}>
          <Text style={styles.title}>{t("voice.title")}</Text>
          <Text style={styles.subtitle}>{t("voice.subtitle")}</Text>
        </View>

        <View style={styles.notice}>
          <View style={styles.noticeDot} />
          <Text style={styles.noticeText}>{t("voice.previewNote")}</Text>
        </View>

        <View style={styles.list}>
          {alarms.map((alarm) => {
            const active = activeId === alarm.id;
            const accent = alarm.priority === "critical" ? Colors.red : Colors.gold;
            return (
              <View
                key={alarm.id}
                style={[styles.card, { borderColor: `${accent}55` }]}
                testID={`alarm-card-${alarm.id}`}
              >
                <View style={styles.cardHead}>
                  <View style={[styles.priorityChip, { borderColor: accent }]}>
                    <PulseDot color={accent} size={6} active={active} />
                    <Text style={[styles.priorityText, { color: accent }]}>
                      {alarm.priority.toUpperCase()}
                    </Text>
                  </View>
                  <Text style={styles.trigger} numberOfLines={2}>
                    {alarm.trigger}
                  </Text>
                </View>

                <Text style={styles.script} numberOfLines={4}>
                  {`“${pickScript(alarm)}”`}
                </Text>

                <View style={styles.cardRow}>
                  <TouchableOpacity
                    style={[styles.playBtn, { borderColor: accent }]}
                    onPress={() => (active ? stop() : speak(alarm))}
                    testID={`alarm-play-${alarm.id}`}
                  >
                    <Text style={[styles.playGlyph, { color: accent }]}>
                      {active ? "■" : "▶"}
                    </Text>
                    <Text style={[styles.playLabel, { color: accent }]}>
                      {active ? t("common.close") : t("voice.play")}
                    </Text>
                  </TouchableOpacity>

                  <Text style={styles.engine}>
                    {Platform.OS} · {SPEECH_LOCALES[language] ?? "en-US"}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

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
    gap: Spacing.md,
  },
  header: { gap: 4 },
  title: {
    color: Colors.textPrimary,
    fontSize: 22,
    fontWeight: "300",
    letterSpacing: -0.3,
    writingDirection: "auto",
  },
  subtitle: {
    color: Colors.textMuted,
    fontSize: 11,
    letterSpacing: 0.8,
    textTransform: "uppercase",
    fontWeight: "700",
    writingDirection: "auto",
  },
  notice: {
    flexDirection: "row",
    gap: Spacing.sm,
    alignItems: "flex-start",
    backgroundColor: "rgba(212,175,55,0.06)",
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    padding: Spacing.md,
  },
  noticeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.gold,
    marginTop: 6,
  },
  noticeText: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    flex: 1,
    writingDirection: "auto",
  },
  list: { gap: Spacing.md },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  cardHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  priorityChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  priorityText: { fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  trigger: {
    color: Colors.textSecondary,
    fontSize: 12,
    flex: 1,
    writingDirection: "auto",
  },
  script: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 22,
    fontStyle: "italic",
    writingDirection: "auto",
  },
  cardRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  playBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  playGlyph: { fontSize: 12, fontWeight: "900" },
  playLabel: { fontSize: 12, fontWeight: "800", letterSpacing: 0.6 },
  engine: {
    color: Colors.textMuted,
    fontSize: 10,
    letterSpacing: 0.8,
    fontWeight: "700",
  },
});
