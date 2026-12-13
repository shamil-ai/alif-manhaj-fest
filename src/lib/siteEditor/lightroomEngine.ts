export type HslColorKey =
  | "red"
  | "orange"
  | "yellow"
  | "green"
  | "aqua"
  | "blue"
  | "purple"
  | "magenta";

export type CurveChannelKey = "rgb" | "red" | "green" | "blue";
export type CurvePoint = [number, number];

export interface HslChannelValues {
  h: number; // -100..100
  s: number; // -100..100
  l: number; // -100..100
}

export interface LightroomSettings {
  light: {
    exposure: number; // -5..5
    contrast: number; // -100..100
    highlights: number; // -100..100
    shadows: number; // -100..100
    whites: number; // -100..100
    blacks: number; // -100..100
  };
  color: {
    temp: number; // -100..100
    tint: number; // -100..100
    vibrance: number; // -100..100
    saturation: number; // -100..100
  };
  hsl: Record<HslColorKey, HslChannelValues>;
  curve: Record<CurveChannelKey, CurvePoint[]>;
  effects: {
    texture: number; // -100..100
    clarity: number; // -100..100
    dehaze: number; // -100..100
    vignette: number; // -100..100
    grain: number; // 0..100
    blur: number; // 0..40
    backdropBlur: number; // 0..40
  };
  detail: {
    sharpening: number; // 0..150
    sharpRadius: number; // 0.5..3.0
    sharpDetail: number; // 0..100
    sharpMasking: number; // 0..100
    noiseReduction: number; // 0..100
    nrDetail: number; // 0..100
    nrContrast: number; // 0..100
    colorNr: number; // 0..100
    cnrDetail: number; // 0..100
    cnrSmoothness: number; // 0..100
  };
  splitTone: {
    highlightsHue: number; // 0..360
    highlightsSat: number; // 0..100
    shadowsHue: number; // 0..360
    shadowsSat: number; // 0..100
    balance: number; // -100..100
  };
  scope: "layer" | "page";
}

export const HSL_BANDS: ReadonlyArray<{
  key: HslColorKey;
  label: string;
  hex: string;
  centerHue: number;
  width: number;
}> = [
  { key: "red", label: "Red", hex: "#ef4444", centerHue: 0, width: 32 },
  { key: "orange", label: "Orange", hex: "#f97316", centerHue: 30, width: 28 },
  { key: "yellow", label: "Yellow", hex: "#eab308", centerHue: 60, width: 30 },
  { key: "green", label: "Green", hex: "#22c55e", centerHue: 120, width: 45 },
  { key: "aqua", label: "Aqua", hex: "#06b6d4", centerHue: 180, width: 38 },
  { key: "blue", label: "Blue", hex: "#3b82f6", centerHue: 235, width: 42 },
  { key: "purple", label: "Purple", hex: "#a855f7", centerHue: 278, width: 34 },
  { key: "magenta", label: "Magenta", hex: "#ec4899", centerHue: 322, width: 34 },
];

export const DEFAULT_CURVE_POINTS: CurvePoint[] = [
  [0, 0],
  [255, 255],
];

export function createDefaultLightroomSettings(): LightroomSettings {
  return {
    light: {
      exposure: 0,
      contrast: 0,
      highlights: 0,
      shadows: 0,
      whites: 0,
      blacks: 0,
    },
    color: {
      temp: 0,
      tint: 0,
      vibrance: 0,
      saturation: 0,
    },
    hsl: {
      red: { h: 0, s: 0, l: 0 },
      orange: { h: 0, s: 0, l: 0 },
      yellow: { h: 0, s: 0, l: 0 },
      green: { h: 0, s: 0, l: 0 },
      aqua: { h: 0, s: 0, l: 0 },
      blue: { h: 0, s: 0, l: 0 },
      purple: { h: 0, s: 0, l: 0 },
      magenta: { h: 0, s: 0, l: 0 },
    },
    curve: {
      rgb: [[0, 0], [255, 255]],
      red: [[0, 0], [255, 255]],
      green: [[0, 0], [255, 255]],
      blue: [[0, 0], [255, 255]],
    },
    effects: {
      texture: 0,
      clarity: 0,
      dehaze: 0,
      vignette: 0,
      grain: 0,
      blur: 0,
      backdropBlur: 0,
    },
    detail: {
      sharpening: 0,
      sharpRadius: 1.0,
      sharpDetail: 25,
      sharpMasking: 0,
      noiseReduction: 0,
      nrDetail: 50,
      nrContrast: 0,
      colorNr: 25,
      cnrDetail: 50,
      cnrSmoothness: 50,
    },
    splitTone: {
      highlightsHue: 45,
      highlightsSat: 0,
      shadowsHue: 215,
      shadowsSat: 0,
      balance: 0,
    },
    scope: "layer",
  };
}

