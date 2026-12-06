import type { GlassEffectConfig } from "@/lib/siteEditor/types";

export interface StickerDef {
  id: string;
  label: string;
  category:
    | "Glass & Bubbles"
    | "Shapes"
    | "Stars"
    | "Ribbons"
    | "Badges"
    | "Frames"
    | "Arrows"
    | "Festival";
  d: string;
  glassPresetId?: string;
  defaultGlass?: GlassEffectConfig;
  accentStops?: [string, string, string];
}

const GLASS_BUBBLE_STICKERS: StickerDef[] = [
  {
    id: "stk_glass_prism_triangle",
    label: "Crystal Prism",
    category: "Glass & Bubbles",
    d: "M50 6 L92 86 L8 86 Z",
    glassPresetId: "prismatic-rainbow",
    accentStops: ["#E0F2FE", "#F472B6", "#60A5FA"],
  },
  {
    id: "stk_glass_prism_asterisk",
    label: "Prism Asterisk",
    category: "Glass & Bubbles",
    d: "M50 4 L58 34 L88 20 L66 44 L96 50 L66 56 L88 80 L58 66 L50 96 L42 66 L12 80 L34 56 L4 50 L34 44 L12 20 L42 34 Z",
    glassPresetId: "crystal-glass",
    accentStops: ["#FFFFFF", "#38BDF8", "#A78BFA"],
  },
  {
    id: "stk_glass_sparkle_4pt",
    label: "Glass 4-Pt Sparkle",
    category: "Glass & Bubbles",
    d: "M50 4 C54 34 66 46 96 50 C66 54 54 66 50 96 C46 66 34 54 4 50 C34 46 46 34 50 4 Z",
    glassPresetId: "crystal-glass",
    accentStops: ["#FFFFFF", "#BAE6FD", "#F0ABFC"],
  },
  {
    id: "stk_glass_bevel_card",
    label: "Beveled Glass Card",
    category: "Glass & Bubbles",
    d: "M12 16 H88 A8 8 0 0 1 96 24 V76 A8 8 0 0 1 88 84 H12 A8 8 0 0 1 4 76 V24 A8 8 0 0 1 12 16 Z",
    glassPresetId: "glass-bevel",
    accentStops: ["#FFFFFF", "#E0F2FE", "#93C5FD"],
  },
  {
    id: "stk_glass_soap_bubble",
    label: "Clear Soap Bubble",
    category: "Glass & Bubbles",
    d: "M50 6 A44 44 0 1 1 49.9 6 Z",
    glassPresetId: "clear-bubble",
    accentStops: ["#FFFFFF", "#BAE6FD", "#7DD3FC"],
  },
  {
    id: "stk_glass_iridescent_bubble",
    label: "Rainbow Bubble",
    category: "Glass & Bubbles",
    d: "M50 6 A44 44 0 1 1 49.9 6 Z",
    glassPresetId: "iridescent-bubble",
    accentStops: ["#22D3EE", "#E879F9", "#FDE047"],
  },
  {
    id: "stk_glass_pink_bubble",
    label: "Pink Liquid Bubble",
    category: "Glass & Bubbles",
    d: "M50 6 A44 44 0 1 1 49.9 6 Z",
    glassPresetId: "pink-liquid-bubble",
    accentStops: ["#FFFFFF", "#F9A8D4", "#EC4899"],
  },
  {
    id: "stk_glass_liquid_blob_1",
    label: "Liquid Blob A",
    category: "Glass & Bubbles",
    d: "M48 8 C72 6 92 22 92 46 C92 70 76 92 48 90 C22 88 6 70 10 44 C14 18 28 10 48 8 Z",
    glassPresetId: "liquid-blob",
    accentStops: ["#A7F3D0", "#38BDF8", "#818CF8"],
  },
  {
    id: "stk_glass_liquid_blob_2",
    label: "Water Droplet Lens",
    category: "Glass & Bubbles",
    d: "M50 6 C68 30 88 50 88 68 A38 28 0 1 1 12 68 C12 50 32 30 50 6 Z",
    glassPresetId: "water-droplet",
    accentStops: ["#FFFFFF", "#BAE6FD", "#0284C7"],
  },
  {
    id: "stk_glass_pill_badge",
    label: "Liquid-Glass Pill",
    category: "Glass & Bubbles",
    d: "M24 28 H76 A22 22 0 0 1 76 72 H24 A22 22 0 0 1 24 28 Z",
    glassPresetId: "liquid-glass",
    accentStops: ["#FFFFFF", "#93C5FD", "#C4B5FD"],
  },
  {
    id: "stk_glass_frame_ring",
    label: "Prism Ring Frame",
    category: "Glass & Bubbles",
    d: "M50 6 A44 44 0 1 1 49.9 6 Z M50 22 A28 28 0 1 0 50.1 22 Z",
    glassPresetId: "holographic-iridescent",
    accentStops: ["#38BDF8", "#F472B6", "#FACC15"],
  },
  {
    id: "stk_glass_diamond_prism",
    label: "3D Diamond Gem",
    category: "Glass & Bubbles",
    d: "M26 14 H74 L94 38 L50 92 L6 38 Z",
    glassPresetId: "caustic-prism",
    accentStops: ["#FFFFFF", "#7DD3FC", "#6366F1"],
  },
];

