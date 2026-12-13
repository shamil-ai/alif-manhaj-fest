export type MotionPathPresetId =
  | "straight-line"
  | "curved-arc"
  | "circular-loop"
  | "ellipse"
  | "spiral-in-out"
  | "figure-eight"
  | "sine-wave"
  | "orbit-3d"
  | "multi-bezier"
  | "custom-svg";

export interface MotionPathConfig {
  id: MotionPathPresetId;
  duration: number; // 0.3..12s
  speed: number; // 0.25..3
  scale: number; // 0.3..2.5
  loop: boolean;
  yoyo: boolean;
  autoOrient: boolean;
  textAlongPath: boolean;
  customSvgPath?: string;
  trigger: "load" | "scroll" | "scroll-scrub" | "hover";
}

export interface MotionPathPresetMeta {
  id: MotionPathPresetId;
  name: string;
  description: string;
  defaultPathD: string;
  svgPreview: string;
}

export const MOTION_PATH_PRESETS: MotionPathPresetMeta[] = [
  {
    id: "straight-line",
    name: "Straight Line",
    description: "Precision linear diagonal glide",
    defaultPathD: "M -90 30 L 90 -30",
    svgPreview: `<svg viewBox="0 0 64 44" width="64" height="44" xmlns="http://www.w3.org/2000/svg" fill="none"><line x1="10" y1="34" x2="54" y2="10" stroke="#38BDF8" stroke-width="2" stroke-dasharray="3 2"/><circle cx="10" cy="34" r="3" fill="#64748B"/><circle cx="54" cy="10" r="4" fill="#22D3EE"/></svg>`,
  },
  {
    id: "curved-arc",
    name: "Curved Arc",
    description: "Graceful parabolic Bézier arc",
    defaultPathD: "M -100 30 Q 0 -70 100 30",
    svgPreview: `<svg viewBox="0 0 64 44" width="64" height="44" xmlns="http://www.w3.org/2000/svg" fill="none"><path d="M10 34 Q32 4 54 34" stroke="#38BDF8" stroke-width="2" stroke-dasharray="3 2"/><circle cx="32" cy="19" r="4" fill="#22D3EE"/></svg>`,
  },
  {
    id: "circular-loop",
    name: "Circular Loop",
    description: "Continuous 360° circular ring",
    defaultPathD: "M 60 0 A 60 60 0 1 1 -60 0 A 60 60 0 1 1 60 0",
    svgPreview: `<svg viewBox="0 0 64 44" width="64" height="44" xmlns="http://www.w3.org/2000/svg" fill="none"><circle cx="32" cy="22" r="14" stroke="#38BDF8" stroke-width="1.8" stroke-dasharray="3 2"/><circle cx="46" cy="22" r="4" fill="#22D3EE"/></svg>`,
  },
  {
    id: "ellipse",
    name: "Ellipse Orbit",
    description: "Wide horizontal planetary ellipse",
    defaultPathD: "M 95 0 A 95 44 0 1 1 -95 0 A 95 44 0 1 1 95 0",
    svgPreview: `<svg viewBox="0 0 64 44" width="64" height="44" xmlns="http://www.w3.org/2000/svg" fill="none"><ellipse cx="32" cy="22" rx="22" ry="10" stroke="#A78BFA" stroke-width="1.8" stroke-dasharray="3 2"/><circle cx="50" cy="17" r="3.8" fill="#22D3EE"/></svg>`,
  },
  {
    id: "spiral-in-out",
    name: "Spiral In/Out",
    description: "Vortex spiral converging to center",
    defaultPathD: "M 0 0 C 20 -20 40 20 0 40 C -50 40 -50 -40 10 -50 C 70 -50 75 55 0 65",
    svgPreview: `<svg viewBox="0 0 64 44" width="64" height="44" xmlns="http://www.w3.org/2000/svg" fill="none"><path d="M32 22c3-3 7 0 6 5-2 6-11 6-14 0-3-8 4-16 13-16 11 0 18 10 15 21" stroke="#38BDF8" stroke-width="1.8" stroke-linecap="round"/><circle cx="32" cy="22" r="2.8" fill="#F59E0B"/></svg>`,
  },
  {
    id: "figure-eight",
    name: "Figure-Eight (∞)",
    description: "Lemniscate infinity ribbon path",
    defaultPathD: "M 0 0 C 55 -55 95 55 0 0 C -95 -55 -55 55 0 0",
    svgPreview: `<svg viewBox="0 0 64 44" width="64" height="44" xmlns="http://www.w3.org/2000/svg" fill="none"><path d="M32 22c10-14 22-14 22 0s-12 14-22 0c-10-14-22-14-22 0s12 14 22 0z" stroke="#22D3EE" stroke-width="1.8"/><circle cx="54" cy="22" r="3.2" fill="#F59E0B"/></svg>`,
  },
  {
    id: "sine-wave",
    name: "Sine Wave",
    description: "Harmonic undulating wave path",
    defaultPathD: "M -110 0 Q -55 -48 0 0 T 110 0",
    svgPreview: `<svg viewBox="0 0 64 44" width="64" height="44" xmlns="http://www.w3.org/2000/svg" fill="none"><path d="M8 22Q18 8 28 22T48 22T58 22" stroke="#34D399" stroke-width="2" stroke-linecap="round"/><circle cx="28" cy="22" r="3.5" fill="#22D3EE"/></svg>`,
  },
  {
    id: "orbit-3d",
    name: "3D Orbit",
    description: "Tilted 3D orbital perspective depth",
    defaultPathD: "M 90 -15 A 90 36 -15 1 1 -90 15 A 90 36 -15 1 1 90 -15",
    svgPreview: `<svg viewBox="0 0 64 44" width="64" height="44" xmlns="http://www.w3.org/2000/svg" fill="none"><ellipse cx="32" cy="22" rx="22" ry="9" transform="rotate(-22 32 22)" stroke="#F472B6" stroke-width="1.7"/><circle cx="32" cy="22" r="5" fill="#38BDF8" fill-opacity="0.35" stroke="#38BDF8"/><circle cx="49" cy="14" r="3.4" fill="#FACC15"/></svg>`,
  },
  {
    id: "multi-bezier",
    name: "Multi-Point Bézier",
    description: "S-curve cinematic multi-handle spline",
    defaultPathD: "M -100 35 C -60 -55 -10 55 30 -35 S 90 30 110 -10",
    svgPreview: `<svg viewBox="0 0 64 44" width="64" height="44" xmlns="http://www.w3.org/2000/svg" fill="none"><path d="M9 33 C20 6 30 38 42 12 S52 32 56 16" stroke="#38BDF8" stroke-width="1.8"/><circle cx="9" cy="33" r="2.3" fill="#F59E0B"/><circle cx="42" cy="12" r="2.3" fill="#F59E0B"/><circle cx="56" cy="16" r="2.5" fill="#22D3EE"/></svg>`,
  },
  {
    id: "custom-svg",
    name: "Custom SVG Path",
    description: "Write any SVG d=\"...\" trajectory",
    defaultPathD: "M -90 20 C -40 -60 40 60 90 -20",
    svgPreview: `<svg viewBox="0 0 64 44" width="64" height="44" xmlns="http://www.w3.org/2000/svg" fill="none"><path d="M12 30 C24 8 40 36 52 14" stroke="#F59E0B" stroke-width="2" stroke-dasharray="4 2"/><rect x="9" y="27" width="6" height="6" rx="1" fill="#F59E0B"/><rect x="49" y="11" width="6" height="6" rx="1" fill="#22D3EE"/></svg>`,
  },
];