export const LIGHTROOM_PRESETS: ReadonlyArray<{
  id: string;
  name: string;
  swatch: [string, string];
  patch: Partial<LightroomSettings>;
}> = [
  {
    id: "cinematic-warm",
    name: "Cinematic Warm",
    swatch: ["#f59e0b", "#1e293b"],
    patch: {
      light: { exposure: 0.15, contrast: 22, highlights: -24, shadows: 26, whites: -10, blacks: 12 },
      color: { temp: 18, tint: 4, vibrance: 16, saturation: -6 },
      splitTone: { highlightsHue: 42, highlightsSat: 24, shadowsHue: 210, shadowsSat: 22, balance: -10 },
      effects: { texture: 10, clarity: 14, dehaze: 8, vignette: -24, grain: 12, blur: 0, backdropBlur: 0 },
    },
  },
  {
    id: "moody-teal",
    name: "Moody Teal",
    swatch: ["#06b6d4", "#0f172a"],
    patch: {
      light: { exposure: -0.25, contrast: 26, highlights: -32, shadows: 18, whites: -14, blacks: -12 },
      color: { temp: -16, tint: -4, vibrance: 14, saturation: -14 },
      splitTone: { highlightsHue: 36, highlightsSat: 18, shadowsHue: 196, shadowsSat: 34, balance: -20 },
      effects: { texture: 12, clarity: 20, dehaze: 16, vignette: -30, grain: 10, blur: 0, backdropBlur: 0 },
    },
  },
  {
    id: "crisp-daylight",
    name: "Crisp Daylight",
    swatch: ["#38bdf8", "#22c55e"],
    patch: {
      light: { exposure: 0.25, contrast: 14, highlights: -16, shadows: 22, whites: 14, blacks: -8 },
      color: { temp: 4, tint: 0, vibrance: 22, saturation: 8 },
      effects: { texture: 18, clarity: 16, dehaze: 12, vignette: 0, grain: 0, blur: 0, backdropBlur: 0 },
      detail: {
        sharpening: 38,
        sharpRadius: 1.1,
        sharpDetail: 35,
        sharpMasking: 15,
        noiseReduction: 0,
        nrDetail: 50,
        nrContrast: 0,
        colorNr: 25,
        cnrDetail: 50,
        cnrSmoothness: 50,
      },
    },
  },
  {
    id: "golden-sunset",
    name: "Golden Sunset",
    swatch: ["#f97316", "#ec4899"],
    patch: {
      light: { exposure: 0.2, contrast: 18, highlights: -28, shadows: 30, whites: 8, blacks: 10 },
      color: { temp: 32, tint: 12, vibrance: 26, saturation: 12 },
      splitTone: { highlightsHue: 38, highlightsSat: 36, shadowsHue: 290, shadowsSat: 16, balance: 20 },
      effects: { texture: 0, clarity: -6, dehaze: 4, vignette: -18, grain: 6, blur: 0, backdropBlur: 0 },
    },
  },
  {
    id: "vivid-pop",
    name: "Vivid Pop",
    swatch: ["#3b82f6", "#eab308"],
    patch: {
      light: { exposure: 0.1, contrast: 28, highlights: -10, shadows: 16, whites: 20, blacks: -16 },
      color: { temp: 0, tint: 2, vibrance: 42, saturation: 24 },
      effects: { texture: 14, clarity: 24, dehaze: 14, vignette: -10, grain: 0, blur: 0, backdropBlur: 0 },
    },
  },
  {
    id: "bw-matte",
    name: "B&W Matte",
    swatch: ["#e2e8f0", "#334155"],
    patch: {
      light: { exposure: 0.05, contrast: 30, highlights: -22, shadows: 16, whites: 12, blacks: 24 },
      color: { temp: 0, tint: 0, vibrance: 0, saturation: -100 },
      effects: { texture: 18, clarity: 22, dehaze: 8, vignette: -28, grain: 24, blur: 0, backdropBlur: 0 },
    },
  },
];

function isDefaultCurve(pts: CurvePoint[] | undefined): boolean {
  if (!pts || pts.length !== 2) return false;
  return pts[0][0] === 0 && pts[0][1] === 0 && pts[1][0] === 255 && pts[1][1] === 255;
}

export function parseLightroomJson(raw: string | null | undefined): LightroomSettings {
  const base = createDefaultLightroomSettings();
  if (!raw || typeof raw !== "string") return base;
  try {
    const parsed = JSON.parse(raw) as Partial<LightroomSettings>;
    if (!parsed || typeof parsed !== "object") return base;
    if (parsed.light) Object.assign(base.light, parsed.light);
    if (parsed.color) Object.assign(base.color, parsed.color);
    if (parsed.hsl) {
      for (const band of HSL_BANDS) {
        if (parsed.hsl[band.key]) {
          base.hsl[band.key] = { ...base.hsl[band.key], ...parsed.hsl[band.key] };
        }
      }
    }
    if (parsed.curve) {
      for (const ch of ["rgb", "red", "green", "blue"] as const) {
        if (Array.isArray(parsed.curve[ch]) && parsed.curve[ch].length >= 2) {
          base.curve[ch] = parsed.curve[ch].map((p) => [
            clamp(Math.round(Number(p[0]) || 0), 0, 255),
            clamp(Math.round(Number(p[1]) || 0), 0, 255),
          ]);
        }
      }
    }
    if (parsed.effects) Object.assign(base.effects, parsed.effects);
    if (parsed.detail) Object.assign(base.detail, parsed.detail);
    if (parsed.splitTone) Object.assign(base.splitTone, parsed.splitTone);
    if (parsed.scope === "page" || parsed.scope === "layer") base.scope = parsed.scope;
    return base;
  } catch {
    return base;
  }
}

