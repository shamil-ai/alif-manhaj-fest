export interface FontAllowEntry {
  id: string;
  label: string;
  cssFamily: string;
  weights: readonly string[];
}

const MALAYALAM_FALLBACK = '"Noto Sans Malayalam", system-ui, sans-serif';
const SAFE_CUSTOM_FONT_RE = /^[a-zA-Z0-9 _-]{1,64}$/;

export const FONT_ALLOW_LIST: readonly FontAllowEntry[] = [
  {
    id: "default",
    label: "Festival Sans",
    cssFamily: `"Outfit", "Inter", "Poppins", ${MALAYALAM_FALLBACK}`,
    weights: ["400", "500", "600", "700", "800", "900"],
  },
  {
    id: "poppins",
    label: "Poppins",
    cssFamily: `"PosterWinnerFont", "Poppins", ${MALAYALAM_FALLBACK}`,
    weights: ["300", "400", "500", "600", "700"],
  },
  {
    id: "orbitron",
    label: "Orbitron",
    cssFamily: `"PosterItemFont", "Orbitron", ${MALAYALAM_FALLBACK}`,
    weights: ["300", "500", "700"],
  },
  {
    id: "arabic",
    label: "Noto Naskh Arabic",
    cssFamily: `"Noto Naskh Arabic", "Noto Sans Malayalam", serif`,
    weights: ["400", "500", "600", "700"],
  },
  {
    id: "malayalam",
    label: "Noto Sans Malayalam",
    cssFamily: MALAYALAM_FALLBACK,
    weights: ["400", "500", "600", "700"],
  },
  {
    id: "serif",
    label: "Editorial Serif",
    cssFamily: `Georgia, "Times New Roman", serif, ${MALAYALAM_FALLBACK}`,
    weights: ["400", "600", "700"],
  },
  {
    id: "mono",
    label: "Monospace",
    cssFamily: `ui-monospace, SFMono-Regular, Menlo, monospace, ${MALAYALAM_FALLBACK}`,
    weights: ["400", "500", "600", "700"],
  },
] as const;

const FONT_MAP = new Map<string, FontAllowEntry>(
  FONT_ALLOW_LIST.map((f) => [f.id, f])
);

export const DEFAULT_FONT_ID = "default";

export function isAllowedFontId(fontId: unknown): fontId is string {
  if (typeof fontId !== "string") return false;
  if (FONT_MAP.has(fontId)) return true;
  return SAFE_CUSTOM_FONT_RE.test(fontId.trim());
}

export function resolveFontEntry(fontId: unknown): FontAllowEntry {
  if (typeof fontId === "string") {
    const found = FONT_MAP.get(fontId);
    if (found) return found;
    const lower = fontId.trim().toLowerCase();
    if (lower === "system" || lower === "inter") return FONT_MAP.get("default")!;
    if (lower === "georgia" || lower === "serif") return FONT_MAP.get("serif")!;
    if (lower === "monospace" || lower === "mono") return FONT_MAP.get("mono")!;
    if (SAFE_CUSTOM_FONT_RE.test(fontId.trim())) {
      const clean = fontId.trim();
      return {
        id: clean,
        label: clean,
        cssFamily: `"${clean}", "Outfit", "Inter", ${MALAYALAM_FALLBACK}`,
        weights: ["300", "400", "500", "600", "700", "800", "900"],
      };
    }
  }
  return FONT_MAP.get(DEFAULT_FONT_ID)!;
}
