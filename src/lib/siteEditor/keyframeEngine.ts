export type KeyframeEasingId =
  | "linear"
  | "ease-in"
  | "ease-out"
  | "ease-in-out"
  | "power1"
  | "power2"
  | "power3"
  | "power4"
  | "back"
  | "elastic"
  | "bounce"
  | "circ"
  | "expo"
  | "sine"
  | "spring"
  | "steps"
  | "custom-bezier";

export type KeyframeTrigger = "load" | "scroll" | "scroll-scrub" | "hover" | "click";

export type ClipPathPresetId =
  | "none"
  | "inset-half"
  | "inset-full"
  | "circle-small"
  | "circle-full"
  | "diamond"
  | "hexagon"
  | "star"
  | "diagonal";

export interface KeyframeProps {
  x?: number; // px
  y?: number; // px
  scale?: number; // 0.1 - 3.0
  rotate?: number; // -360 - 360 deg
  opacity?: number; // 0 - 1
  width?: number; // px (0 = auto)
  height?: number; // px (0 = auto)
  skewX?: number; // -45 - 45 deg
  skewY?: number; // -45 - 45 deg
  blur?: number; // 0 - 40 px
  color?: string; // hex
  borderRadius?: number; // 0 - 120 px
  transformOrigin?: string; // e.g. "50% 50%"
  clipPath?: ClipPathPresetId | string;
  intensity?: number; // 0 - 2
}

export type KeyframePropertyKey = keyof KeyframeProps;

export interface KeyframePoint {
  id: string;
  timePct: number; // 0..100
  easing: KeyframeEasingId;
  bezier?: [number, number, number, number];
  stepsCount?: number;
  props: KeyframeProps;
}

export interface KeyframeTimelineConfig {
  version: 1;
  duration: number; // seconds 0.1..10
  speed: number; // 0.25..3
  loop: boolean;
  yoyo: boolean;
  trigger: KeyframeTrigger;
  pinElement?: boolean;
  stagger?: number; // seconds 0..1
  keyframes: KeyframePoint[];
}

export const KEYFRAME_EASING_LIBRARY: {
  id: KeyframeEasingId;
  label: string;
  bezier?: [number, number, number, number];
  css: string;
}[] = [
  { id: "linear", label: "Linear", bezier: [0, 0, 1, 1], css: "linear" },
  { id: "ease-in", label: "Ease In", bezier: [0.42, 0, 1, 1], css: "cubic-bezier(0.42, 0, 1, 1)" },
  { id: "ease-out", label: "Ease Out", bezier: [0, 0, 0.58, 1], css: "cubic-bezier(0, 0, 0.58, 1)" },
  { id: "ease-in-out", label: "Ease In-Out", bezier: [0.42, 0, 0.58, 1], css: "cubic-bezier(0.42, 0, 0.58, 1)" },
  { id: "power1", label: "Power1 Out", bezier: [0.25, 0.46, 0.45, 0.94], css: "cubic-bezier(0.25, 0.46, 0.45, 0.94)" },
  { id: "power2", label: "Power2 Out", bezier: [0.215, 0.61, 0.355, 1], css: "cubic-bezier(0.215, 0.61, 0.355, 1)" },
  { id: "power3", label: "Power3 Out", bezier: [0.165, 0.84, 0.44, 1], css: "cubic-bezier(0.165, 0.84, 0.44, 1)" },
  { id: "power4", label: "Power4 Out", bezier: [0.16, 1, 0.3, 1], css: "cubic-bezier(0.16, 1, 0.3, 1)" },
  { id: "back", label: "Back Overshoot", bezier: [0.34, 1.56, 0.64, 1], css: "cubic-bezier(0.34, 1.56, 0.64, 1)" },
  { id: "elastic", label: "Elastic", css: "cubic-bezier(0.34, 1.56, 0.64, 1)" },
  { id: "bounce", label: "Bounce", css: "cubic-bezier(0.25, 1.85, 0.5, 0.92)" },
  { id: "circ", label: "Circ Out", bezier: [0.075, 0.82, 0.165, 1], css: "cubic-bezier(0.075, 0.82, 0.165, 1)" },
  { id: "expo", label: "Expo Out", bezier: [0.19, 1, 0.22, 1], css: "cubic-bezier(0.19, 1, 0.22, 1)" },
  { id: "sine", label: "Sine In-Out", bezier: [0.445, 0.05, 0.55, 0.95], css: "cubic-bezier(0.445, 0.05, 0.55, 0.95)" },
  { id: "spring", label: "Spring Physics", css: "cubic-bezier(0.28, 1.48, 0.45, 1)" },
  { id: "steps", label: "Steps (6)", css: "steps(6, end)" },
  { id: "custom-bezier", label: "Custom Bézier", bezier: [0.22, 1, 0.36, 1], css: "cubic-bezier(0.22, 1, 0.36, 1)" },
];