export function serializeLightroomJson(settings: LightroomSettings): string {
  const def = createDefaultLightroomSettings();
  const compact: Record<string, unknown> = {};

  const diffGroup = <T extends Record<string, number>>(
    cur: T,
    base: T
  ): Partial<T> | undefined => {
    const out: Record<string, number> = {};
    for (const k of Object.keys(base)) {
      if (Math.abs((cur[k] ?? 0) - base[k]) > 0.001) {
        out[k] = Number((cur[k] ?? 0).toFixed(2));
      }
    }
    return Object.keys(out).length > 0 ? (out as Partial<T>) : undefined;
  };

  const l = diffGroup(settings.light, def.light);
  if (l) compact.light = l;

  const c = diffGroup(settings.color, def.color);
  if (c) compact.color = c;

  const hslOut: Record<string, Partial<HslChannelValues>> = {};
  for (const b of HSL_BANDS) {
    const cur = settings.hsl[b.key];
    if (cur && (cur.h !== 0 || cur.s !== 0 || cur.l !== 0)) {
      hslOut[b.key] = {
        ...(cur.h !== 0 ? { h: Math.round(cur.h) } : {}),
        ...(cur.s !== 0 ? { s: Math.round(cur.s) } : {}),
        ...(cur.l !== 0 ? { l: Math.round(cur.l) } : {}),
      };
    }
  }
  if (Object.keys(hslOut).length > 0) compact.hsl = hslOut;

  const curveOut: Record<string, CurvePoint[]> = {};
  for (const ch of ["rgb", "red", "green", "blue"] as const) {
    if (!isDefaultCurve(settings.curve[ch])) {
      curveOut[ch] = settings.curve[ch];
    }
  }
  if (Object.keys(curveOut).length > 0) compact.curve = curveOut;

  const e = diffGroup(settings.effects, def.effects);
  if (e) compact.effects = e;

  const d = diffGroup(settings.detail, def.detail);
  if (d) compact.detail = d;

  const st = diffGroup(settings.splitTone, def.splitTone);
  if (st && (settings.splitTone.highlightsSat > 0 || settings.splitTone.shadowsSat > 0)) {
    compact.splitTone = st;
  }

  if (settings.scope === "page") compact.scope = "page";

  return Object.keys(compact).length > 0 ? JSON.stringify(compact) : "";
}

export function hasActiveLightroomSettings(settings: LightroomSettings): boolean {
  return serializeLightroomJson(settings).length > 0;
}

