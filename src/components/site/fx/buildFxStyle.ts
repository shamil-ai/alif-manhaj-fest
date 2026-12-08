import type { CSSProperties } from "react";
import {
  buildVisualEffectOutput,
  VISUAL_EFFECT_PRESETS,
  type Glass3dSvgDef,
  type ObjectGlassComputed,
} from "@/components/site/fx/VisualEffectsEngine";
import { resolveUnifiedAssetUrl } from "@/lib/siteEditor/assetRegistry";
import { getBuiltinAsset } from "@/lib/siteEditor/builtinAssets";
import {
  evalPreparedSpline,
  prepareMonotoneSpline,
} from "@/lib/siteEditor/toneCurve";
import type {
  Adjust,
  Artboard,
  BlendMode,
  Effects,
  Fx,
  Pt,
  SiteElement,
} from "@/lib/siteEditor/types";
import { supabase } from "@/lib/supabase";

export const BLEND_MODE_GROUPS: {
  group: string;
  modes: { id: BlendMode; label: string }[];
}[] = [
  {
    group: "Normal",
    modes: [{ id: "normal", label: "Normal" }],
  },
  {
    group: "Darken",
    modes: [
      { id: "darken", label: "Darken" },
      { id: "multiply", label: "Multiply" },
      { id: "color-burn", label: "Color Burn" },
    ],
  },
  {
    group: "Lighten",
    modes: [
      { id: "lighten", label: "Lighten" },
      { id: "screen", label: "Screen" },
      { id: "color-dodge", label: "Color Dodge" },
    ],
  },
  {
    group: "Contrast",
    modes: [
      { id: "overlay", label: "Overlay" },
      { id: "soft-light", label: "Soft Light" },
      { id: "hard-light", label: "Hard Light" },
    ],
  },
  {
    group: "Inversion",
    modes: [
      { id: "difference", label: "Difference" },
      { id: "exclusion", label: "Exclusion" },
    ],
  },
  {
    group: "Component",
    modes: [
      { id: "hue", label: "Hue" },
      { id: "saturation", label: "Saturation" },
      { id: "color", label: "Color" },
      { id: "luminosity", label: "Luminosity" },
    ],
  },
];

export const VALID_BLEND_MODES = new Set<BlendMode>(
  BLEND_MODE_GROUPS.flatMap((g) => g.modes.map((m) => m.id))
);

export type FxSvgDef =
  | { kind: "feather"; id: string; stdDeviation: number }
  | {
      kind: "curve";
      id: string;
      rTable: string;
      gTable: string;
      bTable: string;
    }
  | { kind: "sharpen"; id: string; amount: number }
  | { kind: "refraction"; id: string; scale: number }
  | {
      kind: "outline";
      id: string;
      radius: number;
      color: string;
      opacity: number;
    }
  | {
      kind: "emboss3d";
      id: string;
      stdDev: number;
      surfaceScale: number;
      specular: number;
      angle: number;
    }
  | {
      kind: "innershadow3d";
      id: string;
      dx: number;
      dy: number;
      stdDev: number;
      color: string;
    }
  | Glass3dSvgDef;

export interface FxOverlay {
  key: string;
  style: CSSProperties;
}

export interface FxOutput {
  wrapperStyle: CSSProperties;
  glassStyle?: CSSProperties;
  objectGlass?: ObjectGlassComputed;
  filterChain: string[];
  objectFilterChain: string[];
  textStrokeCss?: string;
  overlays: FxOverlay[];
  glassOverlays: FxOverlay[];
  underlays: FxOverlay[];
  svgDefs: FxSvgDef[];
  rotate3dTransform?: string;
  weight: number;
}

const EMPTY_FX: FxOutput = {
  wrapperStyle: {},
  filterChain: [],
  objectFilterChain: [],
  overlays: [],
  glassOverlays: [],
  underlays: [],
  svgDefs: [],
  weight: 0,
};

