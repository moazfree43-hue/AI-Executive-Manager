/**
 * Pulsing dot used for "syncing" or "live" indicators.
 */

import { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";

import { Colors } from "@/src/theme";

type Props = {
  color?: string;
  size?: number;
  active?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function PulseDot({ color = Colors.blue, size = 10, active = true, style }: Props) {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0.85)).current;

  useEffect(() => {
    if (!active) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(scale, { toValue: 2.4, duration: 1200, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 0, duration: 1200, useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.timing(scale, { toValue: 1, duration: 0, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 0.85, duration: 0, useNativeDriver: true }),
        ]),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [active, scale, opacity]);

  return (
    <View style={[styles.host, { width: size * 3, height: size * 3 }, style]}>
      <Animated.View
        style={[
          styles.ring,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
            opacity,
            transform: [{ scale }],
          },
        ]}
      />
      <View
        style={[
          styles.core,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  host: { alignItems: "center", justifyContent: "center" },
  ring: { position: "absolute" },
  core: {},
});
