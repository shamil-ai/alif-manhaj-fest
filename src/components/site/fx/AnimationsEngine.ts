import type { CSSProperties } from "react";

export type AnimationCategory = "entrance" | "text" | "loop" | "scroll";

export interface AnimationDef {
  id: string;
  label: string;
  category: AnimationCategory;
  defaultDuration: number;
  defaultLoop: boolean;
}

export const ANIMATION_CATALOG: AnimationDef[] = [
  // Entrance (12)
  { id: "fade", label: "Fade", category: "entrance", defaultDuration: 600, defaultLoop: false },
  { id: "rise", label: "Rise", category: "entrance", defaultDuration: 650, defaultLoop: false },
  { id: "pan", label: "Pan", category: "entrance", defaultDuration: 700, defaultLoop: false },
  { id: "pop", label: "Pop", category: "entrance", defaultDuration: 500, defaultLoop: false },
  { id: "wipe", label: "Wipe", category: "entrance", defaultDuration: 700, defaultLoop: false },
  { id: "drift", label: "Drift", category: "entrance", defaultDuration: 850, defaultLoop: false },
  { id: "tectonic", label: "Tectonic", category: "entrance", defaultDuration: 800, defaultLoop: false },
  { id: "tumble", label: "Tumble", category: "entrance", defaultDuration: 750, defaultLoop: false },
  { id: "baseline", label: "Baseline", category: "entrance", defaultDuration: 600, defaultLoop: false },
  { id: "blur-in", label: "Blur In", category: "entrance", defaultDuration: 700, defaultLoop: false },
  { id: "zoom-in", label: "Zoom In", category: "entrance", defaultDuration: 600, defaultLoop: false },
  { id: "flip-in", label: "Flip In", category: "entrance", defaultDuration: 700, defaultLoop: false },

  // Text / Creative (6)
  { id: "typewriter", label: "Typewriter", category: "text", defaultDuration: 1200, defaultLoop: false },
  { id: "ascend", label: "Ascend", category: "text", defaultDuration: 650, defaultLoop: false },
  { id: "shift", label: "Shift", category: "text", defaultDuration: 650, defaultLoop: false },
  { id: "merge", label: "Merge", category: "text", defaultDuration: 700, defaultLoop: false },
  { id: "block-reveal", label: "Block Reveal", category: "text", defaultDuration: 750, defaultLoop: false },
  { id: "stomp", label: "Stomp", category: "text", defaultDuration: 550, defaultLoop: false },

  // Loop / Emphasis (8)
  { id: "breathe", label: "Breathe", category: "loop", defaultDuration: 2400, defaultLoop: true },
  { id: "float", label: "Float", category: "loop", defaultDuration: 2800, defaultLoop: true },
  { id: "pulse", label: "Pulse", category: "loop", defaultDuration: 1600, defaultLoop: true },
  { id: "wiggle", label: "Wiggle", category: "loop", defaultDuration: 1200, defaultLoop: true },
  { id: "bounce", label: "Bounce", category: "loop", defaultDuration: 1400, defaultLoop: true },
  { id: "spin", label: "Spin", category: "loop", defaultDuration: 4000, defaultLoop: true },
  { id: "glass-shimmer", label: "Glass Shimmer", category: "loop", defaultDuration: 2600, defaultLoop: true },
  { id: "liquid-wobble", label: "Liquid Wobble", category: "loop", defaultDuration: 2400, defaultLoop: true },

  // Scroll / 3D (4)
  { id: "parallax", label: "Parallax", category: "scroll", defaultDuration: 800, defaultLoop: false },
  { id: "tilt-3d-hover", label: "3D Tilt Hover", category: "scroll", defaultDuration: 400, defaultLoop: false },
  { id: "scale-on-scroll", label: "Scale on Scroll", category: "scroll", defaultDuration: 700, defaultLoop: false },
  { id: "mask-reveal", label: "Mask Reveal", category: "scroll", defaultDuration: 850, defaultLoop: false },
];

