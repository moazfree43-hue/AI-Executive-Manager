/**
 * Tiny non-blocking toast queue. Used everywhere instead of Alert.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";

import { Colors, Radii, Spacing } from "@/src/theme";

type ToastTone = "info" | "success" | "danger" | "premium";

type ToastItem = { id: number; text: string; tone: ToastTone };

type Ctx = {
  toast: (text: string, tone?: ToastTone) => void;
};

const ToastContext = createContext<Ctx | null>(null);

let nextId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const timers = useRef<Record<number, ReturnType<typeof setTimeout>>>({});

  const toast = useCallback((text: string, tone: ToastTone = "info") => {
    const id = nextId++;
    setItems((prev) => [...prev, { id, text, tone }]);
    timers.current[id] = setTimeout(() => {
      setItems((prev) => prev.filter((i) => i.id !== id));
      delete timers.current[id];
    }, 2800);
  }, []);

  const value = useMemo(() => ({ toast }), [toast]);

  useEffect(
    () => () => {
      Object.values(timers.current).forEach(clearTimeout);
    },
    [],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <View pointerEvents="none" style={styles.host} testID="toast-host">
        {items.map((item) => (
          <ToastBubble key={item.id} item={item} />
        ))}
      </View>
    </ToastContext.Provider>
  );
}

function ToastBubble({ item }: { item: ToastItem }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translate = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.timing(translate, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start();
  }, [opacity, translate]);

  const accent =
    item.tone === "success"
      ? Colors.blue
      : item.tone === "danger"
        ? Colors.red
        : item.tone === "premium"
          ? Colors.gold
          : Colors.borderStrong;

  return (
    <Animated.View
      style={[
        styles.bubble,
        { opacity, transform: [{ translateY: translate }], borderColor: accent },
      ]}
      testID={`toast-${item.tone}`}
    >
      <View style={[styles.dot, { backgroundColor: accent }]} />
      <Text style={styles.text} numberOfLines={2}>
        {item.text}
      </Text>
    </Animated.View>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}

const styles = StyleSheet.create({
  host: {
    position: "absolute",
    top: 56,
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 1000,
    elevation: 1000,
    gap: 8,
  },
  bubble: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderWidth: 1,
    maxWidth: "88%",
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  text: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: "500",
  },
});
