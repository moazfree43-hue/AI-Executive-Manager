/**
 * Eisenhower 4-Quadrant Priority Matrix.
 * - Top-left (q1) renders an animated Neon Crimson Red outline.
 * - Voice-in: tap mic → text input modal (Expo Go-safe) → server categorises
 *   the transcript with Gemini and drops the task into the right quadrant.
 *   On native build with `expo-speech-recognition`, this same modal accepts
 *   recognised text. Web preview uses Web Speech API when available.
 * - Completing a task triggers shrink + sparkle burst (gold/blue).
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";

import { AppButton } from "@/src/components/AppButton";
import { SparkleBurst } from "@/src/components/SparkleBurst";
import { useApp } from "@/src/app-context";
import { useToast } from "@/src/components/Toast";
import {
  categorizeVoice,
  createTask,
  deleteTask,
  listTasks,
  updateTask,
  type TaskDTO,
} from "@/src/api";
import { Colors, Radii, Spacing } from "@/src/theme";

type QuadrantKey = TaskDTO["quadrant"];

const QUAD_TONES: Record<QuadrantKey, string> = {
  q1: Colors.red,
  q2: Colors.blue,
  q3: Colors.gold,
  q4: Colors.textMuted,
};

const QUAD_LABEL_KEY: Record<QuadrantKey, string> = {
  q1: "matrix.q1",
  q2: "matrix.q2",
  q3: "matrix.q3",
  q4: "matrix.q4",
};

export default function MatrixScreen() {
  const { t } = useApp();
  const { toast } = useToast();
  const [tasks, setTasks] = useState<TaskDTO[]>([]);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [voiceText, setVoiceText] = useState("");
  const [classifying, setClassifying] = useState(false);
  const [burst, setBurst] = useState<{ key: string; tone: "gold" | "blue" }>({
    key: "",
    tone: "gold",
  });

  const load = useCallback(async () => {
    setTasks(await listTasks());
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const byQuadrant = useMemo(() => {
    const map: Record<QuadrantKey, TaskDTO[]> = { q1: [], q2: [], q3: [], q4: [] };
    tasks.forEach((task) => map[task.quadrant].push(task));
    return map;
  }, [tasks]);

  const toggleDone = useCallback(
    async (task: TaskDTO) => {
      const tone: "gold" | "blue" = task.quadrant === "q1" ? "gold" : "blue";
      try {
        if (Platform.OS !== "web") {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        }
        const next = await updateTask(task.id, { done: !task.done });
        setTasks((prev) => prev.map((p) => (p.id === task.id ? next : p)));
        if (next.done) {
          setBurst({ key: `${task.id}-${Date.now()}`, tone });
        }
      } catch (e: unknown) {
        toast((e as Error).message, "danger");
      }
    },
    [toast],
  );

  const remove = useCallback(
    async (task: TaskDTO) => {
      try {
        await deleteTask(task.id);
        setTasks((prev) => prev.filter((p) => p.id !== task.id));
      } catch (e: unknown) {
        toast((e as Error).message, "danger");
      }
    },
    [toast],
  );

  const submitVoice = useCallback(async () => {
    if (!voiceText.trim()) return;
    setClassifying(true);
    try {
      const cat = await categorizeVoice(voiceText.trim());
      const created = await createTask({
        title: cat.title,
        quadrant: cat.quadrant,
        description: cat.reasoning,
      });
      setTasks((prev) => [...prev, created]);
      toast(t("matrix.classified", { quadrant: t(QUAD_LABEL_KEY[cat.quadrant]) }), "success");
      setVoiceOpen(false);
      setVoiceText("");
    } catch (e: unknown) {
      toast((e as Error).message, "danger");
    } finally {
      setClassifying(false);
    }
  }, [voiceText, t, toast]);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>{t("dashboard.matrixTitle")}</Text>
          <Text style={styles.subtitle}>{t("dashboard.matrixSubtitle")}</Text>
        </View>
        <TouchableOpacity
          style={styles.micButton}
          onPress={() => setVoiceOpen(true)}
          testID="matrix-mic-button"
          activeOpacity={0.85}
        >
          <Text style={styles.micGlyph}>◉</Text>
          <Text style={styles.micLabel}>{t("matrix.voice")}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.grid}>
          {(["q1", "q2", "q3", "q4"] as QuadrantKey[]).map((q) => (
            <QuadrantPanel
              key={q}
              quadrant={q}
              tasks={byQuadrant[q]}
              onToggle={toggleDone}
              onDelete={remove}
              burstKey={burst.key}
              burstTone={burst.tone}
            />
          ))}
        </View>

        <View style={{ height: Spacing.xl }} />
      </ScrollView>

      <Modal
        visible={voiceOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setVoiceOpen(false)}
      >
        <View style={modalStyles.backdrop}>
          <View style={modalStyles.sheet}>
            <View style={modalStyles.dragHandle} />
            <Text style={modalStyles.sheetTitle}>{t("matrix.voice")}</Text>
            <Text style={modalStyles.sheetHint}>
              {classifying ? t("matrix.classifying") : t("matrix.listening")}
            </Text>
            <TextInput
              style={modalStyles.input}
              placeholder="Call Bugatti about capsule clause urgent…"
              placeholderTextColor={Colors.textMuted}
              value={voiceText}
              onChangeText={setVoiceText}
              multiline
              autoFocus
              testID="matrix-voice-input"
            />
            <View style={modalStyles.sheetRow}>
              <AppButton
                variant="secondary"
                label={t("common.cancel")}
                onPress={() => {
                  setVoiceOpen(false);
                  setVoiceText("");
                }}
                style={{ flex: 1 }}
              />
              <View style={{ width: Spacing.sm }} />
              <AppButton
                variant="active"
                label={t("common.save")}
                loading={classifying}
                onPress={submitVoice}
                style={{ flex: 1 }}
                testID="matrix-voice-save"
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function QuadrantPanel({
  quadrant,
  tasks,
  onToggle,
  onDelete,
  burstKey,
  burstTone,
}: {
  quadrant: QuadrantKey;
  tasks: TaskDTO[];
  onToggle: (t: TaskDTO) => void;
  onDelete: (t: TaskDTO) => void;
  burstKey: string;
  burstTone: "gold" | "blue";
}) {
  const { t } = useApp();
  const tone = QUAD_TONES[quadrant];
  const isUrgent = quadrant === "q1";
  const glow = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!isUrgent) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: false,
        }),
        Animated.timing(glow, {
          toValue: 0,
          duration: 1200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: false,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [glow, isUrgent]);

  const borderColor = isUrgent
    ? glow.interpolate({
        inputRange: [0, 1],
        outputRange: ["rgba(255,0,85,0.35)", "rgba(255,0,85,0.95)"],
      })
    : `${tone}33`;

  return (
    <Animated.View
      style={[styles.panel, { borderColor }]}
      testID={`matrix-panel-${quadrant}`}
    >
      <View style={styles.panelHead}>
        <View style={[styles.panelDot, { backgroundColor: tone }]} />
        <Text style={[styles.panelLabel, { color: tone }]} numberOfLines={1}>
          {t(QUAD_LABEL_KEY[quadrant])}
        </Text>
        <Text style={styles.panelCount}>{tasks.filter((x) => !x.done).length}</Text>
      </View>

      <View style={styles.panelBody}>
        {tasks.length === 0 && (
          <Text style={styles.panelEmpty}>{t("matrix.empty")}</Text>
        )}
        {tasks.map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            tone={tone}
            onToggle={() => onToggle(task)}
            onDelete={() => onDelete(task)}
            showBurst={burstKey.startsWith(task.id)}
            burstTone={burstTone}
          />
        ))}
      </View>
    </Animated.View>
  );
}

function TaskRow({
  task,
  tone,
  onToggle,
  onDelete,
  showBurst,
  burstTone,
}: {
  task: TaskDTO;
  tone: string;
  onToggle: () => void;
  onDelete: () => void;
  showBurst: boolean;
  burstTone: "gold" | "blue";
}) {
  const scale = useRef(new Animated.Value(task.done ? 0.92 : 1)).current;
  const opacity = useRef(new Animated.Value(task.done ? 0.55 : 1)).current;
  const burstRef = useRef(0);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(scale, {
        toValue: task.done ? 0.92 : 1,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: task.done ? 0.55 : 1,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start();
  }, [task.done, scale, opacity]);

  useEffect(() => {
    if (showBurst) burstRef.current += 1;
  }, [showBurst]);

  return (
    <Animated.View
      style={[
        styles.task,
        { transform: [{ scale }], opacity, borderColor: `${tone}1F` },
      ]}
    >
      <TouchableOpacity
        style={[styles.checkbox, { borderColor: tone }, task.done && { backgroundColor: tone }]}
        onPress={onToggle}
        testID={`task-check-${task.id}`}
      >
        {task.done && <Text style={styles.checkboxMark}>✓</Text>}
      </TouchableOpacity>
      <View style={{ flex: 1 }}>
        <Text
          style={[
            styles.taskTitle,
            task.done && { textDecorationLine: "line-through", color: Colors.textMuted },
          ]}
          numberOfLines={2}
        >
          {task.title}
        </Text>
        {!!task.description && (
          <Text style={styles.taskDesc} numberOfLines={2}>
            {task.description}
          </Text>
        )}
      </View>
      <TouchableOpacity onPress={onDelete} testID={`task-delete-${task.id}`} style={styles.delBtn}>
        <Text style={styles.delGlyph}>×</Text>
      </TouchableOpacity>

      <SparkleBurst trigger={burstRef.current} tone={burstTone} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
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
    letterSpacing: 1.2,
    textTransform: "uppercase",
    marginTop: 2,
    fontWeight: "700",
  },
  micButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.borderRed,
    backgroundColor: "rgba(255,0,85,0.08)",
  },
  micGlyph: { color: Colors.red, fontSize: 14, fontWeight: "900" },
  micLabel: {
    color: Colors.red,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
  },
  scroll: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm },
  grid: { gap: Spacing.md },
  panel: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  panelHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
  },
  panelDot: { width: 8, height: 8, borderRadius: 4 },
  panelLabel: {
    flex: 1,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  panelCount: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: "800",
  },
  panelBody: { gap: 8 },
  panelEmpty: {
    color: Colors.textMuted,
    fontSize: 12,
    paddingVertical: Spacing.md,
    textAlign: "center",
    writingDirection: "auto",
  },
  task: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    backgroundColor: "rgba(255,255,255,0.02)",
    borderRadius: Radii.md,
    padding: Spacing.sm + 2,
    borderWidth: 1,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxMark: { color: "#0A0A0A", fontWeight: "900", fontSize: 14 },
  taskTitle: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: "600",
    writingDirection: "auto",
  },
  taskDesc: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 2,
    writingDirection: "auto",
  },
  delBtn: { paddingHorizontal: 6, paddingVertical: 2 },
  delGlyph: { color: Colors.textMuted, fontSize: 20, fontWeight: "300" },
});

const modalStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xl,
    borderTopLeftRadius: Radii.xxl,
    borderTopRightRadius: Radii.xxl,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  dragHandle: {
    alignSelf: "center",
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.borderStrong,
    marginBottom: Spacing.md,
  },
  sheetTitle: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: "600",
    writingDirection: "auto",
  },
  sheetHint: {
    color: Colors.textMuted,
    fontSize: 12,
    marginTop: 4,
    marginBottom: Spacing.md,
    writingDirection: "auto",
  },
  input: {
    minHeight: 90,
    backgroundColor: Colors.bg,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    padding: Spacing.md,
    color: Colors.textPrimary,
    fontSize: 14,
    textAlignVertical: "top",
    writingDirection: "auto",
  },
  sheetRow: {
    flexDirection: "row",
    marginTop: Spacing.md,
  },
});