export const ANIMATION_KEYFRAMES_CSS = `
@keyframes fest_fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes fest_rise { from { opacity: 0; transform: translateY(32px); } to { opacity: 1; transform: translateY(0); } }
@keyframes fest_pan { from { opacity: 0; transform: translateX(-36px); } to { opacity: 1; transform: translateX(0); } }
@keyframes fest_pop { 0% { opacity: 0; transform: scale(0.6); } 75% { opacity: 1; transform: scale(1.06); } 100% { opacity: 1; transform: scale(1); } }
@keyframes fest_wipe { from { clip-path: inset(0 100% 0 0); opacity: 0.4; } to { clip-path: inset(0 0% 0 0); opacity: 1; } }
@keyframes fest_drift { from { opacity: 0; transform: translate(24px, 18px); } to { opacity: 1; transform: translate(0, 0); } }
@keyframes fest_tectonic { from { opacity: 0; transform: translateY(44px) scale(0.96); } to { opacity: 1; transform: translateY(0) scale(1); } }
@keyframes fest_tumble { from { opacity: 0; transform: translateX(-28px) rotate(-14deg) scale(0.9); } to { opacity: 1; transform: translateX(0) rotate(0deg) scale(1); } }
@keyframes fest_baseline { from { opacity: 0; transform: translateY(100%); clip-path: inset(0 0 100% 0); } to { opacity: 1; transform: translateY(0); clip-path: inset(0 0 0% 0); } }
@keyframes fest_blur_in { from { opacity: 0; filter: blur(16px); transform: scale(1.04); } to { opacity: 1; filter: blur(0px); transform: scale(1); } }
@keyframes fest_zoom_in { from { opacity: 0; transform: scale(0.72); } to { opacity: 1; transform: scale(1); } }
@keyframes fest_flip_in { from { opacity: 0; transform: perspective(700px) rotateX(-65deg); } to { opacity: 1; transform: perspective(700px) rotateX(0deg); } }

@keyframes fest_typewriter { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
@keyframes fest_ascend { from { opacity: 0; transform: translateY(20px); letter-spacing: 0.14em; } to { opacity: 1; transform: translateY(0); letter-spacing: normal; } }
@keyframes fest_shift { 0% { opacity: 0; transform: translateX(28px) skewX(-6deg); } 100% { opacity: 1; transform: translateX(0) skewX(0deg); } }
@keyframes fest_merge { 0% { opacity: 0; letter-spacing: 0.35em; filter: blur(6px); } 100% { opacity: 1; letter-spacing: normal; filter: blur(0); } }
@keyframes fest_block_reveal { 0% { clip-path: polygon(0 0, 0 0, 0 100%, 0 100%); } 100% { clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%); } }
@keyframes fest_stomp { 0% { opacity: 0; transform: scale(1.65); } 75% { opacity: 1; transform: scale(0.96); } 100% { opacity: 1; transform: scale(1); } }

@keyframes fest_breathe { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.045); } }
@keyframes fest_float { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-10px); } }
@keyframes fest_pulse { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.06); opacity: 0.86; } }
@keyframes fest_wiggle { 0%, 100% { transform: rotate(0deg); } 25% { transform: rotate(-3deg); } 75% { transform: rotate(3deg); } }
@keyframes fest_bounce { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-14px); } }
@keyframes fest_spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
@keyframes fest_glass_shimmer { 0% { filter: brightness(1); } 50% { filter: brightness(1.18) saturate(1.15); } 100% { filter: brightness(1); } }
@keyframes fest_liquid_wobble { 0%, 100% { transform: scale(1, 1); } 33% { transform: scale(1.03, 0.97); } 66% { transform: scale(0.97, 1.03); } }

@keyframes fest_parallax { from { transform: translateY(18px); } to { transform: translateY(-6px); } }
@keyframes fest_tilt_hover { 0% { transform: perspective(700px) rotateY(0deg); } 50% { transform: perspective(700px) rotateY(6deg) rotateX(4deg); } 100% { transform: perspective(700px) rotateY(0deg); } }
@keyframes fest_scale_scroll { from { transform: scale(0.88); opacity: 0.65; } to { transform: scale(1); opacity: 1; } }
@keyframes fest_mask_reveal { from { clip-path: circle(0% at 50% 50%); } to { clip-path: circle(85% at 50% 50%); } }
`;

const ALIAS_TO_KEYFRAME: Record<string, string> = {
  fade: "fest_fade",
  rise: "fest_rise",
  "slide-up": "fest_rise",
  pan: "fest_pan",
  "slide-left": "fest_pan",
  "slide-right": "fest_drift",
  pop: "fest_pop",
  zoom: "fest_zoom_in",
  wipe: "fest_wipe",
  drift: "fest_drift",
  tectonic: "fest_tectonic",
  tumble: "fest_tumble",
  baseline: "fest_baseline",
  "blur-in": "fest_blur_in",
  "zoom-in": "fest_zoom_in",
  "flip-in": "fest_flip_in",
  typewriter: "fest_typewriter",
  ascend: "fest_ascend",
  shift: "fest_shift",
  merge: "fest_merge",
  "block-reveal": "fest_block_reveal",
  stomp: "fest_stomp",
  breathe: "fest_breathe",
  float: "fest_float",
  pulse: "fest_pulse",
  wiggle: "fest_wiggle",
  bounce: "fest_bounce",
  spin: "fest_spin",
  "glass-shimmer": "fest_glass_shimmer",
  "liquid-wobble": "fest_liquid_wobble",
  parallax: "fest_parallax",
  "tilt-3d-hover": "fest_tilt_hover",
  "scale-on-scroll": "fest_scale_scroll",
  "mask-reveal": "fest_mask_reveal",
};

export function buildAnimationStyle(anim?: {
  type: string;
  delay: number;
  duration: number;
  easing?: string;
  loop?: boolean;
  trigger?: "on-load" | "on-scroll" | "on-hover";
  once: boolean;
}): CSSProperties | undefined {
  if (!anim || !anim.type || anim.type === "none") return undefined;
  const kf = ALIAS_TO_KEYFRAME[anim.type];
  if (!kf) return undefined;
  const def = ANIMATION_CATALOG.find((a) => a.id === anim.type);
  const loop = anim.loop ?? def?.defaultLoop ?? false;
  const duration = Math.max(100, anim.duration ?? def?.defaultDuration ?? 600);
  const delay = Math.max(0, anim.delay ?? 0);
  const easing = anim.easing || "cubic-bezier(0.22, 1, 0.36, 1)";
  return {
    animationName: kf,
    animationDuration: `${duration}ms`,
    animationDelay: `${delay}ms`,
    animationTimingFunction: easing,
    animationIterationCount: loop ? "infinite" : 1,
    animationFillMode: loop ? "none" : "both",
  };
}