export function createDefaultMotionPathConfig(id: MotionPathPresetId = "curved-arc"): MotionPathConfig {
  const meta = MOTION_PATH_PRESETS.find((p) => p.id === id) || MOTION_PATH_PRESETS[1];
  return {
    id,
    duration: 2.8,
    speed: 1,
    scale: 1,
    loop: true,
    yoyo: false,
    autoOrient: false,
    textAlongPath: false,
    customSvgPath: meta.defaultPathD,
    trigger: "load",
  };
}

export function parseMotionPathConfig(raw: string | undefined | null): MotionPathConfig | null {
  if (!raw || !raw.trim()) return null;
  try {
    const p = JSON.parse(raw);
    if (!p || !p.id) return null;
    const def = createDefaultMotionPathConfig(p.id as MotionPathPresetId);
    return {
      ...def,
      duration: Math.max(0.2, Math.min(15, Number(p.duration) || def.duration)),
      speed: Math.max(0.25, Math.min(3, Number(p.speed) || 1)),
      scale: Math.max(0.25, Math.min(2.5, Number(p.scale) || 1)),
      loop: p.loop !== undefined ? Boolean(p.loop) : true,
      yoyo: Boolean(p.yoyo),
      autoOrient: Boolean(p.autoOrient),
      textAlongPath: Boolean(p.textAlongPath),
      customSvgPath: typeof p.customSvgPath === "string" && p.customSvgPath.trim() ? p.customSvgPath : def.customSvgPath,
      trigger: (p.trigger as MotionPathConfig["trigger"]) || "load",
    };
  } catch {
    return null;
  }
}