const BASE_PATHS: Record<string, string> = {
  star: "M50 5 L61 36 L95 36 L67 56 L78 90 L50 70 L22 90 L33 56 L5 36 L39 36 Z",
  burst: "M50 2 L60 26 L86 14 L74 40 L98 50 L74 60 L86 86 L60 74 L50 98 L40 74 L14 86 L26 60 L2 50 L26 40 L14 14 L40 26 Z",
  heart: "M50 88 C20 66 5 46 5 28 C5 14 16 5 28 5 C37 5 45 10 50 18 C55 10 63 5 72 5 C84 5 95 14 95 28 C95 46 80 66 50 88 Z",
  badge: "M50 4 L64 12 L80 10 L86 26 L96 38 L90 54 L96 70 L84 82 L74 94 L58 90 L42 96 L30 84 L14 84 L10 68 L2 54 L10 38 L8 22 L24 14 L38 4 Z",
  ribbon: "M10 24 H90 L82 44 L90 64 H10 L18 44 Z",
  arrowR: "M10 42 H64 V24 L92 50 L64 76 V58 H10 Z",
  arrowU: "M42 90 V36 H24 L50 8 L76 36 H58 V90 Z",
  frame: "M8 8 H92 V92 H8 Z M18 18 V82 H82 V18 Z",
  diamond: "M50 4 L96 50 L50 96 L4 50 Z",
  sparkle: "M50 4 C54 34 66 46 96 50 C66 54 54 66 50 96 C46 66 34 54 4 50 C34 46 46 34 50 4 Z",
  crown: "M10 78 L16 28 L38 50 L50 20 L62 50 L84 28 L90 78 Z",
  arch: "M14 92 V46 A36 36 0 0 1 86 46 V92 Z",
};

const CATEGORIES: Exclude<StickerDef["category"], "Glass & Bubbles">[] = [
  "Shapes",
  "Stars",
  "Ribbons",
  "Badges",
  "Frames",
  "Arrows",
  "Festival",
];

const KEYS = Object.keys(BASE_PATHS);

const CLASSIC_STICKERS: StickerDef[] = Array.from({ length: 60 }, (_, i) => {
  const key = KEYS[i % KEYS.length];
  const cat = CATEGORIES[i % CATEGORIES.length];
  const variant = Math.floor(i / KEYS.length) + 1;
  return {
    id: `stk_${key}_${i + 1}`,
    label: `${key[0].toUpperCase()}${key.slice(1)} ${variant}`,
    category: cat,
    d: BASE_PATHS[key],
  };
});

export const STICKER_REGISTRY: StickerDef[] = [
  ...GLASS_BUBBLE_STICKERS,
  ...CLASSIC_STICKERS,
];