export const CLIP_PATH_PRESETS: { id: ClipPathPresetId; label: string; css: string }[] = [
  { id: "none", label: "None (Full)", css: "none" },
  { id: "inset-half", label: "Inset 25%", css: "inset(25% 25% 25% 25%)" },
  { id: "inset-full", label: "Inset Closed", css: "inset(50% 50% 50% 50%)" },
  { id: "circle-small", label: "Circle 12%", css: "circle(12% at 50% 50%)" },
  { id: "circle-full", label: "Circle 100%", css: "circle(100% at 50% 50%)" },
  { id: "diamond", label: "Diamond", css: "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)" },
  { id: "hexagon", label: "Hexagon", css: "polygon(25% 5%, 75% 5%, 100% 50%, 75% 95%, 25% 95%, 0% 50%)" },
  { id: "star", label: "Starburst", css: "polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)" },
  { id: "diagonal", label: "Diagonal Slash", css: "polygon(0% 0%, 100% 0%, 75% 100%, 0% 100%)" },
];

export const TRANSFORM_ORIGIN_PRESETS = [
  "50% 50%",
  "0% 0%",
  "50% 0%",
  "100% 0%",
  "0% 50%",
  "100% 50%",
  "0% 100%",
  "50% 100%",
  "100% 100%",
];

export const KEYFRAME_PROPERTY_META: {
  key: KeyframePropertyKey;
  label: string;
  shortLabel: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number | string;
}[] = [
  { key: "x", label: "Position X", shortLabel: "Pos X", unit: "px", min: -300, max: 300, step: 1, defaultValue: 0 },
  { key: "y", label: "Position Y", shortLabel: "Pos Y", unit: "px", min: -300, max: 300, step: 1, defaultValue: 0 },
  { key: "scale", label: "Scale", shortLabel: "Scale", unit: "x", min: 0.1, max: 3, step: 0.05, defaultValue: 1 },
  { key: "rotate", label: "Rotation", shortLabel: "Rot", unit: "°", min: -360, max: 360, step: 1, defaultValue: 0 },
  { key: "opacity", label: "Opacity", shortLabel: "Opac", unit: "", min: 0, max: 1, step: 0.02, defaultValue: 1 },
  { key: "width", label: "Width", shortLabel: "Width", unit: "px", min: 0, max: 900, step: 2, defaultValue: 0 },
  { key: "height", label: "Height", shortLabel: "Height", unit: "px", min: 0, max: 900, step: 2, defaultValue: 0 },
  { key: "skewX", label: "Skew X", shortLabel: "SkewX", unit: "°", min: -45, max: 45, step: 1, defaultValue: 0 },
  { key: "skewY", label: "Skew Y", shortLabel: "SkewY", unit: "°", min: -45, max: 45, step: 1, defaultValue: 0 },
  { key: "blur", label: "Blur", shortLabel: "Blur", unit: "px", min: 0, max: 40, step: 0.5, defaultValue: 0 },
  { key: "borderRadius", label: "Radius", shortLabel: "Rad", unit: "px", min: 0, max: 120, step: 1, defaultValue: 0 },
  { key: "intensity", label: "FX Intensity", shortLabel: "FX", unit: "", min: 0, max: 2, step: 0.05, defaultValue: 1 },
];

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Evaluates a CSS cubic-bezier(x1, y1, x2, y2) curve at normalized time x in [0, 1].
 */
