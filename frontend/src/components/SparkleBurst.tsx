/**
 * Sparkle particle blast — Lottie-like canvas effect built from pure RN
 * Animated to keep us off the Lottie web limitation. Triggered on task done.
 */

import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";

import { Colors } from "@/src/theme";

type Props = {
  trigger: number; // bump to fire animation
  tone?: "gold" | "blue";
  size?: number;
};

const PARTICLES = 14;

export function SparkleBurst({ trigger, tone = "gold", size = 120 }: Props) {
  const anims = useRef(
    Array.from({ length: PARTICLES }, () => ({
      progress: new Animated.Value(0),
      angle: Math.random() * Math.PI * 2,
      distance: 28 + Math.random() * 22,
      delay: Math.random() * 80,
    })),
  ).current;

  useEffect(() => {
    if (trigger === 0) return;
    anims.forEach((p) => {
      p.progress.setValue(0);
      Animated.timing(p.progress, {
        toValue: 1,
        duration: 620,
        delay: p.delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    });
  }, [trigger, anims]);

  const color = tone === "gold" ? Colors.gold : Colors.blue;

  return (
    <View pointerEvents="none" style={[styles.host, { width: size, height: size }]}>
      {anims.map((p, idx) => {
        const tx = p.progress.interpolate({
          inputRange: [0, 1],
          outputRange: [0, Math.cos(p.angle) * p.distance],
        });
        const ty = p.progress.interpolate({
          inputRange: [0, 1],
          outputRange: [0, Math.sin(p.angle) * p.distance],
        });
        const opacity = p.progress.interpolate({
          inputRange: [0, 0.15, 1],
          outputRange: [0, 1, 0],
        });
        const scale = p.progress.interpolate({
          inputRange: [0, 1],
          outputRange: [1, 0.3],
        });
        return (
          <Animated.View
            key={idx}
            style={[
              styles.particle,
              {
                backgroundColor: idx % 3 === 0 ? Colors.blue : color,
                transform: [{ translateX: tx }, { translateY: ty }, { scale }],
                opacity,
              },
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  particle: {
    position: "absolute",
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
