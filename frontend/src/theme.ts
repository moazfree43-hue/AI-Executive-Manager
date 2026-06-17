/**
 * Brand tokens for AI Executive Manager.
 * Source: design_guidelines.json — never improvise.
 */

export const Colors = {
  bg: "#0B0B0B",
  surface: "#161616",
  surfaceElevated: "#1E1E1E",
  surfaceDeep: "#0F0F0F",
  blue: "#0052FF",
  red: "#FF0055",
  gold: "#D4AF37",
  goldSoft: "#A2862A",
  textPrimary: "#FFFFFF",
  textSecondary: "#A3A3A3",
  textMuted: "#6B6B6B",
  borderSubtle: "rgba(255,255,255,0.08)",
  borderStrong: "rgba(255,255,255,0.16)",
  borderGold: "rgba(212,175,55,0.45)",
  borderBlue: "rgba(0,82,255,0.45)",
  borderRed: "rgba(255,0,85,0.55)",
  overlay: "rgba(0,0,0,0.6)",
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const Radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  pill: 999,
} as const;

export const Fonts = {
  display: "System",
  body: "System",
} as const;