export function evaluateCubicBezier(
  x: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleDX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;

  let t = x;
  for (let i = 0; i < 6; i++) {
    const err = sampleX(t) - x;
    if (Math.abs(err) < 1e-5) return sampleY(t);
    const dx = sampleDX(t);
    if (Math.abs(dx) < 1e-5) break;
    t -= err / dx;
  }
  let lo = 0;
  let hi = 1;
  t = clamp(t, 0, 1);
  for (let i = 0; i < 12; i++) {
    const sx = sampleX(t);
    if (Math.abs(sx - x) < 1e-5) break;
    if (x > sx) lo = t;
    else hi = t;
    t = (lo + hi) * 0.5;
  }
  return sampleY(t);
}

export function evaluateEasing(
  easing: KeyframeEasingId | string | undefined,
  rawT: number,
  bezier?: [number, number, number, number],
  stepsCount = 6
): number {
  const t = clamp(rawT, 0, 1);
  if (t === 0 || t === 1) return t;
  switch (easing) {
    case "linear":
      return t;
    case "ease-in":
      return evaluateCubicBezier(t, 0.42, 0, 1, 1);
    case "ease-out":
      return evaluateCubicBezier(t, 0, 0, 0.58, 1);
    case "ease-in-out":
      return evaluateCubicBezier(t, 0.42, 0, 0.58, 1);
    case "power1":
      return 1 - Math.pow(1 - t, 1.6);
    case "power2":
      return 1 - Math.pow(1 - t, 2);
    case "power3":
      return 1 - Math.pow(1 - t, 3);
    case "power4":
      return 1 - Math.pow(1 - t, 4);
    case "sine":
      return -(Math.cos(Math.PI * t) - 1) / 2;
    case "circ":
      return Math.sqrt(1 - Math.pow(t - 1, 2));
    case "expo":
      return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
    case "back": {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    }
    case "elastic": {
      const c4 = (2 * Math.PI) / 3;
      return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
    }
    case "bounce": {
      const n1 = 7.5625;
      const d1 = 2.75;
      let u = t;
      if (u < 1 / d1) return n1 * u * u;
      if (u < 2 / d1) return n1 * (u -= 1.5 / d1) * u + 0.75;
      if (u < 2.5 / d1) return n1 * (u -= 2.25 / d1) * u + 0.9375;
      return n1 * (u -= 2.625 / d1) * u + 0.984375;
    }
    case "spring": {
      const decay = Math.exp(-6.2 * t);
      return 1 - decay * Math.cos(t * 13.5);
    }
    case "steps": {
      const count = Math.max(2, Math.round(stepsCount));
      return Math.floor(t * count) / count;
    }
    case "custom-bezier": {
      const [x1, y1, x2, y2] = bezier ?? [0.22, 1, 0.36, 1];
      return evaluateCubicBezier(t, x1, y1, x2, y2);
    }
    default: {
      if (bezier) {
        return evaluateCubicBezier(t, bezier[0], bezier[1], bezier[2], bezier[3]);
      }
      return evaluateCubicBezier(t, 0.22, 1, 0.36, 1);
    }
  }
}

export function resolveKeyframeEasingCss(
  easing: KeyframeEasingId,
  bezier?: [number, number, number, number]
): string {
  if (easing === "custom-bezier" && bezier) {
    return `cubic-bezier(${bezier.map((n) => Number(n.toFixed(2))).join(", ")})`;
  }
  return KEYFRAME_EASING_LIBRARY.find((e) => e.id === easing)?.css || "cubic-bezier(0.22, 1, 0.36, 1)";
}

export function createDefaultKeyframeTimeline(): KeyframeTimelineConfig {
  return {
    version: 1,
    duration: 1.6,
    speed: 1,
    loop: false,
    yoyo: false,
    trigger: "load",
    pinElement: false,
    stagger: 0,
    keyframes: [
      {
        id: "kf-start",
        timePct: 0,
        easing: "power3",
        bezier: [0.22, 1, 0.36, 1],
        props: { x: 0, y: 28, scale: 0.9, rotate: 0, opacity: 0, blur: 6 },
      },
      {
        id: "kf-end",
        timePct: 100,
        easing: "ease-out",
        bezier: [0.22, 1, 0.36, 1],
        props: { x: 0, y: 0, scale: 1, rotate: 0, opacity: 1, blur: 0 },
      },
    ],
  };
}