export function hasPixelOnlyGrading(settings: LightroomSettings): boolean {
  for (const b of HSL_BANDS) {
    const v = settings.hsl[b.key];
    if (v.h !== 0 || v.s !== 0 || v.l !== 0) return true;
  }
  if (settings.effects.clarity !== 0 || settings.effects.texture !== 0) return true;
  if (settings.detail.noiseReduction > 0 || settings.detail.colorNr > 25) return true;
  return false;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Monotone cubic Hermite spline interpolation returning a 256-entry LUT (0..255).
 */
export function buildCurveLut(points: CurvePoint[]): Uint8Array {
  const lut = new Uint8Array(256);
  const sorted = [...points]
    .map((p) => [clamp(p[0], 0, 255), clamp(p[1], 0, 255)] as CurvePoint)
    .sort((a, b) => a[0] - b[0]);

  if (sorted.length < 2) {
    for (let i = 0; i < 256; i++) lut[i] = i;
    return lut;
  }

  // Deduplicate identical x coordinates
  const pts: CurvePoint[] = [];
  for (const p of sorted) {
    if (pts.length === 0 || p[0] > pts[pts.length - 1][0]) {
      pts.push(p);
    } else {
      pts[pts.length - 1] = p;
    }
  }
  if (pts.length < 2) {
    for (let i = 0; i < 256; i++) lut[i] = i;
    return lut;
  }

  const n = pts.length;
  const dx = new Array<number>(n - 1);
  const dy = new Array<number>(n - 1);
  const m = new Array<number>(n).fill(0);

  for (let i = 0; i < n - 1; i++) {
    dx[i] = Math.max(1, pts[i + 1][0] - pts[i][0]);
    dy[i] = (pts[i + 1][1] - pts[i][1]) / dx[i];
  }
  m[0] = dy[0];
  m[n - 1] = dy[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (dy[i - 1] * dy[i] <= 0) {
      m[i] = 0;
    } else {
      m[i] = (dy[i - 1] + dy[i]) * 0.5;
    }
  }
  for (let i = 0; i < n - 1; i++) {
    if (Math.abs(dy[i]) < 1e-6) {
      m[i] = 0;
      m[i + 1] = 0;
    } else {
      const a = m[i] / dy[i];
      const b = m[i + 1] / dy[i];
      const h = Math.hypot(a, b);
      if (h > 3) {
        const t = 3 / h;
        m[i] = t * a * dy[i];
        m[i + 1] = t * b * dy[i];
      }
    }
  }

  for (let x = 0; x < 256; x++) {
    if (x <= pts[0][0]) {
      lut[x] = Math.round(pts[0][1]);
      continue;
    }
    if (x >= pts[n - 1][0]) {
      lut[x] = Math.round(pts[n - 1][1]);
      continue;
    }
    let seg = 0;
    while (seg < n - 2 && x > pts[seg + 1][0]) seg++;
    const h = dx[seg];
    const t = (x - pts[seg][0]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1;
    const h10 = t3 - 2 * t2 + t;
    const h01 = -2 * t3 + 3 * t2;
    const h11 = t3 - t2;
    const val = h00 * pts[seg][1] + h10 * h * m[seg] + h01 * pts[seg + 1][1] + h11 * h * m[seg + 1];
    lut[x] = clamp(Math.round(val), 0, 255);
  }
  return lut;
}

function hslDegToRgb(hueDeg: number): [number, number, number] {
  const h = (((hueDeg % 360) + 360) % 360) / 60;
  const x = 1 - Math.abs((h % 2) - 1);
  if (h < 1) return [1, x, 0];
  if (h < 2) return [x, 1, 0];
  if (h < 3) return [0, 1, x];
  if (h < 4) return [0, x, 1];
  if (h < 5) return [x, 0, 1];
  return [1, 0, x];
}

export function buildToneLuts(settings: LightroomSettings): {
  r: Float32Array;
  g: Float32Array;
  b: Float32Array;
} {
  const r = new Float32Array(256);
  const g = new Float32Array(256);
  const b = new Float32Array(256);

  const expMult = Math.pow(2, clamp(settings.light.exposure, -5, 5));
  const contrastAmt = clamp(settings.light.contrast, -100, 100) / 100;
  const hiAmt = clamp(settings.light.highlights, -100, 100) / 100;
  const shAmt = clamp(settings.light.shadows, -100, 100) / 100;
  const whAmt = clamp(settings.light.whites, -100, 100) / 100;
  const blAmt = clamp(settings.light.blacks, -100, 100) / 100;
  const dehazeAmt = clamp(settings.effects.dehaze, -100, 100) / 100;

  const rgbCurve = buildCurveLut(settings.curve.rgb);
  const rCurve = buildCurveLut(settings.curve.red);
  const gCurve = buildCurveLut(settings.curve.green);
  const bCurve = buildCurveLut(settings.curve.blue);

  const hiRgb = hslDegToRgb(settings.splitTone.highlightsHue);
  const shRgb = hslDegToRgb(settings.splitTone.shadowsHue);
  const hiSat = clamp(settings.splitTone.highlightsSat, 0, 100) / 100;
  const shSat = clamp(settings.splitTone.shadowsSat, 0, 100) / 100;
  const bal = clamp(settings.splitTone.balance, -100, 100) / 100;
  const pivot = clamp(0.5 - bal * 0.25, 0.2, 0.8);

  const applyTone = (xNorm: number): number => {
    let v = clamp(xNorm * expMult, 0, 1);
    // Soft filmic shoulder when exposure pushes > 1
    if (xNorm * expMult > 1) {
      const over = xNorm * expMult - 1;
      v = 1 - 0.12 * Math.exp(-over);
    }

    // Blacks & Whites
    if (blAmt !== 0) {
      const wBlack = 1 - smoothstep(0, 0.32, v);
      v = clamp(v + blAmt * 0.22 * wBlack, 0, 1);
    }
    if (whAmt !== 0) {
      const wWhite = smoothstep(0.65, 1.0, v);
      v = clamp(v + whAmt * 0.24 * wWhite, 0, 1);
    }

    // Shadows & Highlights
    if (shAmt !== 0) {
      const wShadow = Math.sin(clamp(v / 0.65, 0, 1) * Math.PI);
      v = clamp(v + shAmt * 0.28 * wShadow * (1 - v), 0, 1);
    }
    if (hiAmt !== 0) {
      const wHi = smoothstep(0.35, 1.0, v);
      v = clamp(v + hiAmt * 0.28 * wHi * v, 0, 1);
    }

    // Dehaze (deepens blacks & boosts midtone contrast)
    if (dehazeAmt !== 0) {
      if (dehazeAmt > 0) {
        v = clamp((v - 0.08 * dehazeAmt) / (1 - 0.08 * dehazeAmt), 0, 1);
        v = clamp(Math.pow(v, 1 + 0.22 * dehazeAmt), 0, 1);
      } else {
        v = clamp(v + (-dehazeAmt) * 0.18 * (1 - v), 0, 1);
      }
    }

    // Contrast S-curve
    if (contrastAmt !== 0) {
      const k = contrastAmt * 0.85;
      const centered = v - 0.5;
      v = clamp(0.5 + centered * (1 + k) - k * 0.35 * Math.sin(v * Math.PI * 2) * -1, 0, 1);
    }

    return v;
  };

  for (let i = 0; i < 256; i++) {
    const baseTone = applyTone(i / 255);
    const idxMaster = clamp(Math.round(baseTone * 255), 0, 255);
    const curvedMaster = rgbCurve[idxMaster];

    let rr = rCurve[curvedMaster] / 255;
    let gg = gCurve[curvedMaster] / 255;
    let bb = bCurve[curvedMaster] / 255;

    // Split Toning applied per tone index
    if (hiSat > 0 || shSat > 0) {
      const lum = i / 255;
      const shWeight = (1 - smoothstep(0, pivot + 0.15, lum)) * shSat * 0.36;
      const hiWeight = smoothstep(pivot - 0.15, 1, lum) * hiSat * 0.36;
      rr = clamp(rr * (1 - shWeight - hiWeight) + (shRgb[0] * shWeight + hiRgb[0] * hiWeight), 0, 1);
      gg = clamp(gg * (1 - shWeight - hiWeight) + (shRgb[1] * shWeight + hiRgb[1] * hiWeight), 0, 1);
      bb = clamp(bb * (1 - shWeight - hiWeight) + (shRgb[2] * shWeight + hiRgb[2] * hiWeight), 0, 1);
    }

    r[i] = rr;
    g[i] = gg;
    b[i] = bb;
  }

  return { r, g, b };
}

export function buildColorMatrixValues(settings: LightroomSettings): string {
  const temp = clamp(settings.color.temp, -100, 100) / 100;
  const tint = clamp(settings.color.tint, -100, 100) / 100;
  const sat = clamp(settings.color.saturation, -100, 100) / 100;
  const vib = clamp(settings.color.vibrance, -100, 100) / 100;
  const dehaze = clamp(settings.effects.dehaze, -100, 100) / 100;

  const s = clamp(1 + sat + vib * 0.45 + dehaze * 0.15, 0, 2.6);
  const rw = 0.2126;
  const gw = 0.7152;
  const bw = 0.0722;

  const sr = (1 - s) * rw;
  const sg = (1 - s) * gw;
  const sb = (1 - s) * bw;

  // White balance Temp (warm amber vs cool blue) & Tint (green vs magenta)
  const rGain = 1 + temp * 0.24 + tint * 0.08;
  const gGain = 1 - tint * 0.18 + temp * 0.03;
  const bGain = 1 - temp * 0.24 + tint * 0.08;

  const m = [
    (sr + s) * rGain, sg * rGain, sb * rGain, 0, 0,
    sr * gGain, (sg + s) * gGain, sb * gGain, 0, 0,
    sr * bGain, sg * bGain, (sb + s) * bGain, 0, 0,
    0, 0, 0, 1, 0,
  ];
  return m.map((n) => n.toFixed(4)).join(" ");
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) * 0.5;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s, l];
}

