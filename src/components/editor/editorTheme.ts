import type { CSSProperties } from "react";

export const EDITOR_COLORS = {
  bg: "#090A0D",
  panel: "#101217",
  border: "#1E2129",
  text: "#F3F4F6",
  textMuted: "#8B92A0",
  accent: "#FFFFFF",
  danger: "#EF4444",
  success: "#22C55E",
  stageBg: "#060709",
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