export function parseKeyframeTimeline(raw: string | undefined | null): KeyframeTimelineConfig | null {
  if (!raw || !raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.keyframes)) return null;
    const sorted = [...parsed.keyframes]
      .filter((k) => k && typeof k.timePct === "number")
      .sort((a, b) => a.timePct - b.timePct);
    return {
      version: 1,
      duration: clamp(Number(parsed.duration) || 1.5, 0.1, 10),
      speed: clamp(Number(parsed.speed) || 1, 0.25, 3),
      loop: Boolean(parsed.loop),
      yoyo: Boolean(parsed.yoyo),
      trigger: (parsed.trigger as KeyframeTrigger) || "load",
      pinElement: Boolean(parsed.pinElement),
      stagger: clamp(Number(parsed.stagger) || 0, 0, 1),
      keyframes: sorted.map((k, idx) => ({
        id: String(k.id || `kf-${idx}-${Math.round(k.timePct)}`),
        timePct: clamp(Number(k.timePct), 0, 100),
        easing: (k.easing as KeyframeEasingId) || "ease-out",
        bezier: Array.isArray(k.bezier) && k.bezier.length === 4
          ? (k.bezier.map(Number) as [number, number, number, number])
          : undefined,
        stepsCount: typeof k.stepsCount === "number" ? k.stepsCount : undefined,
        props: (k.props && typeof k.props === "object" ? k.props : {}) as KeyframeProps,
      })),
    };
  } catch {
    return null;
  }
}

export function serializeKeyframeTimeline(cfg: KeyframeTimelineConfig | null): string {
  if (!cfg || cfg.keyframes.length === 0) return "";
  const sorted = [...cfg.keyframes].sort((a, b) => a.timePct - b.timePct);
  return JSON.stringify({
    ...cfg,
    keyframes: sorted,
  });
}

function parseHexToRgb(hex: string): [number, number, number] | null {
  const c = hex.trim();
  if (!c.startsWith("#")) return null;
  if (c.length === 4) {
    return [
      parseInt(c[1] + c[1], 16),
      parseInt(c[2] + c[2], 16),
      parseInt(c[3] + c[3], 16),
    ];
  }
  if (c.length >= 7) {
    return [
      parseInt(c.slice(1, 3), 16),
      parseInt(c.slice(3, 5), 16),
      parseInt(c.slice(5, 7), 16),
    ];
  }
  return null;
}