export function serializeMotionPathConfig(cfg: MotionPathConfig | null): string {
  if (!cfg) return "";
  return JSON.stringify(cfg);
}

/**
 * Samples { x, y, angleDeg, zScale } in pixels relative to element center at progress u in [0, 1].
 */
export function sampleMotionPathAt(
  cfg: MotionPathConfig,
  u: number
): { x: number; y: number; angleDeg: number; zScale: number } {
  const s = cfg.scale || 1;
  const tau = Math.PI * 2;
  let x = 0;
  let y = 0;
  let dx = 1;
  let dy = 0;
  let zScale = 1;

  switch (cfg.id) {
    case "straight-line": {
      x = (-90 + 180 * u) * s;
      y = (30 - 60 * u) * s;
      dx = 180;
      dy = -60;
      break;
    }
    case "curved-arc": {
      const p0x = -100, p0y = 30, p1x = 0, p1y = -75, p2x = 100, p2y = 30;
      const omt = 1 - u;
      x = (omt * omt * p0x + 2 * omt * u * p1x + u * u * p2x) * s;
      y = (omt * omt * p0y + 2 * omt * u * p1y + u * u * p2y) * s;
      dx = 2 * omt * (p1x - p0x) + 2 * u * (p2x - p1x);
      dy = 2 * omt * (p1y - p0y) + 2 * u * (p2y - p1y);
      break;
    }
    case "circular-loop": {
      const a = u * tau;
      const r = 64 * s;
      x = Math.cos(a) * r;
      y = Math.sin(a) * r;
      dx = -Math.sin(a);
      dy = Math.cos(a);
      break;
    }
    case "ellipse": {
      const a = u * tau;
      x = Math.cos(a) * 96 * s;
      y = Math.sin(a) * 44 * s;
      dx = -Math.sin(a) * 96;
      dy = Math.cos(a) * 44;
      break;
    }
    case "spiral-in-out": {
      const turns = 2.2;
      const a = u * tau * turns;
      const r = (1 - Math.abs(u * 2 - 1)) * 78 * s + 6;
      x = Math.cos(a) * r;
      y = Math.sin(a) * r;
      dx = -Math.sin(a);
      dy = Math.cos(a);
      break;
    }
    case "figure-eight": {
      const a = u * tau;
      const w = 92 * s;
      const h = 48 * s;
      x = Math.sin(a) * w;
      y = Math.sin(a * 2) * h * 0.5;
      dx = Math.cos(a) * w;
      dy = Math.cos(a * 2) * h;
      break;
    }
    case "sine-wave": {
      x = (-110 + 220 * u) * s;
      y = Math.sin(u * tau * 2) * 38 * s;
      dx = 220;
      dy = Math.cos(u * tau * 2) * 38 * tau * 2;
      break;
    }
    case "orbit-3d": {
      const a = u * tau;
      const rx = 95 * s;
      const ry = 32 * s;
      const ox = Math.cos(a) * rx;
      const oy = Math.sin(a) * ry;
      // Rotate orbit -16 deg
      const tilt = -0.28;
      x = ox * Math.cos(tilt) - oy * Math.sin(tilt);
      y = ox * Math.sin(tilt) + oy * Math.cos(tilt);
      zScale = 0.78 + 0.34 * ((Math.sin(a) + 1) * 0.5);
      dx = -Math.sin(a) * rx;
      dy = Math.cos(a) * ry;
      break;
    }
    case "multi-bezier": {
      const a = u * Math.PI * 3;
      x = (-100 + 200 * u) * s;
      y = (Math.sin(a) * 40 + Math.cos(a * 0.5) * 14) * s;
      dx = 200;
      dy = Math.cos(a) * 40 * Math.PI * 3;
      break;
    }
    case "custom-svg":
    default: {
      // Sample SVG path if DOM SVGPathElement is available
      if (typeof document !== "undefined" && cfg.customSvgPath) {
        try {
          const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
          const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
          p.setAttribute("d", cfg.customSvgPath);
          svg.appendChild(p);
          const len = p.getTotalLength();
          if (len > 0) {
            const pt = p.getPointAtLength(u * len);
            const pt2 = p.getPointAtLength(Math.min(len, u * len + 1.5));
            x = pt.x * s;
            y = pt.y * s;
            dx = pt2.x - pt.x || 1;
            dy = pt2.y - pt.y;
            break;
          }
        } catch {
          // fallback below
        }
      }
      x = (-90 + 180 * u) * s;
      y = Math.sin(u * Math.PI) * -45 * s;
      dx = 180;
      dy = Math.cos(u * Math.PI) * -45 * Math.PI;
      break;
    }
  }

  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  return { x, y, angleDeg, zScale };
}