function hashParam(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

export function darkenHexColor(hex: string, factor01: number): string {
  const clean = hex.trim().replace("#", "");
  let r = 30;
  let g = 41;
  let b = 59;
  if (clean.length === 3) {
    r = parseInt(clean[0] + clean[0], 16);
    g = parseInt(clean[1] + clean[1], 16);
    b = parseInt(clean[2] + clean[2], 16);
  } else if (clean.length === 6) {
    r = parseInt(clean.slice(0, 2), 16);
    g = parseInt(clean.slice(2, 4), 16);
    b = parseInt(clean.slice(4, 6), 16);
  }
  const mul = Math.max(0.05, Math.min(1, 1 - factor01));
  return `rgb(${Math.round(r * mul)}, ${Math.round(g * mul)}, ${Math.round(b * mul)})`;
}

export function buildExtrudeTextShadow(
  extrude: Effects["extrude"] | undefined,
  fallbackBaseColor = "#3B82F6"
): string {
  if (!extrude?.enabled || !extrude.depth || extrude.depth <= 0) return "";
  const depth = Math.min(30, Math.max(1, Math.round(extrude.depth)));
  const rad = ((extrude.angle ?? 45) * Math.PI) / 180;
  const vx = Math.cos(rad);
  const vy = Math.sin(rad);
  const baseCol =
    typeof extrude.color === "string" && extrude.color.trim()
      ? extrude.color
      : fallbackBaseColor;
  const darkenPct = Math.max(0, Math.min(100, extrude.darken ?? 45)) / 100;
  const layers: string[] = [];
  for (let s = 1; s <= depth; s++) {
    const t = s / depth;
    const shade = darkenHexColor(baseCol, darkenPct * (0.35 + 0.65 * t));
    const dx = Math.round(vx * s * 10) / 10;
    const dy = Math.round(vy * s * 10) / 10;
    layers.push(`${dx}px ${dy}px 0px ${shade}`);
  }
  return layers.join(", ");
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim().replace("#", "");
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  const rgbaMatch = hex.match(
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/
  );
  if (rgbaMatch) {
    return `rgba(${rgbaMatch[1]}, ${rgbaMatch[2]}, ${rgbaMatch[3]}, ${alpha})`;
  }
  return hex;
}

function isIdentityCurve(pts: Pt[] | undefined): boolean {
  if (!pts || pts.length === 0) return true;
  if (
    pts.length === 2 &&
    pts[0].x === 0 &&
    pts[0].y === 0 &&
    pts[1].x === 255 &&
    pts[1].y === 255
  ) {
    return true;
  }
  return false;
}

function buildToneLut(
  adjust: Adjust,
  channelPts: Pt[] | undefined,
  masterPts: Pt[] | undefined
): string {
  const steps = 255; // 256-entry LUT (0..255)
  const channelSpline = !isIdentityCurve(channelPts)
    ? prepareMonotoneSpline(channelPts)
    : null;
  const masterSpline = !isIdentityCurve(masterPts)
    ? prepareMonotoneSpline(masterPts)
    : null;

  const blacks = (adjust.blacks ?? 0) / 100;
  const shadows = (adjust.shadows ?? 0) / 100;
  const highlights = (adjust.highlights ?? 0) / 100;
  const whites = (adjust.whites ?? 0) / 100;
  const clarity = (adjust.clarity ?? 0) / 100;

  const vals: string[] = [];
  for (let i = 0; i <= steps; i++) {
    let v = i / steps;
    if (channelSpline) v = evalPreparedSpline(channelSpline, v);
    if (masterSpline) v = evalPreparedSpline(masterSpline, v);

    // Apply tonal region controls (Blacks, Shadows, Highlights, Whites)
    if (blacks !== 0) {
      const w = Math.max(0, 1 - v * 3);
      v += blacks * 0.22 * w;
    }
    if (shadows !== 0) {
      const w = Math.exp(-Math.pow((v - 0.25) / 0.22, 2));
      v += shadows * 0.28 * w;
    }
    if (highlights !== 0) {
      const w = Math.exp(-Math.pow((v - 0.75) / 0.22, 2));
      v += highlights * 0.28 * w;
    }
    if (whites !== 0) {
      const w = Math.max(0, (v - 0.65) / 0.35);
      v += whites * 0.22 * w;
    }
    // Clarity: subtle S-curve midtone punch
    if (clarity > 0) {
      const sCurve = v - 0.14 * clarity * Math.sin(v * Math.PI * 2);
      v = sCurve;
    }

    vals.push(Math.min(1, Math.max(0, v)).toFixed(4));
  }
  return vals.join(" ");
}

export function resolveTextureUrl(
  source: { assetId?: string; path?: string; builtinId?: string } | undefined
): string | undefined {
  if (!source) return undefined;
  return resolveUnifiedAssetUrl(source.path, source.builtinId);
}

export function buildTextureOverlayStyle(
  texture: Fx["texture"] | undefined
): CSSProperties | null {
  if (!texture) return null;
  const url = resolveTextureUrl(texture.source);
  if (!url) return null;
  const scale = Math.max(10, texture.scale ?? 100);
  const opacity = Math.min(1, Math.max(0, (texture.opacity ?? 100) / 100));
  const blend =
    texture.blendMode && texture.blendMode !== "normal"
      ? texture.blendMode
      : undefined;
  return {
    position: "absolute",
    inset: 0,
    backgroundImage: `url("${url}")`,
    backgroundSize:
      texture.maintainRatio !== false ? `${scale}% auto` : `${scale}% ${scale}%`,
    backgroundPosition: `${50 + (texture.offset?.x ?? 0)}% ${50 + (texture.offset?.y ?? 0)}%`,
    backgroundRepeat: "repeat",
    opacity,
    mixBlendMode: blend,
    pointerEvents: "none",
    borderRadius: "inherit",
  };
}

const NOISE_SVG_DATA_URI =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 140 140' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E\")";

export interface AdjustRenderResult {
  filterChain: string[];
  overlays: FxOverlay[];
  svgDefs: FxSvgDef[];
  weight: number;
}

export function buildAdjustStyle(
  adjust: Adjust | undefined,
  scopeId: string
): AdjustRenderResult {
  if (!adjust) {
    return { filterChain: [], overlays: [], svgDefs: [], weight: 0 };
  }

  const filterChain: string[] = [];
  const overlays: FxOverlay[] = [];
  const svgDefs: FxSvgDef[] = [];
  let weight = 0;

  // 1. Exposure & Brightness
  const exp = adjust.exposure ?? 0;
  const bri = adjust.brightness ?? 0;
  if (exp !== 0 || bri !== 0) {
    const expMul = Math.pow(2, exp / 100);
    const briMul = 1 + bri / 100;
    const totalBri = Math.max(0.1, Math.min(3.5, expMul * briMul));
    filterChain.push(`brightness(${totalBri.toFixed(3)})`);
    weight += 1;
  }

  // 2. Contrast + Clarity punch
  const con = adjust.contrast ?? 0;
  const clr = adjust.clarity ?? 0;
  if (con !== 0 || clr > 0) {
    const cVal = Math.max(0.1, 1 + con / 100 + clr / 350);
    filterChain.push(`contrast(${cVal.toFixed(3)})`);
    weight += 1;
  }

  // 3. Saturation + Vibrance
  const sat = adjust.saturation ?? 0;
  const vib = adjust.vibrance ?? 0;
  if (sat !== 0 || vib !== 0) {
    const sVal = Math.max(0, 1 + sat / 100 + vib / 160);
    filterChain.push(`saturate(${sVal.toFixed(3)})`);
    weight += 1;
  }

  // 4. Hue Rotate
  if (adjust.hue && adjust.hue !== 0) {
    filterChain.push(`hue-rotate(${Math.round(adjust.hue)}deg)`);
    weight += 1;
  }

  // 5. Tone Curve + Tonal Regions (Highlights, Shadows, Whites, Blacks, Clarity)
  const hasCurve =
    adjust.curve &&
    (!isIdentityCurve(adjust.curve.master) ||
      !isIdentityCurve(adjust.curve.r) ||
      !isIdentityCurve(adjust.curve.g) ||
      !isIdentityCurve(adjust.curve.b));
  const hasTones =
    (adjust.highlights ?? 0) !== 0 ||
    (adjust.shadows ?? 0) !== 0 ||
    (adjust.whites ?? 0) !== 0 ||
    (adjust.blacks ?? 0) !== 0 ||
    (adjust.clarity ?? 0) > 0;

  if (hasCurve || hasTones) {
    const rTable = buildToneLut(adjust, adjust.curve?.r, adjust.curve?.master);
    const gTable = buildToneLut(adjust, adjust.curve?.g, adjust.curve?.master);
    const bTable = buildToneLut(adjust, adjust.curve?.b, adjust.curve?.master);
    const id = `fx-curve-${hashParam(`${scopeId}:${rTable}:${gTable}:${bTable}`)}`;
    svgDefs.push({ kind: "curve", id, rTable, gTable, bTable });
    filterChain.push(`url(#${id})`);
    weight += 2;
  }

  // 6. Sharpen
  if (adjust.sharpen && adjust.sharpen > 0) {
    const k = Math.min(1.5, Math.max(0.05, (adjust.sharpen / 100) * 1.2));
    const id = `fx-sharp-${hashParam(`${scopeId}:${k.toFixed(2)}`)}`;
    svgDefs.push({ kind: "sharpen", id, amount: k });
    filterChain.push(`url(#${id})`);
    weight += 1;
  }

  // 7. Temperature (warm amber / cool blue overlay)
  if (adjust.temperature && adjust.temperature !== 0) {
    const t = adjust.temperature;
    const strength = Math.min(0.45, (Math.abs(t) / 100) * 0.42);
    overlays.push({
      key: "adj-temp",
      style: {
        position: "absolute",
        inset: 0,
        backgroundColor: t > 0 ? "#FF9E2C" : "#3B82F6",
        mixBlendMode: t > 0 ? "soft-light" : "color",
        opacity: strength,
        pointerEvents: "none",
        borderRadius: "inherit",
      },
    });
    weight += 1;
  }

  // 8. Tint (green / magenta overlay)
  if (adjust.tint && adjust.tint !== 0) {
    const ti = adjust.tint;
    const strength = Math.min(0.42, (Math.abs(ti) / 100) * 0.38);
    overlays.push({
      key: "adj-tint",
      style: {
        position: "absolute",
        inset: 0,
        backgroundColor: ti > 0 ? "#EC4899" : "#10B981",
        mixBlendMode: "soft-light",
        opacity: strength,
        pointerEvents: "none",
        borderRadius: "inherit",
      },
    });
    weight += 1;
  }

  // 9. Blur (Gaussian direct filter, or Radial / Linear backdrop-filter mask)
  if (adjust.blur && adjust.blur.amount > 0) {
    const b = adjust.blur;
    const amt = Math.min(50, Math.max(0, b.amount));
    if (b.mode === "gaussian") {
      filterChain.push(`blur(${amt}px)`);
    } else if (b.mode === "radial") {
      const inner = Math.max(5, Math.min(95, b.focusSize));
      const outer = Math.min(100, inner + Math.max(5, b.feather * 0.6));
      const cx = b.center?.x ?? 50;
      const cy = b.center?.y ?? 50;
      const maskGrad = b.invert
        ? `radial-gradient(circle at ${cx}% ${cy}%, black 0%, black ${inner}%, transparent ${outer}%)`
        : `radial-gradient(circle at ${cx}% ${cy}%, transparent 0%, transparent ${inner}%, black ${outer}%)`;
      overlays.push({
        key: "adj-blur-radial",
        style: {
          position: "absolute",
          inset: 0,
          backdropFilter: `blur(${amt}px)`,
          WebkitBackdropFilter: `blur(${amt}px)`,
          maskImage: maskGrad,
          WebkitMaskImage: maskGrad,
          pointerEvents: "none",
          borderRadius: "inherit",
        },
      });
    } else if (b.mode === "linear") {
      const band = Math.max(5, Math.min(80, b.focusSize));
      const half = band / 2;
      const f = Math.max(5, b.feather * 0.35);
      const startClear = Math.max(0, 50 - half);
      const endClear = Math.min(100, 50 + half);
      const s0 = Math.max(0, startClear - f);
      const e0 = Math.min(100, endClear + f);
      const maskGrad = b.invert
        ? `linear-gradient(${b.angle ?? 0}deg, transparent ${s0}%, black ${startClear}%, black ${endClear}%, transparent ${e0}%)`
        : `linear-gradient(${b.angle ?? 0}deg, black ${s0}%, transparent ${startClear}%, transparent ${endClear}%, black ${e0}%)`;
      overlays.push({
        key: "adj-blur-linear",
        style: {
          position: "absolute",
          inset: 0,
          backdropFilter: `blur(${amt}px)`,
          WebkitBackdropFilter: `blur(${amt}px)`,
          maskImage: maskGrad,
          WebkitMaskImage: maskGrad,
          pointerEvents: "none",
          borderRadius: "inherit",
        },
      });
    }
    weight += 2;
  }

  // 10. Vignette
  if (adjust.vignette && adjust.vignette.amount > 0) {
    const v = adjust.vignette;
    const stopStart = Math.max(15, Math.round(75 - v.amount * 0.55));
    const opacity = Math.min(1, (v.amount / 100) * ((v.alpha ?? 60) / 100));
    const col = hexToRgba(v.color || "#000000", opacity);
    overlays.push({
      key: "adj-vignette",
      style: {
        position: "absolute",
        inset: 0,
        background: `radial-gradient(circle, transparent ${stopStart}%, ${col} 100%)`,
        pointerEvents: "none",
        borderRadius: "inherit",
      },
    });
    weight += 1;
  }

  // 11. Noise / Grain
  if (adjust.noise && adjust.noise.amount > 0) {
    const n = adjust.noise;
    const op = Math.min(0.65, (n.amount / 100) * 0.55);
    overlays.push({
      key: "adj-noise",
      style: {
        position: "absolute",
        inset: 0,
        backgroundImage: NOISE_SVG_DATA_URI,
        backgroundRepeat: "repeat",
        backgroundSize: `${Math.max(80, 220 - (n.roughness ?? 50))}px`,
        mixBlendMode: "overlay",
        opacity: op,
        pointerEvents: "none",
        borderRadius: "inherit",
      },
    });
    weight += 1;
  }

  // 12. Stripes
  if (adjust.stripes && adjust.stripes.opacity > 0) {
    const st = adjust.stripes;
    const alphaMul = (st.alpha ?? 100) / 100;
    const finalOp = Math.min(1, (st.opacity / 100) * alphaMul);
    const col = hexToRgba(st.color || "#FFFFFF", finalOp);
    const size = Math.max(4, Math.min(48, Math.round(st.repeat || 12)));
    overlays.push({
      key: "adj-stripes",
      style: {
        position: "absolute",
        inset: 0,
        backgroundImage: `repeating-linear-gradient(${st.angle ?? 45}deg, ${col} 0px, ${col} ${Math.max(2, Math.round(size / 2))}px, transparent ${Math.max(2, Math.round(size / 2))}px, transparent ${size}px)`,
        pointerEvents: "none",
        borderRadius: "inherit",
      },
    });
    weight += 1;
  }

  return { filterChain, overlays, svgDefs, weight };
}

export function computeElementFxWeight(element: SiteElement): number {
  const fx = element.fx;
  if (!fx) return 0;
  let w = 0;
  if (fx.blend?.mode && fx.blend.mode !== "normal") w += 1;
  if (fx.adjust) w += 2;
  const eff = fx.effects;
  if (eff?.edgeFeather && eff.edgeFeather > 0) {
    w += element.kind === "image" ? 2 : 1;
  }
  if (eff?.colorMatch?.enabled && eff.colorMatch.intensity > 0) w += 1;
  if (eff?.contactShadow?.enabled) w += 1;
  if (eff?.rimLight?.enabled) w += 1;
  return w;
}

export function computeArtboardFxWeight(artboard: Artboard): number {
  let total = 0;
  if (
    artboard.background?.fx?.blend?.mode &&
    artboard.background.fx.blend.mode !== "normal"
  ) {
    total += 1;
  }
  if (artboard.background?.fx?.adjust) {
    total += 2;
  }
  for (const el of artboard.elements) {
    total += computeElementFxWeight(el);
  }
  return total;
}

export function buildFxStyle(element: SiteElement): FxOutput {
  const fx = element.fx;
  if (!fx) return EMPTY_FX;

  const wrapperStyle: CSSProperties = {};
  const filterChain: string[] = [];
  const objectFilterChain: string[] = [];
  const overlays: FxOverlay[] = [];
  const glassOverlays: FxOverlay[] = [];
  const underlays: FxOverlay[] = [];
  const svgDefs: FxSvgDef[] = [];
  let rotate3dTransform: string | undefined;
  let textStrokeCss: string | undefined;
  let weight = 0;

  const safeElId = element.id.replace(/[^a-zA-Z0-9_-]/g, "");
  const isObjectLevelKind = element.kind !== "smart";

  const presetDef = fx.preset3dId
    ? VISUAL_EFFECT_PRESETS.find((p) => p.id === fx.preset3dId)
    : undefined;
  const eff: Effects | undefined =
    presetDef?.effects || fx.effects
      ? { ...(presetDef?.effects ?? {}), ...(fx.effects ?? {}) }
      : undefined;

  const vfx = buildVisualEffectOutput(element);
  if (Object.keys(vfx.wrapperStyle).length > 0) {
    Object.assign(wrapperStyle, vfx.wrapperStyle);
    weight += 1;
  }
  if (vfx.filterChain.length > 0) {
    filterChain.push(...vfx.filterChain);
  }
  if (vfx.objectFilterChain.length > 0) {
    objectFilterChain.push(...vfx.objectFilterChain);
  }
  if (vfx.overlays.length > 0) {
    overlays.push(...vfx.overlays);
  }
  if (vfx.glassOverlays.length > 0) {
    glassOverlays.push(...vfx.glassOverlays);
  }
  if (vfx.svgRefractionDef) {
    svgDefs.push(vfx.svgRefractionDef);
  }
  if (vfx.svgGlass3dDef) {
    svgDefs.push(vfx.svgGlass3dDef);
    weight += 1;
  }

  if (fx.blend?.mode && fx.blend.mode !== "normal") {
    wrapperStyle.mixBlendMode = fx.blend.mode;
    weight += 1;
  }

  // Lightroom Adjustments on element
  if (fx.adjust) {
    const adj = buildAdjustStyle(fx.adjust, `el-${element.id}`);
    if (isObjectLevelKind) {
      objectFilterChain.push(...adj.filterChain);
    } else {
      filterChain.push(...adj.filterChain);
    }
    overlays.push(...adj.overlays);
    svgDefs.push(...adj.svgDefs);
    weight += adj.weight;
  }

  if (eff) {
    // 1. Edge Feather (0..50 px)
    if (eff.edgeFeather && eff.edgeFeather > 0) {
      const feather = Math.min(50, Math.max(0, eff.edgeFeather));
      if (element.kind === "image" || element.kind === "sticker") {
        const stdDev = Math.max(0.5, Math.round((feather / 2) * 10) / 10);
        const filterId = `fx-feather-${hashParam(`f:${stdDev}`)}`;
        svgDefs.push({ kind: "feather", id: filterId, stdDeviation: stdDev });
        objectFilterChain.push(`url(#${filterId})`);
        weight += 2;
      } else {
        const maskGrad = `linear-gradient(to right, transparent 0px, black ${feather}px, black calc(100% - ${feather}px), transparent 100%), linear-gradient(to bottom, transparent 0px, black ${feather}px, black calc(100% - ${feather}px), transparent 100%)`;
        wrapperStyle.maskImage = maskGrad;
        wrapperStyle.WebkitMaskImage = maskGrad;
        wrapperStyle.maskComposite = "intersect";
        (wrapperStyle as Record<string, unknown>).WebkitMaskComposite =
          "source-in";
        weight += 1;
      }
    }

    // 2. Color Match / Harmonize
    if (
      eff.colorMatch?.enabled &&
      eff.colorMatch.intensity > 0 &&
      eff.colorMatch.sampled
    ) {
      overlays.push({
        key: "color-match",
        style: {
          position: "absolute",
          inset: 0,
          backgroundColor: eff.colorMatch.sampled,
          mixBlendMode: "soft-light",
          opacity: Math.min(1, Math.max(0, eff.colorMatch.intensity / 100)),
          pointerEvents: "none",
          borderRadius: "inherit",
        },
      });
      weight += 1;
    }

    // 3. Contact Shadow
    if (eff.contactShadow?.enabled) {
      const dist = eff.contactShadow.distance ?? 8;
      const softness = eff.contactShadow.softness ?? 14;
      const opacity = Math.min(
        1,
        Math.max(0, (eff.contactShadow.opacity ?? 45) / 100)
      );
      const rad = ((eff.contactShadow.angle ?? 90) * Math.PI) / 180;
      const dx = Math.round(Math.cos(rad) * dist);
      const dy = Math.round(Math.sin(rad) * dist);
      underlays.push({
        key: "contact-shadow",
        style: {
          position: "absolute",
          left: "10%",
          width: "80%",
          bottom: -Math.round(element.h * 0.06),
          height: Math.max(8, Math.round(element.h * 0.12)),
          borderRadius: "50%",
          backgroundColor: `rgba(0, 0, 0, ${opacity})`,
          filter: `blur(${softness}px)`,
          transform: `translate(${dx}px, ${dy}px)`,
          pointerEvents: "none",
        },
      });
      weight += 1;
    }

    // 4. Rim Light / Edge Glow (hugs object silhouette via drop-shadow)
    if (eff.rimLight?.enabled) {
      const size = Math.min(40, Math.max(1, eff.rimLight.size ?? 8));
      const opacity = Math.min(
        1,
        Math.max(0, (eff.rimLight.opacity ?? 70) / 100)
      );
      const rad = ((eff.rimLight.angle ?? 45) * Math.PI) / 180;
      const dx = Math.round(Math.cos(rad) * Math.max(1, size * 0.35));
      const dy = Math.round(Math.sin(rad) * Math.max(1, size * 0.35));
      const rgba = hexToRgba(eff.rimLight.color ?? "#FFFFFF", opacity);
      objectFilterChain.push(`drop-shadow(${dx}px ${dy}px ${size}px ${rgba})`);
      weight += 1;
    }

    // 5. Shape/Element Blur Radius (0..40)
    if (eff.blurRadius && eff.blurRadius > 0) {
      const br = Math.min(40, Math.max(0, eff.blurRadius));
      objectFilterChain.push(`blur(${br}px)`);
      weight += 2;
    }

    // 6. Colour Tint (multiply / color)
    if (eff.tint?.enabled && eff.tint.strength > 0) {
      overlays.push({
        key: "tint",
        style: {
          position: "absolute",
          inset: 0,
          backgroundColor: eff.tint.color,
          mixBlendMode: eff.tint.mode === "color" ? "color" : "multiply",
          opacity: Math.min(1, Math.max(0, eff.tint.strength / 100)),
          pointerEvents: "none",
          borderRadius: "inherit",
        },
      });
      weight += 1;
    }

    // 7. Object-aware Outline / Stroke (NEVER square CSS border on text/PNG/sticker/shape)
    if (eff.stroke?.enabled && eff.stroke.width > 0) {
      const strokeOp = Math.min(1, Math.max(0, (eff.stroke.opacity ?? 100) / 100));
      const strokeCol = eff.stroke.color ?? "#0F172A";
      const strokeRgba = hexToRgba(strokeCol, strokeOp);
      if (element.kind === "text") {
        textStrokeCss = `${eff.stroke.width}px ${strokeRgba}`;
      } else if (
        element.kind === "image" ||
        element.kind === "sticker" ||
        element.kind === "path" ||
        element.kind === "draw"
      ) {
        const outlineId = `fx-outline-${safeElId}`;
        svgDefs.push({
          kind: "outline",
          id: outlineId,
          radius: Math.max(0.5, Math.min(24, eff.stroke.width)),
          color: strokeCol,
          opacity: strokeOp,
        });
        objectFilterChain.push(`url(#${outlineId})`);
      } else if (element.kind === "smart") {
        wrapperStyle.boxSizing = "border-box";
        wrapperStyle.border = `${eff.stroke.width}px solid ${strokeRgba}`;
      }
      weight += 1;
    }

    // 8. Pro Shadow (silhouette drop-shadow on object)
    if (eff.shadow?.enabled) {
      const op = Math.min(1, Math.max(0, (eff.shadow.opacity ?? 50) / 100));
      const rgba = hexToRgba(eff.shadow.color ?? "#000000", op);
      objectFilterChain.push(
        `drop-shadow(${eff.shadow.x ?? 2}px ${eff.shadow.y ?? 4}px ${eff.shadow.blur ?? 8}px ${rgba})`
      );
      weight += 1;
    }

    // 9. Pro Glow (silhouette drop-shadow on object)
    if (eff.glow?.enabled) {
      const op = Math.min(1, Math.max(0, (eff.glow.opacity ?? 80) / 100));
      const rgba = hexToRgba(eff.glow.color ?? "#3B82F6", op);
      objectFilterChain.push(
        `drop-shadow(0px 0px ${eff.glow.blur ?? 16}px ${rgba})`
      );
      weight += 1;
    }

    // 10. Inner Shadow (object-aware SVG filter for text/image/sticker/shape; inset box-shadow only for smart card)
    if (eff.innerShadow?.enabled) {
      if (isObjectLevelKind) {
        const isId = `fx-innershadow-${safeElId}`;
        svgDefs.push({
          kind: "innershadow3d",
          id: isId,
          dx: eff.innerShadow.x ?? 0,
          dy: eff.innerShadow.y ?? 2,
          stdDev: Math.max(0.5, (eff.innerShadow.blur ?? 6) / 2),
          color: eff.innerShadow.color ?? "#000000",
        });
        objectFilterChain.push(`url(#${isId})`);
      } else {
        overlays.push({
          key: "inner-shadow",
          style: {
            position: "absolute",
            inset: 0,
            boxShadow: `inset ${eff.innerShadow.x ?? 0}px ${eff.innerShadow.y ?? 2}px ${eff.innerShadow.blur ?? 6}px ${eff.innerShadow.color ?? "#000000"}`,
            pointerEvents: "none",
            borderRadius: "inherit",
          },
        });
      }
      weight += 1;
    }

    // 11. Emboss (object-aware SVG bevel lighting for text/image/sticker/shape; inset box-shadow only for smart card)
    if (eff.emboss?.enabled) {
      const bev = eff.emboss.bevel ?? 4;
      const intensity = (eff.emboss.intensity ?? 50) / 100;
      if (isObjectLevelKind) {
        const embId = `fx-emboss-${safeElId}`;
        svgDefs.push({
          kind: "emboss3d",
          id: embId,
          stdDev: Math.max(1, bev * 0.45),
          surfaceScale: Math.max(1.5, bev * 0.65),
          specular: Number((0.45 + intensity * 1.1).toFixed(2)),
          angle: eff.emboss.angle ?? 45,
        });
        objectFilterChain.push(`url(#${embId})`);
      } else {
        const rad = ((eff.emboss.angle ?? 45) * Math.PI) / 180;
        const dx = Math.round(Math.cos(rad) * bev);
        const dy = Math.round(Math.sin(rad) * bev);
        overlays.push({
          key: "emboss",
          style: {
            position: "absolute",
            inset: 0,
            boxShadow: `inset ${dx}px ${dy}px ${bev}px rgba(255,255,255,${(0.6 * intensity).toFixed(2)}), inset ${-dx}px ${-dy}px ${bev}px rgba(0,0,0,${(0.45 * intensity).toFixed(2)})`,
            pointerEvents: "none",
            borderRadius: "inherit",
          },
        });
      }
      weight += 1;
    }

    // 12. 3D Rotate (X, Y, Z + Perspective)
    if (
      eff.rotate3d &&
      (eff.rotate3d.x !== 0 ||
        eff.rotate3d.y !== 0 ||
        (eff.rotate3d.z ?? 0) !== 0)
    ) {
      rotate3dTransform = `perspective(${eff.rotate3d.perspective ?? 800}px) rotateX(${eff.rotate3d.x}deg) rotateY(${eff.rotate3d.y}deg) rotateZ(${eff.rotate3d.z ?? 0}deg)`;
      weight += 1;
    }

    // 13. 3D Extrude (non-text elements via stacked directional drop-shadows; text uses razor-sharp CSS textShadow)
    if (
      eff.extrude?.enabled &&
      eff.extrude.depth > 0 &&
      element.kind !== "text"
    ) {
      const depth = Math.min(30, Math.max(1, Math.round(eff.extrude.depth)));
      const rad = ((eff.extrude.angle ?? 45) * Math.PI) / 180;
      const vx = Math.cos(rad);
      const vy = Math.sin(rad);
      const baseCol = eff.extrude.color || "#0F172A";
      const darkenPct = Math.max(0, Math.min(100, eff.extrude.darken ?? 45)) / 100;
      const stepStride = depth > 14 ? 2 : 1;
      for (let s = 1; s <= depth; s += stepStride) {
        const shade = darkenHexColor(baseCol, darkenPct * (0.35 + 0.65 * (s / depth)));
        const dx = Math.round(vx * s * 10) / 10;
        const dy = Math.round(vy * s * 10) / 10;
        objectFilterChain.push(`drop-shadow(${dx}px ${dy}px 0px ${shade})`);
      }
      weight += 1;
    }

    // 14. Floor Shadow (ground elliptical drop shadow)
    if (eff.floorShadow?.enabled) {
      const blur = Math.max(2, eff.floorShadow.blur ?? 14);
      const op = Math.min(1, Math.max(0, (eff.floorShadow.opacity ?? 45) / 100));
      const offY = eff.floorShadow.offsetY ?? 14;
      const col = hexToRgba(eff.floorShadow.color ?? "#000000", op);
      underlays.push({
        key: "floor-shadow",
        style: {
          position: "absolute",
          left: "8%",
          width: "84%",
          bottom: -Math.max(4, offY),
          height: Math.max(12, Math.round(element.h * 0.22)),
          borderRadius: "50%",
          backgroundColor: col,
          filter: `blur(${blur}px)`,
          transform: "scaleY(0.32)",
          pointerEvents: "none",
        },
      });
      weight += 1;
    }

    // 15. Reflection
    if (eff.reflection?.enabled) {
      const op = Math.min(0.8, (eff.reflection.opacity ?? 40) / 100);
      objectFilterChain.push(
        `drop-shadow(0px ${Math.max(4, eff.reflection.offset ?? 4)}px 8px rgba(15, 23, 42, ${op}))`
      );
      weight += 1;
    }
  }

  // Mask (clip-path)
  if (fx.mask) {
    if (fx.mask.kind === "polygon" && fx.mask.points.length >= 3) {
      const pts = fx.mask.points.map((p) => `${p.x}% ${p.y}%`).join(", ");
      wrapperStyle.clipPath = `polygon(${pts})`;
    } else if (fx.mask.kind === "shape") {
      const s = fx.mask.shape;
      if (s === "circle") wrapperStyle.clipPath = "circle(50% at 50% 50%)";
      else if (s === "rounded") wrapperStyle.clipPath = "inset(0 round 16%)";
      else if (s === "triangle")
        wrapperStyle.clipPath = "polygon(50% 0%, 100% 100%, 0% 100%)";
      else if (s === "diamond")
        wrapperStyle.clipPath = "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)";
      else if (s === "hexagon")
        wrapperStyle.clipPath =
          "polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)";
      else if (s === "star")
        wrapperStyle.clipPath =
          "polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)";
      else if (s === "heart")
        wrapperStyle.clipPath =
          "polygon(50% 90%, 10% 55%, 5% 30%, 20% 10%, 40% 12%, 50% 24%, 60% 12%, 80% 10%, 95% 30%, 90% 55%)";
    }
    weight += 1;
  }

  if (filterChain.length > 0) {
    wrapperStyle.filter = filterChain.join(" ");
  }

  return {
    wrapperStyle,
    glassStyle: vfx.glassStyle,
    objectGlass: vfx.objectGlass,
    filterChain,
    objectFilterChain,
    textStrokeCss,
    overlays,
    glassOverlays,
    underlays,
    svgDefs,
    rotate3dTransform,
    weight,
  };
}