function lerpColor(a: string, b: string, t: number): string {
  const ca = parseHexToRgb(a);
  const cb = parseHexToRgb(b);
  if (!ca || !cb) return t < 0.5 ? a : b;
  const r = Math.round(ca[0] + (cb[0] - ca[0]) * t);
  const g = Math.round(ca[1] + (cb[1] - ca[1]) * t);
  const bl = Math.round(ca[2] + (cb[2] - ca[2]) * t);
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${bl.toString(16).padStart(2, "0")}`;
}

export function resolveClipPathCss(val: string | undefined): string {
  if (!val || val === "none") return "";
  const preset = CLIP_PATH_PRESETS.find((p) => p.id === val);
  return preset ? preset.css : val;
}

/**
 * Evaluates interpolated KeyframeProps at normalized progress [0..1].
 */
export function evaluateTimelineAtProgress(
  cfg: KeyframeTimelineConfig,
  progress01: number
): KeyframeProps {
  const kfs = [...cfg.keyframes].sort((a, b) => a.timePct - b.timePct);
  if (kfs.length === 0) return {};
  const pct = clamp(progress01, 0, 1) * 100;

  // Gather all keys present across any keyframe
  const allKeys = new Set<KeyframePropertyKey>();
  kfs.forEach((kf) => {
    (Object.keys(kf.props) as KeyframePropertyKey[]).forEach((k) => {
      if (kf.props[k] !== undefined) allKeys.add(k);
    });
  });

  const out: KeyframeProps = {};
  allKeys.forEach((propKey) => {
    const relevant = kfs.filter((k) => k.props[propKey] !== undefined);
    if (relevant.length === 0) return;
    if (pct <= relevant[0].timePct) {
      (out as Record<string, unknown>)[propKey] = relevant[0].props[propKey];
      return;
    }
    if (pct >= relevant[relevant.length - 1].timePct) {
      (out as Record<string, unknown>)[propKey] = relevant[relevant.length - 1].props[propKey];
      return;
    }
    let prev = relevant[0];
    let next = relevant[relevant.length - 1];
    for (let i = 0; i < relevant.length - 1; i++) {
      if (pct >= relevant[i].timePct && pct <= relevant[i + 1].timePct) {
        prev = relevant[i];
        next = relevant[i + 1];
        break;
      }
    }
    const span = Math.max(0.0001, next.timePct - prev.timePct);
    const localT = clamp((pct - prev.timePct) / span, 0, 1);
    const easedT = evaluateEasing(prev.easing, localT, prev.bezier, prev.stepsCount);

    const v0 = prev.props[propKey];
    const v1 = next.props[propKey];
    if (typeof v0 === "number" && typeof v1 === "number") {
      (out as Record<string, unknown>)[propKey] = Number((v0 + (v1 - v0) * easedT).toFixed(3));
    } else if (propKey === "color" && typeof v0 === "string" && typeof v1 === "string") {
      out.color = lerpColor(v0, v1, easedT);
    } else {
      (out as Record<string, unknown>)[propKey] = easedT < 0.5 ? v0 : v1;
    }
  });

  return out;
}

export function applyInterpolatedFrameToDom(
  el: HTMLElement,
  cfg: KeyframeTimelineConfig,
  progress01: number
): void {
  const props = evaluateTimelineAtProgress(cfg, progress01);
  const transforms: string[] = [];
  if (props.x !== undefined || props.y !== undefined) {
    transforms.push(`translate3d(${(props.x ?? 0).toFixed(1)}px, ${(props.y ?? 0).toFixed(1)}px, 0)`);
  }
  if (props.scale !== undefined) {
    transforms.push(`scale(${props.scale.toFixed(3)})`);
  }
  if (props.rotate !== undefined) {
    transforms.push(`rotate(${props.rotate.toFixed(1)}deg)`);
  }
  if (props.skewX !== undefined || props.skewY !== undefined) {
    transforms.push(`skew(${(props.skewX ?? 0).toFixed(1)}deg, ${(props.skewY ?? 0).toFixed(1)}deg)`);
  }

  if (transforms.length > 0) {
    el.style.transform = transforms.join(" ");
  }
  if (props.transformOrigin) {
    el.style.transformOrigin = props.transformOrigin;
  }
  if (props.opacity !== undefined) {
    el.style.opacity = String(clamp(props.opacity, 0, 1));
  }
  if (props.blur !== undefined) {
    el.style.filter = props.blur > 0.05 ? `blur(${props.blur.toFixed(1)}px)` : "";
  }
  if (props.width !== undefined && props.width > 0) {
    el.style.width = `${Math.round(props.width)}px`;
  }
  if (props.height !== undefined && props.height > 0) {
    el.style.height = `${Math.round(props.height)}px`;
  }
  if (props.color) {
    el.style.color = props.color;
  }
  if (props.borderRadius !== undefined) {
    el.style.borderRadius = `${Math.round(props.borderRadius)}px`;
  }
  if (props.clipPath !== undefined) {
    el.style.clipPath = resolveClipPathCss(props.clipPath);
  }
  if (props.intensity !== undefined) {
    el.style.setProperty("--alif-fx-intensity", String(props.intensity));
  }
}

const activeRafByEl = new WeakMap<HTMLElement, number>();

export function stopKeyframeTimelineOnDom(el: HTMLElement): void {
  const raf = activeRafByEl.get(el);
  if (raf) {
    cancelAnimationFrame(raf);
    activeRafByEl.delete(el);
  }
}

export function playKeyframeTimelineOnDom(
  el: HTMLElement,
  cfg: KeyframeTimelineConfig,
  onProgress?: (pct: number) => void,
  onFinish?: () => void
): void {
  stopKeyframeTimelineOnDom(el);
  const totalMs = Math.max(80, (cfg.duration / Math.max(0.25, cfg.speed || 1)) * 1000);
  const startTs = performance.now();

  const step = (now: number) => {
    const elapsed = now - startTs;
    const rawCycles = elapsed / totalMs;
    if (!cfg.loop && rawCycles >= 1) {
      applyInterpolatedFrameToDom(el, cfg, cfg.yoyo ? 0 : 1);
      onProgress?.(cfg.yoyo ? 0 : 100);
      activeRafByEl.delete(el);
      onFinish?.();
      return;
    }
    const cycleIdx = Math.floor(rawCycles);
    let u = rawCycles - cycleIdx;
    if (cfg.yoyo && cycleIdx % 2 === 1) {
      u = 1 - u;
    }
    if (!cfg.loop && cfg.yoyo) {
      // Single forward + back cycle
      const half = elapsed / totalMs;
      if (half >= 2) {
        applyInterpolatedFrameToDom(el, cfg, 0);
        onProgress?.(0);
        activeRafByEl.delete(el);
        onFinish?.();
        return;
      }
      u = half <= 1 ? half : 2 - half;
    }
    applyInterpolatedFrameToDom(el, cfg, u);
    onProgress?.(Math.round(u * 100));
    const nextRaf = requestAnimationFrame(step);
    activeRafByEl.set(el, nextRaf);
  };

  const firstRaf = requestAnimationFrame(step);
  activeRafByEl.set(el, firstRaf);
}

export function generateCodeExports(opts: {
  elementTag?: string;
  animRaw?: string;
  kfRaw?: string;
  pathRaw?: string;
  fxRaw?: string;
}): { css: string; js: string; gsap: string } {
  const tag = (opts.elementTag || "div").toLowerCase();
  const kf = parseKeyframeTimeline(opts.kfRaw);
  let anim: Record<string, unknown> | null = null;
  try {
    if (opts.animRaw) anim = JSON.parse(opts.animRaw);
  } catch {
    anim = null;
  }

  if (kf && kf.keyframes.length > 0) {
    const sorted = [...kf.keyframes].sort((a, b) => a.timePct - b.timePct);
    const dur = (kf.duration / Math.max(0.25, kf.speed || 1)).toFixed(2);
    const iter = kf.loop ? "infinite" : "1";
    const dir = kf.yoyo ? "alternate" : "normal";
    const firstEase = resolveKeyframeEasingCss(sorted[0].easing, sorted[0].bezier);

    const cssBlocks = sorted
      .map((point) => {
        const p = point.props;
        const lines: string[] = [];
        const tParts: string[] = [];
        if (p.x !== undefined || p.y !== undefined) {
          tParts.push(`translate3d(${p.x ?? 0}px, ${p.y ?? 0}px, 0)`);
        }
        if (p.scale !== undefined) tParts.push(`scale(${p.scale})`);
        if (p.rotate !== undefined) tParts.push(`rotate(${p.rotate}deg)`);
        if (p.skewX !== undefined || p.skewY !== undefined) {
          tParts.push(`skew(${p.skewX ?? 0}deg, ${p.skewY ?? 0}deg)`);
        }
        if (tParts.length) lines.push(`    transform: ${tParts.join(" ")};`);
        if (p.opacity !== undefined) lines.push(`    opacity: ${p.opacity};`);
        if (p.blur !== undefined) lines.push(`    filter: blur(${p.blur}px);`);
        if (p.borderRadius !== undefined) lines.push(`    border-radius: ${p.borderRadius}px;`);
        if (p.color) lines.push(`    color: ${p.color};`);
        if (p.clipPath && p.clipPath !== "none") {
          lines.push(`    clip-path: ${resolveClipPathCss(p.clipPath)};`);
        }
        return `  ${Math.round(point.timePct)}% {\n${lines.join("\n")}\n  }`;
      })
      .join("\n");

    const css = `@keyframes alifCustomTimeline {\n${cssBlocks}\n}\n\n.target-${tag} {\n  animation: alifCustomTimeline ${dur}s ${firstEase} 0s ${iter} ${dir} both;\n}`;

    const waapiFrames = sorted.map((pt) => {
      const frame: Record<string, string | number> = { offset: Number((pt.timePct / 100).toFixed(3)) };
      const p = pt.props;
      const tParts: string[] = [];
      if (p.x !== undefined || p.y !== undefined) tParts.push(`translate3d(${p.x ?? 0}px, ${p.y ?? 0}px, 0)`);
      if (p.scale !== undefined) tParts.push(`scale(${p.scale})`);
      if (p.rotate !== undefined) tParts.push(`rotate(${p.rotate}deg)`);
      if (tParts.length) frame.transform = tParts.join(" ");
      if (p.opacity !== undefined) frame.opacity = p.opacity;
      if (p.blur !== undefined) frame.filter = `blur(${p.blur}px)`;
      if (p.borderRadius !== undefined) frame.borderRadius = `${p.borderRadius}px`;
      if (p.color) frame.color = p.color;
      frame.easing = resolveKeyframeEasingCss(pt.easing, pt.bezier);
      return frame;
    });

    const js = `const el = document.querySelector("${tag}");\nel.animate(\n  ${JSON.stringify(waapiFrames, null, 2)},\n  {\n    duration: ${Math.round(Number(dur) * 1000)},\n    iterations: ${kf.loop ? "Infinity" : 1},\n    direction: "${dir}",\n    fill: "both"\n  }\n);`;

    const gsapSteps = sorted
      .map((pt, idx) => {
        const prevPct = idx === 0 ? 0 : sorted[idx - 1].timePct;
        const segDur = Math.max(0.05, ((pt.timePct - prevPct) / 100) * Number(dur)).toFixed(2);
        const vars: Record<string, unknown> = { duration: Number(segDur), ease: pt.easing };
        if (pt.props.x !== undefined) vars.x = pt.props.x;
        if (pt.props.y !== undefined) vars.y = pt.props.y;
        if (pt.props.scale !== undefined) vars.scale = pt.props.scale;
        if (pt.props.rotate !== undefined) vars.rotation = pt.props.rotate;
        if (pt.props.opacity !== undefined) vars.opacity = pt.props.opacity;
        if (pt.props.borderRadius !== undefined) vars.borderRadius = pt.props.borderRadius;
        if (idx === 0) {
          return `tl.set(target, ${JSON.stringify(vars)});`;
        }
        return `tl.to(target, ${JSON.stringify(vars)});`;
      })
      .join("\n");

    const gsap = `const target = document.querySelector("${tag}");\nconst tl = gsap.timeline({ repeat: ${kf.loop ? -1 : 0}, yoyo: ${kf.yoyo} });\n${gsapSteps}`;

    return { css, js, gsap };
  }

  const animId = String(anim?.id || "fade-in-up");
  const dur = Number(anim?.duration || 0.75).toFixed(2);
  const delay = Number(anim?.delay || 0).toFixed(2);
  const ease = String(anim?.easing || "ease-out");
  const css = `.alif-anim--${animId} {\n  --alif-dur: ${dur}s;\n  --alif-delay: ${delay}s;\n  --alif-ease: ${ease};\n  animation: alif_${animId.replace(/-/g, "_")} ${dur}s ${ease} ${delay}s both;\n}`;
  const js = `// Apply Alif animation attribute\nconst el = document.querySelector("${tag}");\nel.setAttribute("data-alif-anim", ${JSON.stringify(JSON.stringify(anim || { id: animId, duration: Number(dur), delay: Number(delay), trigger: "load", easing: ease }))});\nif (window.AlifAnimRuntime) window.AlifAnimRuntime.init();`;
  const gsap = `gsap.from("${tag}", {\n  y: 28,\n  opacity: 0,\n  duration: ${dur},\n  delay: ${delay},\n  ease: "${ease}"\n});`;

  return { css, js, gsap };
}