function hue2rgb(p: number, q: number, t: number): number {
  let tt = t;
  if (tt < 0) tt += 1;
  if (tt > 1) tt -= 1;
  if (tt < 1 / 6) return p + (q - p) * 6 * tt;
  if (tt < 1 / 2) return q;
  if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
  return p;
}

function hslToRgb(hDeg: number, s: number, l: number): [number, number, number] {
  const h = (((hDeg % 360) + 360) % 360) / 360;
  if (s <= 0) return [l, l, l];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [hue2rgb(p, q, h + 1 / 3), hue2rgb(p, q, h), hue2rgb(p, q, h - 1 / 3)];
}

/**
 * Real-time Canvas2D pixel processor supporting full Tone LUT, Color Balance,
 * Vibrance, 8-channel selective HSL Color Mixer, Clarity/Texture, and Noise Reduction.
 */
export function processImageDataWithLightroom(
  imgData: ImageData,
  settings: LightroomSettings
): ImageData {
  const { width, height, data } = imgData;
  const len = width * height;
  const luts = buildToneLuts(settings);
  const temp = clamp(settings.color.temp, -100, 100) / 100;
  const tint = clamp(settings.color.tint, -100, 100) / 100;
  const satAmt = clamp(settings.color.saturation, -100, 100) / 100;
  const vibAmt = clamp(settings.color.vibrance, -100, 100) / 100;
  const rGain = 1 + temp * 0.24 + tint * 0.08;
  const gGain = 1 - tint * 0.18 + temp * 0.03;
  const bGain = 1 - temp * 0.24 + tint * 0.08;

  const hasHsl = HSL_BANDS.some((b) => {
    const ch = settings.hsl[b.key];
    return ch.h !== 0 || ch.s !== 0 || ch.l !== 0;
  });

  // 1) Pixel pass: Tone LUT + Temp/Tint + Vibrance/Sat + 8-Channel Selective HSL
  for (let i = 0; i < len; i++) {
    const idx = i * 4;
    if (data[idx + 3] === 0) continue;

    let r = luts.r[data[idx]] * rGain;
    let g = luts.g[data[idx + 1]] * gGain;
    let b = luts.b[data[idx + 2]] * bGain;
    r = clamp(r, 0, 1);
    g = clamp(g, 0, 1);
    b = clamp(b, 0, 1);

    // Vibrance + global saturation
    if (satAmt !== 0 || vibAmt !== 0) {
      const mx = Math.max(r, g, b);
      const mn = Math.min(r, g, b);
      const curSat = mx - mn;
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const adj = 1 + satAmt + vibAmt * (1 - curSat) * 0.9;
      r = clamp(lum + (r - lum) * adj, 0, 1);
      g = clamp(lum + (g - lum) * adj, 0, 1);
      b = clamp(lum + (b - lum) * adj, 0, 1);
    }

    // 8-channel selective HSL Color Mixer
    if (hasHsl) {
      let [h, s, l] = rgbToHsl(r, g, b);
      if (s > 0.02) {
        let dh = 0;
        let ds = 0;
        let dl = 0;
        for (let bi = 0; bi < HSL_BANDS.length; bi++) {
          const band = HSL_BANDS[bi];
          const ch = settings.hsl[band.key];
          if (ch.h === 0 && ch.s === 0 && ch.l === 0) continue;
          let dist = Math.abs(h - band.centerHue);
          if (dist > 180) dist = 360 - dist;
          if (dist < band.width) {
            const w = Math.cos((dist / band.width) * (Math.PI * 0.5));
            const weight = w * w;
            dh += (ch.h / 100) * 32 * weight;
            ds += (ch.s / 100) * weight;
            dl += (ch.l / 100) * 0.35 * weight;
          }
        }
        h = (h + dh + 360) % 360;
        s = clamp(s * (1 + ds), 0, 1);
        l = clamp(l + dl * (0.2 + s * 0.8), 0, 1);
        [r, g, b] = hslToRgb(h, s, l);
      }
    }

    data[idx] = Math.round(r * 255);
    data[idx + 1] = Math.round(g * 255);
    data[idx + 2] = Math.round(b * 255);
  }

  // 2) Fast spatial pass for Clarity / Texture / Luminance NR / Color NR when active
  const clarity = clamp(settings.effects.clarity, -100, 100) / 100;
  const texture = clamp(settings.effects.texture, -100, 100) / 100;
  const nr = clamp(settings.detail.noiseReduction, 0, 100) / 100;
  const cnr = clamp(Math.max(0, settings.detail.colorNr - 25), 0, 75) / 75;

  if (clarity !== 0 || texture !== 0 || nr > 0 || cnr > 0) {
    const src = new Uint8ClampedArray(data);
    const localAmount = clarity * 0.45 + texture * 0.3;
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = (y * width + x) * 4;
        if (src[idx + 3] === 0) continue;
        const up = idx - width * 4;
        const dn = idx + width * 4;
        const lt = idx - 4;
        const rt = idx + 4;

        const avgR = (src[up] + src[dn] + src[lt] + src[rt]) * 0.25;
        const avgG = (src[up + 1] + src[dn + 1] + src[lt + 1] + src[rt + 1]) * 0.25;
        const avgB = (src[up + 2] + src[dn + 2] + src[lt + 2] + src[rt + 2]) * 0.25;

        let rr = src[idx];
        let gg = src[idx + 1];
        let bb = src[idx + 2];

        if (localAmount !== 0) {
          const lum = (rr + gg + bb) / 765;
          const midWeight = 1 - Math.abs(lum - 0.5) * 1.4;
          const boost = localAmount * Math.max(0.2, midWeight);
          rr += (rr - avgR) * boost;
          gg += (gg - avgG) * boost;
          bb += (bb - avgB) * boost;
        }

        if (nr > 0) {
          const blend = nr * 0.55;
          rr = rr * (1 - blend) + avgR * blend;
          gg = gg * (1 - blend) + avgG * blend;
          bb = bb * (1 - blend) + avgB * blend;
        } else if (cnr > 0) {
          const curY = 0.299 * rr + 0.587 * gg + 0.114 * bb;
          const avgY = 0.299 * avgR + 0.587 * avgG + 0.114 * avgB;
          const cBlend = cnr * 0.65;
          rr = curY + (rr - curY) * (1 - cBlend) + (avgR - avgY) * cBlend;
          gg = curY + (gg - curY) * (1 - cBlend) + (avgG - avgY) * cBlend;
          bb = curY + (bb - curY) * (1 - cBlend) + (avgB - avgY) * cBlend;
        }

        data[idx] = clamp(Math.round(rr), 0, 255);
        data[idx + 1] = clamp(Math.round(gg), 0, 255);
        data[idx + 2] = clamp(Math.round(bb), 0, 255);
      }
    }
  }

  return imgData;
}

