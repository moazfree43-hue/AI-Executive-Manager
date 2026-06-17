/**
 * Compact reusable button. Variants map to brand guideline tokens.
 */

import { StyleSheet, Text, TouchableOpacity, ActivityIndicator, View } from "react-native";
import type { TouchableOpacityProps } from "react-native";

import { Colors, Radii, Spacing } from "@/src/theme";

export type ButtonVariant = "premium" | "active" | "secondary" | "danger" | "ghost";

type Props = TouchableOpacityProps & {
  label: string;
  variant?: ButtonVariant;
  loading?: boolean;
  full?: boolean;
  small?: boolean;
  iconLeft?: React.ReactNode;
};

export function AppButton({
  label,
  variant = "active",
  loading,
  full,
  small,
  iconLeft,
  disabled,
  style,
  ...rest
}: Props) {
  const palette = PALETTES[variant];
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      disabled={disabled || loading}
      style={[
        styles.base,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
          paddingVertical: small ? 10 : 14,
          paddingHorizontal: small ? Spacing.md : Spacing.lg,
          opacity: disabled ? 0.55 : 1,
          alignSelf: full ? "stretch" : "auto",
        },
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        <View style={styles.row}>
          {iconLeft}
          <Text
            style={[
              styles.label,
              { color: palette.fg, fontSize: small ? 13 : 15 },
            ]}
            numberOfLines={1}
          >
            {label}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const PALETTES: Record<ButtonVariant, { bg: string; fg: string; border: string }> = {
  premium: { bg: Colors.gold, fg: "#0A0A0A", border: Colors.gold },
  active: { bg: Colors.blue, fg: "#FFFFFF", border: Colors.blue },
  secondary: { bg: "transparent", fg: "#FFFFFF", border: Colors.borderStrong },
  danger: { bg: "transparent", fg: Colors.red, border: Colors.borderRed },
  ghost: { bg: "transparent", fg: Colors.textSecondary, border: "transparent" },
};

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    borderRadius: Radii.md,
    alignItems: "center",
    justifyContent: "center",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  label: {
    fontWeight: "700",
    letterSpacing: 0.2,
  },
});