export function buildMotionPathSvgPoints(cfg: MotionPathConfig, samples = 48): string {
  const pts: string[] = [];
  for (let i = 0; i <= samples; i++) {
    const p = sampleMotionPathAt(cfg, i / samples);
    pts.push(`${i === 0 ? "M" : "L"} ${(130 + p.x).toFixed(1)} ${(90 + p.y).toFixed(1)}`);
  }
  return pts.join(" ");
}

const activePathRafByEl = new WeakMap<HTMLElement, number>();

export function stopMotionPathOnDom(el: HTMLElement): void {
  const raf = activePathRafByEl.get(el);
  if (raf) {
    cancelAnimationFrame(raf);
    activePathRafByEl.delete(el);
  }
  const origHtml = el.getAttribute("data-alif-path-orig-html");
  if (origHtml !== null) {
    el.innerHTML = origHtml;
    el.removeAttribute("data-alif-path-orig-html");
  }
  el.style.transform = "";
}

export function playMotionPathOnDom(doc: Document, el: HTMLElement, cfg: MotionPathConfig): void {
  stopMotionPathOnDom(el);

  if (cfg.textAlongPath && (el.textContent || "").trim()) {
    const text = (el.textContent || "").trim();
    el.setAttribute("data-alif-path-orig-html", el.innerHTML);
    const meta = MOTION_PATH_PRESETS.find((p) => p.id === cfg.id);
    const pathD =
      cfg.id === "custom-svg" && cfg.customSvgPath
        ? cfg.customSvgPath
        : meta?.defaultPathD || "M 10 60 Q 150 5 290 60";
    const pathId = `alif-tp-${Math.random().toString(36).slice(2, 8)}`;
    const color = getComputedStyle(el).color || "#ffffff";
    const fontSize = getComputedStyle(el).fontSize || "22px";
    const fontWeight = getComputedStyle(el).fontWeight || "700";

    el.innerHTML = `<svg viewBox="-120 -80 240 160" style="width:100%;max-width:340px;height:140px;overflow:visible;display:block;margin:0 auto;"><defs><path id="${pathId}" d="${pathD.replace(/"/g, "")}" fill="none"/></defs><text fill="${color}" font-size="${fontSize}" font-weight="${fontWeight}"><textPath href="#${pathId}" startOffset="0%">${text.replace(/</g, "&lt;")}<animate attributeName="startOffset" from="0%" to="100%" dur="${(cfg.duration / Math.max(0.25, cfg.speed)).toFixed(2)}s" repeatCount="${cfg.loop ? "indefinite" : "1"}" /></textPath></text></svg>`;
    return;
  }

  const totalMs = Math.max(150, (cfg.duration / Math.max(0.25, cfg.speed || 1)) * 1000);
  const startTs = performance.now();

  const step = (now: number) => {
    const elapsed = now - startTs;
    const rawCycles = elapsed / totalMs;
    if (!cfg.loop && rawCycles >= 1) {
      const endP = sampleMotionPathAt(cfg, cfg.yoyo ? 0 : 1);
      el.style.transform = `translate3d(${endP.x.toFixed(1)}px, ${endP.y.toFixed(1)}px, 0) scale(${endP.zScale.toFixed(3)})${cfg.autoOrient ? ` rotate(${endP.angleDeg.toFixed(1)}deg)` : ""}`;
      activePathRafByEl.delete(el);
      return;
    }
    const cycleIdx = Math.floor(rawCycles);
    let u = rawCycles - cycleIdx;
    if (cfg.yoyo && cycleIdx % 2 === 1) u = 1 - u;

    const pt = sampleMotionPathAt(cfg, u);
    el.style.transform = `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0) scale(${pt.zScale.toFixed(3)})${cfg.autoOrient ? ` rotate(${pt.angleDeg.toFixed(1)}deg)` : ""}`;
    const nextRaf = requestAnimationFrame(step);
    activePathRafByEl.set(el, nextRaf);
  };

  const firstRaf = requestAnimationFrame(step);
  activePathRafByEl.set(el, firstRaf);
}