const SVG_NS = "http://www.w3.org/2000/svg";
const processedCanvasCache = new WeakMap<
  HTMLElement,
  { key: string; origSrc: string; origBg: string; url: string }
>();
const pendingRafMap = new WeakMap<HTMLElement, number>();
let cachedGrainDataUrl: string | null = null;

function getGrainDataUrl(doc: Document): string {
  if (cachedGrainDataUrl) return cachedGrainDataUrl;
  const c = doc.createElement("canvas");
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext("2d");
  if (!ctx) return "";
  const img = ctx.createImageData(96, 96);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 90 + Math.floor(Math.random() * 75);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  cachedGrainDataUrl = c.toDataURL("image/png");
  return cachedGrainDataUrl;
}

function ensureSvgFilterHost(doc: Document): SVGDefsElement {
  let svg = doc.querySelector('svg[data-alif-lr-svg="1"]') as SVGSVGElement | null;
  if (!svg) {
    svg = doc.createElementNS(SVG_NS, "svg") as SVGSVGElement;
    svg.setAttribute("data-alif-lr-svg", "1");
    svg.setAttribute("data-alif-editor-ui", "1");
    svg.setAttribute("aria-hidden", "true");
    svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none;";
    const defs = doc.createElementNS(SVG_NS, "defs") as SVGDefsElement;
    svg.appendChild(defs);
    doc.body.appendChild(svg);
  }
  return svg.querySelector("defs") as SVGDefsElement;
}

