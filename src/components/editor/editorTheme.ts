import type { CSSProperties } from "react";

export const EDITOR_COLORS = {
  bg: "#000000",
  panel: "#0A0A0A",
  surface: "#121212",
  border: "#262626",
  borderStrong: "#333333",
  text: "#FFFFFF",
  textMuted: "#A1A1AA",
  accent: "#FFFFFF",
  accentText: "#000000",
  danger: "#FFFFFF",
  success: "#FFFFFF",
  stageBg: "#000000",
} as const;

export const EDITOR_THEME_VARS: CSSProperties = {
  ["--ed-bg" as string]: EDITOR_COLORS.bg,
  ["--ed-panel" as string]: EDITOR_COLORS.panel,
  ["--ed-border" as string]: EDITOR_COLORS.border,
  ["--ed-text" as string]: EDITOR_COLORS.text,
  ["--ed-text-muted" as string]: EDITOR_COLORS.textMuted,
  ["--ed-accent" as string]: EDITOR_COLORS.accent,
  ["--ed-danger" as string]: EDITOR_COLORS.danger,
  ["--ed-success" as string]: EDITOR_COLORS.success,
  ["--ed-stage-bg" as string]: EDITOR_COLORS.stageBg,
};