function upsertSvgFilter(
  doc: Document,
  filterId: string,
  settings: LightroomSettings,
  includePixelStages: boolean
): void {
  const defs = ensureSvgFilterHost(doc);
  let filterEl = defs.querySelector(`#${filterId}`) as SVGFilterElement | null;
  if (!filterEl) {
    filterEl = doc.createElementNS(SVG_NS, "filter") as SVGFilterElement;
    filterEl.setAttribute("id", filterId);
    filterEl.setAttribute("color-interpolation-filters", "sRGB");
    defs.appendChild(filterEl);
  }
  filterEl.innerHTML = "";

  if (includePixelStages) {
    const luts = buildToneLuts(settings);
    const comp = doc.createElementNS(SVG_NS, "feComponentTransfer");
    const makeFunc = (tag: string, arr: Float32Array) => {
      const fn = doc.createElementNS(SVG_NS, tag);
      fn.setAttribute("type", "table");
      const vals: string[] = [];
      for (let i = 0; i < 256; i += 4) {
        vals.push(arr[i].toFixed(3));
      }
      vals.push(arr[255].toFixed(3));
      fn.setAttribute("tableValues", vals.join(" "));
      return fn;
    };
    comp.appendChild(makeFunc("feFuncR", luts.r));
    comp.appendChild(makeFunc("feFuncG", luts.g));
    comp.appendChild(makeFunc("feFuncB", luts.b));
    filterEl.appendChild(comp);

    const cm = doc.createElementNS(SVG_NS, "feColorMatrix");
    cm.setAttribute("type", "matrix");
    cm.setAttribute("values", buildColorMatrixValues(settings));
    filterEl.appendChild(cm);
  }

  // Sharpening kernel
  const sharp = clamp(settings.detail.sharpening, 0, 150) / 150;
  if (sharp > 0.02) {
    const k = sharp * (0.65 + (settings.detail.sharpDetail / 100) * 0.65);
    const center = (1 + 4 * k).toFixed(3);
    const edge = (-k).toFixed(3);
    const conv = doc.createElementNS(SVG_NS, "feConvolveMatrix");
    conv.setAttribute("order", "3");
    conv.setAttribute("kernelMatrix", `0 ${edge} 0 ${edge} ${center} ${edge} 0 ${edge} 0`);
    conv.setAttribute("preserveAlpha", "true");
    filterEl.appendChild(conv);
  }

  // Soft Blur
  const blurPx = clamp(settings.effects.blur, 0, 40);
  if (blurPx > 0.05) {
    const gBlur = doc.createElementNS(SVG_NS, "feGaussianBlur");
    gBlur.setAttribute("stdDeviation", blurPx.toFixed(2));
    filterEl.appendChild(gBlur);
  }
}

function updateOverlayEffects(
  doc: Document,
  el: HTMLElement,
  settings: LightroomSettings,
  bypass: boolean
): void {
  const isAdjLayer = el.classList.contains("alif-adj-layer");
  const vignette = bypass ? 0 : clamp(settings.effects.vignette, -100, 100);
  const grain = bypass ? 0 : clamp(settings.effects.grain, 0, 100);
  const backdropBlur = bypass ? 0 : clamp(settings.effects.backdropBlur, 0, 40);

  if (isAdjLayer) {
    if (backdropBlur > 0.05 || (!bypass && hasActiveLightroomSettings(settings))) {
      const lrFilterId = el.getAttribute("data-alif-lr-fid");
      const parts: string[] = [];
      if (lrFilterId && hasActiveLightroomSettings(settings)) {
        parts.push(`url(#${lrFilterId})`);
      }
      if (backdropBlur > 0.05) {
        parts.push(`blur(${backdropBlur.toFixed(1)}px)`);
      }
      el.style.backdropFilter = parts.join(" ");
    } else {
      el.style.backdropFilter = "";
    }
  } else if (backdropBlur > 0.05) {
    el.style.backdropFilter = `blur(${backdropBlur.toFixed(1)}px)`;
  } else if (el.style.backdropFilter) {
    el.style.backdropFilter = "";
  }

  // Vignette & Grain overlay inside container or backdrop
  const host =
    el.id === "portrait-bg" || el.id === "scene-canvas"
      ? doc.getElementById("scene-backdrop") || el.parentElement
      : el.tagName.toUpperCase() === "IMG"
      ? el.parentElement
      : el;
  if (!host) return;

  const ownerKey = el.id || el.getAttribute("data-alif-eid") || "lr";
  let vigEl = host.querySelector(`[data-alif-lr-vig="${ownerKey}"]`) as HTMLElement | null;
  if (vignette !== 0) {
    if (!vigEl) {
      vigEl = doc.createElement("div");
      vigEl.setAttribute("data-alif-lr-vig", ownerKey);
      vigEl.setAttribute("data-alif-editor-ui", "1");
      vigEl.style.cssText =
        "position:absolute;inset:0;pointer-events:none;z-index:8;border-radius:inherit;";
      host.appendChild(vigEl);
    }
    const alpha = (Math.abs(vignette) / 100) * 0.85;
    const col = vignette < 0 ? `rgba(0,0,0,${alpha.toFixed(2)})` : `rgba(255,255,255,${alpha.toFixed(2)})`;
    vigEl.style.background = `radial-gradient(ellipse at center, transparent 42%, ${col} 100%)`;
  } else if (vigEl) {
    vigEl.remove();
  }

  let grainEl = host.querySelector(`[data-alif-lr-grain="${ownerKey}"]`) as HTMLElement | null;
  if (grain > 0) {
    if (!grainEl) {
      grainEl = doc.createElement("div");
      grainEl.setAttribute("data-alif-lr-grain", ownerKey);
      grainEl.setAttribute("data-alif-editor-ui", "1");
      grainEl.style.cssText =
        "position:absolute;inset:0;pointer-events:none;z-index:9;mix-blend-mode:overlay;border-radius:inherit;";
      host.appendChild(grainEl);
    }
    grainEl.style.backgroundImage = `url("${getGrainDataUrl(doc)}")`;
    grainEl.style.backgroundRepeat = "repeat";
    grainEl.style.opacity = ((grain / 100) * 0.45).toFixed(2);
  } else if (grainEl) {
    grainEl.remove();
  }
}

function scheduleCanvasPixelGrading(
  doc: Document,
  el: HTMLElement,
  settings: LightroomSettings,
  filterId: string
): void {
  const prevRaf = pendingRafMap.get(el);
  if (prevRaf) cancelAnimationFrame(prevRaf);

  const raf = requestAnimationFrame(() => {
    pendingRafMap.delete(el);
    const isImg = el.tagName.toUpperCase() === "IMG";
    const cached = processedCanvasCache.get(el);
    const origSrc = cached?.origSrc || (isImg ? (el as HTMLImageElement).currentSrc || el.getAttribute("src") || "" : "");
    const bgMatch = /url\(["']?([^"')]+)["']?\)/.exec(el.style.backgroundImage || "");
    const origBg = cached?.origBg || (bgMatch ? bgMatch[1] : "");
    const sourceUrl = isImg ? origSrc : origBg;

    if (!sourceUrl) return;
    const key = serializeLightroomJson(settings);
    if (cached && cached.key === key) return;

    const loader = new Image();
    loader.crossOrigin = "anonymous";
    loader.onload = () => {
      try {
        const maxDim = 960;
        const scale = Math.min(1, maxDim / Math.max(loader.naturalWidth || 1, loader.naturalHeight || 1));
        const w = Math.max(1, Math.round((loader.naturalWidth || 1) * scale));
        const h = Math.max(1, Math.round((loader.naturalHeight || 1) * scale));
        const canvas = doc.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(loader, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        processImageDataWithLightroom(imgData, settings);
        ctx.putImageData(imgData, 0, 0);
        const outUrl = canvas.toDataURL("image/png");
        processedCanvasCache.set(el, { key, origSrc, origBg, url: outUrl });
        if (isImg) {
          (el as HTMLImageElement).src = outUrl;
        } else {
          el.style.backgroundImage = `url("${outUrl}")`;
        }
        // Only sharpening/blur remain in SVG filter when pixel pipeline handled tone/color
        upsertSvgFilter(doc, filterId, settings, false);
        el.style.filter =
          settings.detail.sharpening > 0 || settings.effects.blur > 0
            ? `url(#${filterId})`
            : "";
      } catch {
        // Cross-origin fallback: use full SVG filter pipeline cleanly
        upsertSvgFilter(doc, filterId, settings, true);
        el.style.filter = `url(#${filterId})`;
      }
    };
    loader.src = sourceUrl;
  });
  pendingRafMap.set(el, raf);
}

function restoreOriginalSourceIfNeeded(el: HTMLElement): void {
  const cached = processedCanvasCache.get(el);
  if (!cached) return;
  if (el.tagName.toUpperCase() === "IMG" && cached.origSrc) {
    (el as HTMLImageElement).src = cached.origSrc;
  } else if (cached.origBg) {
    el.style.backgroundImage = `url("${cached.origBg}")`;
  }
  processedCanvasCache.delete(el);
}

let lrFilterSeq = 0;

export function applyLightroomToDomElement(
  doc: Document,
  el: HTMLElement,
  settings: LightroomSettings,
  bypass = false
): void {
  let fid = el.getAttribute("data-alif-lr-fid");
  if (!fid) {
    lrFilterSeq += 1;
    fid = `alif-lr-f${lrFilterSeq}`;
    el.setAttribute("data-alif-lr-fid", fid);
  }

  if (bypass || !hasActiveLightroomSettings(settings)) {
    restoreOriginalSourceIfNeeded(el);
    el.style.filter = "";
    updateOverlayEffects(doc, el, settings, true);
    return;
  }

  const isImg = el.tagName.toUpperCase() === "IMG";
  const hasBgImg = Boolean(el.style.backgroundImage && el.style.backgroundImage !== "none");
  const needsPixelPipeline = (isImg || hasBgImg) && hasPixelOnlyGrading(settings);

  if (el.classList.contains("alif-adj-layer")) {
    upsertSvgFilter(doc, fid, settings, true);
    updateOverlayEffects(doc, el, settings, false);
    return;
  }

  if (needsPixelPipeline) {
    scheduleCanvasPixelGrading(doc, el, settings, fid);
  } else {
    restoreOriginalSourceIfNeeded(el);
    upsertSvgFilter(doc, fid, settings, true);
    el.style.filter = `url(#${fid})`;
  }

  updateOverlayEffects(doc, el, settings, false);
}

export function applyLightroomToDocument(doc: Document, bypass = false): void {
  const targets = doc.querySelectorAll("[data-alif-lr], .alif-adj-layer");
  targets.forEach((node) => {
    const el = node as HTMLElement;
    const raw = el.getAttribute("data-alif-lr");
    const settings = parseLightroomJson(raw);
    applyLightroomToDomElement(doc, el, settings, bypass);
  });

  // Apply sky canvas configs persisted on #scene-backdrop
  const backdrop = doc.getElementById("scene-backdrop");
  if (backdrop) {
    const birdsRaw = backdrop.getAttribute("data-alif-lr-birds");
    const birdsEl = doc.getElementById("birds-canvas");
    if (birdsRaw && birdsEl) {
      applyLightroomToDomElement(doc, birdsEl, parseLightroomJson(birdsRaw), bypass);
    }
    const cloudsRaw = backdrop.getAttribute("data-alif-lr-clouds");
    const cloudsEl = doc.getElementById("clouds-canvas");
    if (cloudsRaw && cloudsEl) {
      applyLightroomToDomElement(doc, cloudsEl, parseLightroomJson(cloudsRaw), bypass);
    }
  }
}
