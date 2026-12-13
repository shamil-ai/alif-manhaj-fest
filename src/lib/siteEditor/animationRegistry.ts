import {
  ADVANCED_TEXT_PRESETS,
  playAdvancedTextAnimation,
} from "@/lib/siteEditor/advancedTextAnimations";
import {
  WEBGL_FX_ID_SET,
  WEBGL_IMAGE_PRESETS,
  playWebglImageFxOnDom,
  stopWebglImageFxOnDom,
} from "@/lib/siteEditor/webglImageEffects";

export type AnimationCategory =
  | "entrance"
  | "classic"
  | "text"
  | "scroll"
  | "image"
  | "interactive"
  | "kinetic-text"
  | "letter-fx"
  | "word-fx"
  | "fx-cinematic"
  | "fx-creative"
  | "fx-interactive"
  | "fx-artistic"
  | "fx-webgl3d"
  | "fx-transitions";

export type AnimationTrigger =
  | "load"
  | "scroll"
  | "scroll-scrub"
  | "hover"
  | "click"
  | "cursor";

export type AnimationEasingId =
  | "ease-out"
  | "elastic"
  | "bounce"
  | "linear"
  | "bezier";

export interface ElementAnimationConfig {
  id: string;
  duration: number;
  delay: number;
  trigger: AnimationTrigger;
  easing: AnimationEasingId;
  once: boolean;
  intensity?: number;
  speed?: number;
  dirX?: number;
  dirY?: number;
  dirZ?: number;
  customBezier?: [number, number, number, number];
}

export interface AnimationPresetDef {
  id: string;
  name: string;
  description: string;
  category: AnimationCategory;
  triggerOptions: AnimationTrigger[];
  defaultTrigger: AnimationTrigger;
  defaultDuration: number;
  defaultDelay: number;
  defaultEasing: AnimationEasingId;
  cssClass: string;
  svgPreview: string;
}

export const ANIMATION_CATEGORIES: {
  id: AnimationCategory | "all";
  label: string;
}[] = [
  { id: "all", label: "All" },
  { id: "entrance", label: "Entrance" },
  { id: "classic", label: "Classic" },
  { id: "kinetic-text", label: "Kinetic Text" },
  { id: "letter-fx", label: "Letters" },
  { id: "word-fx", label: "Words" },
  { id: "fx-cinematic", label: "Cinematic Img" },
  { id: "fx-creative", label: "Creative Img" },
  { id: "fx-interactive", label: "Interactive Img" },
  { id: "fx-artistic", label: "Artistic Img" },
  { id: "fx-webgl3d", label: "3D WebGL" },
  { id: "fx-transitions", label: "Transitions" },
  { id: "text", label: "Basic Text" },
  { id: "scroll", label: "Scroll Trigger" },
  { id: "image", label: "Image & Photo" },
  { id: "interactive", label: "Hover & Loop" },
];

export const TRIGGER_OPTIONS: { id: AnimationTrigger; label: string }[] = [
  { id: "load", label: "On Entrance (Load)" },
  { id: "scroll", label: "On Scroll (View)" },
  { id: "scroll-scrub", label: "Scroll-Scrub (Sync)" },
  { id: "hover", label: "On Hover" },
  { id: "click", label: "On Click" },
  { id: "cursor", label: "Cursor / Touch Track" },
];

export const EASING_OPTIONS: {
  id: AnimationEasingId;
  label: string;
  css: string;
}[] = [
  { id: "ease-out", label: "Smooth Ease-Out", css: "cubic-bezier(0.22, 1, 0.36, 1)" },
  { id: "elastic", label: "Elastic Spring", css: "cubic-bezier(0.34, 1.56, 0.64, 1)" },
  { id: "bounce", label: "Playful Bounce", css: "cubic-bezier(0.25, 1.85, 0.5, 0.92)" },
  { id: "linear", label: "Linear", css: "linear" },
  { id: "bezier", label: "Custom Cubic-Bezier", css: "cubic-bezier(0.65, 0, 0.35, 1)" },
];

export function resolveEasingCss(
  id: AnimationEasingId | string | undefined,
  customBezier?: [number, number, number, number]
): string {
  if (id === "bezier" && customBezier && customBezier.length === 4) {
    return `cubic-bezier(${customBezier.map((n) => Number(n.toFixed(2))).join(", ")})`;
  }
  return EASING_OPTIONS.find((e) => e.id === id)?.css || EASING_OPTIONS[0].css;
}

function wrapSvg(inner: string, accent = "#22D3EE"): string {
  return `<svg viewBox="0 0 64 44" width="64" height="44" xmlns="http://www.w3.org/2000/svg" fill="none">${inner.replace(
    /CURRENT_ACCENT/g,
    accent
  )}</svg>`;
}

/**
 * Generates 84 genuinely distinct SVG motion preview illustrations.
 * Each effect ID receives unique geometry showing its exact trajectory, mask, ripple, or typography motion.
 */
const SVG_BY_ID: Record<string, string> = {
  // === 1. ENTRANCE (16) ===
  "fade-in": wrapSvg(
    `<rect x="10" y="12" width="16" height="20" rx="4" stroke="#64748B" stroke-dasharray="2 2" opacity="0.45"/><rect x="22" y="10" width="20" height="24" rx="5" fill="#22D3EE" fill-opacity="0.22" stroke="#22D3EE" stroke-width="1.6"/><circle cx="48" cy="22" r="4" fill="#22D3EE"/><path d="M12 22h8" stroke="#22D3EE" stroke-width="1.4" opacity="0.6"/>`
  ),
  "fade-in-up": wrapSvg(
    `<rect x="18" y="26" width="28" height="12" rx="3" stroke="#94A3B8" stroke-dasharray="2 2" opacity="0.4"/><rect x="18" y="8" width="28" height="15" rx="4" fill="#22D3EE" fill-opacity="0.24" stroke="#22D3EE" stroke-width="1.6"/><path d="M32 34V18m0 0l-4 4m4-4l4 4" stroke="#38BDF8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`
  ),
  "fade-in-down": wrapSvg(
    `<rect x="18" y="6" width="28" height="12" rx="3" stroke="#94A3B8" stroke-dasharray="2 2" opacity="0.4"/><rect x="18" y="21" width="28" height="15" rx="4" fill="#22D3EE" fill-opacity="0.24" stroke="#22D3EE" stroke-width="1.6"/><path d="M32 10v16m0 0l-4-4m4 4l4-4" stroke="#38BDF8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`
  ),
  "fade-in-left": wrapSvg(
    `<rect x="8" y="13" width="14" height="18" rx="3" stroke="#94A3B8" stroke-dasharray="2 2" opacity="0.4"/><rect x="28" y="11" width="26" height="22" rx="4" fill="#22D3EE" fill-opacity="0.24" stroke="#22D3EE" stroke-width="1.6"/><path d="M11 22h13m0 0l-4-4m4 4l-4 4" stroke="#38BDF8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`
  ),
  "fade-in-right": wrapSvg(
    `<rect x="42" y="13" width="14" height="18" rx="3" stroke="#94A3B8" stroke-dasharray="2 2" opacity="0.4"/><rect x="10" y="11" width="26" height="22" rx="4" fill="#22D3EE" fill-opacity="0.24" stroke="#22D3EE" stroke-width="1.6"/><path d="M53 22H40m0 0l4-4m-4 4l4 4" stroke="#38BDF8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`
  ),
  "slide-in-up": wrapSvg(
    `<path d="M14 38h36" stroke="#475569" stroke-width="1.4"/><rect x="20" y="11" width="24" height="20" rx="4" fill="#0EA5E9" fill-opacity="0.25" stroke="#38BDF8" stroke-width="1.7"/><path d="M26 35V22M32 37V19M38 35V22" stroke="#22D3EE" stroke-width="1.6" stroke-linecap="round"/>`
  ),
  "slide-in-down": wrapSvg(
    `<path d="M14 6h36" stroke="#475569" stroke-width="1.4"/><rect x="20" y="13" width="24" height="20" rx="4" fill="#0EA5E9" fill-opacity="0.25" stroke="#38BDF8" stroke-width="1.7"/><path d="M26 9v13M32 7v18M38 9v13" stroke="#22D3EE" stroke-width="1.6" stroke-linecap="round"/>`
  ),
  "slide-in-left": wrapSvg(
    `<path d="M8 9v26" stroke="#475569" stroke-width="1.4"/><rect x="22" y="12" width="32" height="20" rx="4" fill="#0EA5E9" fill-opacity="0.25" stroke="#38BDF8" stroke-width="1.7"/><path d="M11 18h9M10 22h11M11 26h9" stroke="#22D3EE" stroke-width="1.6" stroke-linecap="round"/>`
  ),
  "slide-in-right": wrapSvg(
    `<path d="M56 9v26" stroke="#475569" stroke-width="1.4"/><rect x="10" y="12" width="32" height="20" rx="4" fill="#0EA5E9" fill-opacity="0.25" stroke="#38BDF8" stroke-width="1.7"/><path d="M44 18h9M43 22h11M44 26h9" stroke="#22D3EE" stroke-width="1.6" stroke-linecap="round"/>`
  ),
  "zoom-in": wrapSvg(
    `<rect x="25" y="17" width="14" height="10" rx="2" stroke="#94A3B8" stroke-dasharray="2 2" opacity="0.55"/><rect x="14" y="8" width="36" height="28" rx="5" fill="#22D3EE" fill-opacity="0.16" stroke="#22D3EE" stroke-width="1.6"/><path d="M14 14V8h6M50 14V8h-6M14 30v6h6M50 30v6h-6" stroke="#38BDF8" stroke-width="1.8" stroke-linecap="round"/>`
  ),
  "scale-in": wrapSvg(
    `<circle cx="32" cy="22" r="6" fill="#22D3EE" opacity="0.45"/><circle cx="32" cy="22" r="14" stroke="#22D3EE" stroke-width="1.6" fill="#22D3EE" fill-opacity="0.14"/><path d="M32 4v4M32 36v4M14 22h4M46 22h4" stroke="#38BDF8" stroke-width="1.6" stroke-linecap="round"/>`
  ),
  "rotate-in": wrapSvg(
    `<rect x="22" y="12" width="20" height="20" rx="4" transform="rotate(-18 32 22)" fill="#22D3EE" fill-opacity="0.2" stroke="#22D3EE" stroke-width="1.6"/><path d="M15 20A17 17 0 0 1 45 10" stroke="#38BDF8" stroke-width="1.7" stroke-linecap="round"/><path d="M46 7l-1 4-4-1" stroke="#38BDF8" stroke-width="1.7" stroke-linecap="round"/>`
  ),
  "flip-in-x": wrapSvg(
    `<line x1="8" y1="22" x2="56" y2="22" stroke="#64748B" stroke-dasharray="3 2"/><polygon points="20,9 44,9 48,20 16,20" fill="#22D3EE" fill-opacity="0.28" stroke="#22D3EE" stroke-width="1.5"/><polygon points="16,24 48,24 42,35 22,35" stroke="#38BDF8" stroke-width="1.2" stroke-dasharray="2 2"/>`
  ),
  "flip-in-y": wrapSvg(
    `<line x1="32" y1="6" x2="32" y2="38" stroke="#64748B" stroke-dasharray="3 2"/><polygon points="15,10 29,7 29,37 15,34" fill="#22D3EE" fill-opacity="0.28" stroke="#22D3EE" stroke-width="1.5"/><polygon points="35,7 49,12 49,32 35,37" stroke="#38BDF8" stroke-width="1.2" stroke-dasharray="2 2"/>`
  ),
  "bounce-in": wrapSvg(
    `<line x1="10" y1="36" x2="54" y2="36" stroke="#475569" stroke-width="1.4"/><path d="M14 14Q24 38 30 22Q36 12 42 35Q46 25 50 32" stroke="#38BDF8" stroke-width="1.8" stroke-linecap="round"/><circle cx="30" cy="20" r="5" fill="#22D3EE"/>`
  ),
  "light-speed-in": wrapSvg(
    `<polygon points="24,12 52,12 46,32 18,32" fill="#22D3EE" fill-opacity="0.26" stroke="#22D3EE" stroke-width="1.6"/><path d="M8 15h12M6 22h14M9 29h11" stroke="#38BDF8" stroke-width="1.8" stroke-linecap="round"/>`
  ),

  // === 2. CLASSIC / INTERACTION (16) ===
  "pulse": wrapSvg(
    `<circle cx="32" cy="22" r="15" stroke="#38BDF8" stroke-opacity="0.35" stroke-width="1.4"/><circle cx="32" cy="22" r="10" stroke="#22D3EE" stroke-opacity="0.7" stroke-width="1.6"/><circle cx="32" cy="22" r="5" fill="#22D3EE"/>`
  ),
  "flash": wrapSvg(
    `<polygon points="34,6 21,24 31,24 28,38 43,19 33,19" fill="#FACC15" fill-opacity="0.32" stroke="#FACC15" stroke-width="1.6" stroke-linejoin="round"/>`
  ),
  "shake": wrapSvg(
    `<rect x="20" y="12" width="24" height="20" rx="4" fill="#22D3EE" fill-opacity="0.2" stroke="#22D3EE" stroke-width="1.6"/><path d="M12 18l-3 4 3 4M52 18l3 4-3 4M15 22h3M46 22h3" stroke="#F472B6" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`
  ),
  "rubber-band": wrapSvg(
    `<rect x="12" y="15" width="40" height="14" rx="7" fill="#22D3EE" fill-opacity="0.2" stroke="#22D3EE" stroke-width="1.6"/><path d="M22 15q10 5 20 0M22 29q10-5 20 0" stroke="#38BDF8" stroke-width="1.5"/>`
  ),
  "swing": wrapSvg(
    `<circle cx="32" cy="7" r="2.2" fill="#94A3B8"/><line x1="32" y1="9" x2="41" y2="25" stroke="#64748B" stroke-width="1.4"/><rect x="33" y="21" width="16" height="12" rx="3" transform="rotate(-16 41 27)" fill="#22D3EE" fill-opacity="0.26" stroke="#22D3EE" stroke-width="1.5"/><path d="M20 33a16 16 0 0 0 24 0" stroke="#38BDF8" stroke-dasharray="2 2" stroke-width="1.4"/>`
  ),
  "wobble": wrapSvg(
    `<path d="M12 28c6-12 14 12 20 0s14-12 20 0" stroke="#A78BFA" stroke-width="2" stroke-linecap="round"/><rect x="23" y="12" width="18" height="14" rx="3" transform="rotate(10 32 19)" fill="#A78BFA" fill-opacity="0.25" stroke="#C084FC" stroke-width="1.5"/>`
  ),
  "jello": wrapSvg(
    `<polygon points="18,12 46,14 42,32 15,30" fill="#22D3EE" fill-opacity="0.24" stroke="#22D3EE" stroke-width="1.6"/><path d="M22 19c4-3 16 3 20 0" stroke="#38BDF8" stroke-width="1.4" stroke-linecap="round"/>`
  ),
  "tada": wrapSvg(
    `<rect x="22" y="13" width="20" height="18" rx="4" transform="rotate(-8 32 22)" fill="#FACC15" fill-opacity="0.24" stroke="#FACC15" stroke-width="1.6"/><path d="M14 11l4 4M50 11l-4 4M12 29l5-2M52 29l-5-2M32 6v4" stroke="#FDE047" stroke-width="1.7" stroke-linecap="round"/>`
  ),
  "bounce": wrapSvg(
    `<line x1="12" y1="36" x2="52" y2="36" stroke="#475569" stroke-width="1.4"/><ellipse cx="32" cy="35" rx="9" ry="2" fill="#22D3EE" fill-opacity="0.3"/><circle cx="32" cy="18" r="8" fill="#22D3EE" fill-opacity="0.25" stroke="#22D3EE" stroke-width="1.7"/><path d="M32 29v5" stroke="#38BDF8" stroke-width="1.5" stroke-dasharray="2 2"/>`
  ),
  "floating-loop": wrapSvg(
    `<path d="M10 28c6-5 10 5 16 0s10-5 16 0 10 5 12 0" stroke="#38BDF8" stroke-opacity="0.6" stroke-width="1.4"/><rect x="21" y="9" width="22" height="14" rx="4" fill="#22D3EE" fill-opacity="0.25" stroke="#22D3EE" stroke-width="1.6"/><path d="M32 25v4m-3-2l3-2 3 2" stroke="#22D3EE" stroke-width="1.4" stroke-linecap="round"/>`
  ),
  "heartbeat": wrapSvg(
    `<path d="M8 23h11l4-9 6 18 5-12 3 3h19" stroke="#F43F5E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="22" r="16" stroke="#F43F5E" stroke-opacity="0.25" stroke-width="1.2"/>`
  ),
  "pop-in": wrapSvg(
    `<rect x="20" y="12" width="24" height="20" rx="6" fill="#34D399" fill-opacity="0.24" stroke="#34D399" stroke-width="1.7"/><path d="M16 9l-3-3M48 9l3-3M16 35l-3 3M48 35l3 3" stroke="#34D399" stroke-width="1.8" stroke-linecap="round"/>`
  ),
  "roll-in": wrapSvg(
    `<circle cx="40" cy="22" r="10" fill="#22D3EE" fill-opacity="0.24" stroke="#22D3EE" stroke-width="1.6"/><path d="M36 18a5 5 0 1 1-2 6" stroke="#38BDF8" stroke-width="1.5" stroke-linecap="round"/><path d="M10 22h16" stroke="#38BDF8" stroke-width="1.7" stroke-linecap="round"/>`
  ),
  "hinge": wrapSvg(
    `<circle cx="15" cy="11" r="2.5" fill="#F59E0B"/><rect x="15" y="11" width="26" height="14" rx="3" transform="rotate(28 15 11)" fill="#F59E0B" fill-opacity="0.22" stroke="#F59E0B" stroke-width="1.5"/><path d="M22 33q10 5 18-4" stroke="#FBBF24" stroke-dasharray="2 2" stroke-width="1.4"/>`
  ),
  "elastic-pop": wrapSvg(
    `<rect x="18" y="12" width="28" height="20" rx="5" stroke="#94A3B8" stroke-dasharray="2 2" opacity="0.45"/><rect x="14" y="10" width="36" height="24" rx="6" fill="#22D3EE" fill-opacity="0.22" stroke="#22D3EE" stroke-width="1.6"/><circle cx="32" cy="22" r="3" fill="#38BDF8"/>`
  ),
  "breathe-loop": wrapSvg(
    `<rect x="18" y="12" width="28" height="20" rx="10" stroke="#38BDF8" stroke-opacity="0.35" stroke-width="1.3"/><rect x="22" y="15" width="20" height="14" rx="7" fill="#22D3EE" fill-opacity="0.28" stroke="#22D3EE" stroke-width="1.6"/>`
  ),

  // === 3. MODERN TYPOGRAPHY & TEXT (16) ===
  "char-reveal": wrapSvg(
    `<rect x="10" y="14" width="9" height="16" rx="2" fill="#22D3EE" fill-opacity="0.35" stroke="#22D3EE"/><rect x="22" y="14" width="9" height="16" rx="2" fill="#22D3EE" fill-opacity="0.22" stroke="#38BDF8"/><rect x="34" y="16" width="9" height="16" rx="2" stroke="#64748B" stroke-dasharray="2 2"/><rect x="46" y="18" width="8" height="14" rx="2" stroke="#475569" stroke-dasharray="2 2"/><path d="M38 11v4" stroke="#22D3EE" stroke-width="1.5"/>`
  ),
  "word-reveal": wrapSvg(
    `<rect x="9" y="13" width="20" height="9" rx="2.5" fill="#22D3EE" fill-opacity="0.32" stroke="#22D3EE"/><rect x="33" y="13" width="22" height="9" rx="2.5" fill="#38BDF8" fill-opacity="0.18" stroke="#38BDF8"/><rect x="9" y="25" width="28" height="9" rx="2.5" stroke="#64748B" stroke-dasharray="2 2"/>`
  ),
  "line-reveal": wrapSvg(
    `<line x1="10" y1="13" x2="54" y2="13" stroke="#22D3EE" stroke-width="3" stroke-linecap="round"/><line x1="10" y1="22" x2="46" y2="22" stroke="#38BDF8" stroke-width="3" stroke-linecap="round"/><line x1="10" y1="31" x2="34" y2="31" stroke="#64748B" stroke-dasharray="4 3" stroke-width="3" stroke-linecap="round"/>`
  ),
  "text-mask-reveal": wrapSvg(
    `<rect x="10" y="9" width="44" height="17" stroke="#475569" stroke-dasharray="2 2"/><clipPath id="tm"/><rect x="12" y="14" width="40" height="11" rx="2" fill="#22D3EE" fill-opacity="0.3" stroke="#22D3EE" stroke-width="1.5"/><line x1="8" y1="26" x2="56" y2="26" stroke="#38BDF8" stroke-width="2"/><path d="M32 34v-6m0 0l-3 3m3-3l3 3" stroke="#22D3EE" stroke-width="1.6" stroke-linecap="round"/>`
  ),
  "typewriter": wrapSvg(
    `<rect x="10" y="13" width="44" height="18" rx="4" fill="#0F172A" stroke="#334155"/><text x="15" y="26" fill="#E2E8F0" font-size="11" font-family="monospace" font-weight="bold">Abc</text><rect x="38" y="16" width="2.2" height="12" fill="#22D3EE"/>`
  ),
  "text-scramble": wrapSvg(
    `<rect x="10" y="11" width="44" height="22" rx="4" fill="#052E16" fill-opacity="0.55" stroke="#10B981"/><text x="14" y="25" fill="#34D399" font-size="10" font-family="monospace" font-weight="bold">#9X@A</text><path d="M16 30h32" stroke="#10B981" stroke-dasharray="3 2" stroke-width="1.3"/>`
  ),
  "text-morph": wrapSvg(
    `<circle cx="20" cy="22" r="8" stroke="#A78BFA" stroke-width="1.5" fill="#A78BFA" fill-opacity="0.2"/><path d="M29 22h8m0 0l-2.5-2.5M37 22l-2.5 2.5" stroke="#C084FC" stroke-width="1.5" stroke-linecap="round"/><rect x="40" y="14" width="14" height="16" rx="3" fill="#22D3EE" fill-opacity="0.25" stroke="#22D3EE" stroke-width="1.5"/>`
  ),
  "kinetic-assemble": wrapSvg(
    `<rect x="12" y="9" width="8" height="8" rx="1.5" fill="#22D3EE"/><rect x="28" y="18" width="9" height="9" rx="1.5" fill="#38BDF8"/><rect x="44" y="9" width="8" height="8" rx="1.5" fill="#818CF8"/><path d="M19 16l6 4M45 16l-6 4M32 34v-5" stroke="#CBD5E1" stroke-width="1.4" stroke-linecap="round"/>`
  ),
  "text-wave-ripple": wrapSvg(
    `<circle cx="14" cy="25" r="3" fill="#38BDF8"/><circle cx="23" cy="18" r="3" fill="#22D3EE"/><circle cx="32" cy="14" r="3.4" fill="#A78BFA"/><circle cx="41" cy="19" r="3" fill="#22D3EE"/><circle cx="50" cy="26" r="3" fill="#38BDF8"/><path d="M14 25Q23 11 32 14T50 26" stroke="#22D3EE" stroke-opacity="0.45" stroke-width="1.3"/>`
  ),
  "gradient-sweep": wrapSvg(
    `<defs><linearGradient id="gs1" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#38BDF8"/><stop offset="50%" stop-color="#E879F9"/><stop offset="100%" stop-color="#FACC15"/></linearGradient></defs><text x="12" y="27" fill="url(#gs1)" font-size="16" font-weight="900" font-family="sans-serif">TEXT</text><line x1="18" y1="33" x2="48" y2="11" stroke="#FFFFFF" stroke-opacity="0.6" stroke-width="2"/>`
  ),
  "outline-to-fill": wrapSvg(
    `<text x="10" y="28" fill="none" stroke="#38BDF8" stroke-width="1.4" font-size="17" font-weight="900">A</text><text x="27" y="28" fill="#22D3EE" fill-opacity="0.45" stroke="#22D3EE" stroke-width="1.2" font-size="17" font-weight="900">A</text><text x="43" y="28" fill="#22D3EE" font-size="17" font-weight="900">A</text>`
  ),
  "neon-flicker": wrapSvg(
    `<rect x="11" y="11" width="42" height="22" rx="6" stroke="#EC4899" stroke-width="1.8" fill="#EC4899" fill-opacity="0.14"/><text x="19" y="26" fill="#F9A8D4" font-size="11" font-weight="900">GLOW</text><path d="M8 8l3 3M56 8l-3 3M8 36l3-3M56 36l-3-3" stroke="#F472B6" stroke-width="1.5" stroke-linecap="round"/>`
  ),
  "text-glitch": wrapSvg(
    `<text x="13" y="27" fill="#EF4444" fill-opacity="0.7" font-size="15" font-weight="900">GLCH</text><text x="17" y="27" fill="#06B6D4" fill-opacity="0.7" font-size="15" font-weight="900">GLCH</text><text x="15" y="27" fill="#FFFFFF" font-size="15" font-weight="900">GLCH</text><line x1="8" y1="21" x2="56" y2="21" stroke="#0B0D12" stroke-width="2"/>`
  ),
  "text-3d-flip": wrapSvg(
    `<polygon points="14,13 50,8 46,31 18,35" fill="#38BDF8" fill-opacity="0.24" stroke="#38BDF8" stroke-width="1.5"/><text x="21" y="26" fill="#E0F2FE" font-size="12" font-weight="900">3D</text><path d="M38 28c6 0 10-3 10-7" stroke="#22D3EE" stroke-width="1.5" stroke-linecap="round"/>`
  ),
  "handwriting-draw": wrapSvg(
    `<path d="M12 28c4-12 10-12 12 0 2 10 8-14 14-8 5 5 2 12 12 4" stroke="#22D3EE" stroke-width="2" stroke-linecap="round"/><path d="M48 22l5-9 3 2-5 9z" fill="#FACC15"/>`
  ),
  "letter-spacing-expand": wrapSvg(
    `<text x="10" y="25" fill="#E2E8F0" font-size="11" font-weight="800" letter-spacing="4">WIDE</text><path d="M16 32H8m0 0l2.5-2M8 32l2.5 2M48 32h8m0 0l-2.5-2M56 32l-2.5 2" stroke="#22D3EE" stroke-width="1.5" stroke-linecap="round"/>`
  ),

  // === 4. SCROLL-TRIGGERED (14) ===
  "scroll-fade-in": wrapSvg(
    `<rect x="48" y="8" width="4" height="28" rx="2" fill="#334155"/><rect x="48" y="13" width="4" height="10" rx="2" fill="#22D3EE"/><rect x="12" y="12" width="30" height="20" rx="4" fill="#22D3EE" fill-opacity="0.22" stroke="#22D3EE" stroke-width="1.5"/><path d="M27 36V28m0 0l-3 3m3-3l3 3" stroke="#38BDF8" stroke-width="1.5"/>`
  ),
  "scroll-slide-up": wrapSvg(
    `<rect x="49" y="8" width="4" height="28" rx="2" fill="#334155"/><rect x="49" y="18" width="4" height="10" rx="2" fill="#38BDF8"/><rect x="13" y="10" width="30" height="18" rx="4" fill="#38BDF8" fill-opacity="0.24" stroke="#38BDF8" stroke-width="1.6"/><path d="M28 36V29m-4 4l4-4 4 4" stroke="#22D3EE" stroke-width="1.7" stroke-linecap="round"/>`
  ),
  "scroll-zoom-in": wrapSvg(
    `<rect x="49" y="8" width="4" height="28" rx="2" fill="#334155"/><rect x="49" y="12" width="4" height="9" rx="2" fill="#22D3EE"/><rect x="14" y="10" width="28" height="24" rx="4" stroke="#22D3EE" stroke-width="1.6" fill="#22D3EE" fill-opacity="0.18"/><rect x="21" y="16" width="14" height="12" rx="2" stroke="#94A3B8" stroke-dasharray="2 2"/>`
  ),
  "scroll-blur-reveal": wrapSvg(
    `<circle cx="24" cy="22" r="10" fill="#38BDF8" fill-opacity="0.2" stroke="#38BDF8" stroke-dasharray="2 2"/><circle cx="38" cy="22" r="10" fill="#22D3EE" fill-opacity="0.34" stroke="#22D3EE" stroke-width="1.6"/><path d="M12 36h40" stroke="#475569" stroke-width="1.3"/>`
  ),
  "scroll-clip-mask": wrapSvg(
    `<rect x="12" y="9" width="40" height="26" rx="4" stroke="#475569" stroke-dasharray="3 2"/><polygon points="12,9 44,9 32,35 12,35" fill="#22D3EE" fill-opacity="0.28" stroke="#22D3EE" stroke-width="1.6"/>`
  ),
  "sticky-card-stack": wrapSvg(
    `<rect x="16" y="7" width="32" height="14" rx="3" fill="#1E293B" stroke="#64748B"/><rect x="14" y="13" width="36" height="15" rx="3" fill="#0F172A" stroke="#38BDF8"/><rect x="12" y="19" width="40" height="17" rx="4" fill="#22D3EE" fill-opacity="0.24" stroke="#22D3EE" stroke-width="1.6"/>`
  ),
  "expanding-scroll-card": wrapSvg(
    `<rect x="20" y="12" width="24" height="20" rx="3" stroke="#64748B" stroke-dasharray="2 2"/><rect x="10" y="8" width="44" height="28" rx="5" fill="#22D3EE" fill-opacity="0.18" stroke="#22D3EE" stroke-width="1.6"/><path d="M18 22H12m34 0h6" stroke="#38BDF8" stroke-width="1.6" stroke-linecap="round"/>`
  ),
  "scroll-word-highlight": wrapSvg(
    `<rect x="10" y="11" width="18" height="8" rx="2" fill="#FACC15" fill-opacity="0.85"/><rect x="31" y="11" width="23" height="8" rx="2" fill="#334155"/><rect x="10" y="24" width="26" height="8" rx="2" fill="#334155"/><rect x="39" y="24" width="15" height="8" rx="2" fill="#334155"/>`
  ),
  "scroll-horizontal-slide": wrapSvg(
    `<rect x="8" y="12" width="20" height="20" rx="4" fill="#22D3EE" fill-opacity="0.24" stroke="#22D3EE" stroke-width="1.5"/><rect x="32" y="12" width="20" height="20" rx="4" fill="#38BDF8" fill-opacity="0.15" stroke="#38BDF8"/><path d="M22 37h20m0 0l-3-2.5M42 37l-3 2.5" stroke="#22D3EE" stroke-width="1.6" stroke-linecap="round"/>`
  ),
  "parallax-lift": wrapSvg(
    `<rect x="12" y="16" width="24" height="18" rx="3" fill="#1E293B" stroke="#64748B"/><rect x="26" y="8" width="26" height="20" rx="4" fill="#22D3EE" fill-opacity="0.28" stroke="#22D3EE" stroke-width="1.6"/><path d="M56 30V14m0 0l-2.5 3M56 14l2.5 3" stroke="#38BDF8" stroke-width="1.5" stroke-linecap="round"/>`
  ),
  "scroll-perspective-tilt": wrapSvg(
    `<polygon points="15,10 49,13 53,34 11,31" fill="#22D3EE" fill-opacity="0.24" stroke="#22D3EE" stroke-width="1.6"/><path d="M18 22h28" stroke="#38BDF8" stroke-opacity="0.6" stroke-width="1.3"/>`
  ),
  "curtain-reveal": wrapSvg(
    `<rect x="11" y="9" width="42" height="26" rx="4" stroke="#475569" stroke-width="1.3"/><rect x="11" y="9" width="16" height="26" rx="2" fill="#38BDF8" fill-opacity="0.35"/><rect x="37" y="9" width="16" height="26" rx="2" fill="#38BDF8" fill-opacity="0.35"/><path d="M29 22h-4m10 0h4" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round"/>`
  ),
  "scroll-counter-pop": wrapSvg(
    `<rect x="12" y="11" width="40" height="22" rx="6" fill="#10B981" fill-opacity="0.2" stroke="#10B981" stroke-width="1.6"/><text x="20" y="26" fill="#34D399" font-size="12" font-weight="900">+99</text>`
  ),
  "scroll-rotate-unfold": wrapSvg(
    `<rect x="18" y="10" width="28" height="24" rx="4" stroke="#475569" stroke-dasharray="2 2"/><rect x="19" y="11" width="26" height="22" rx="4" transform="rotate(-12 32 22)" fill="#22D3EE" fill-opacity="0.24" stroke="#22D3EE" stroke-width="1.6"/>`
  ),

  // === 5. IMAGE & PHOTO (12) ===
  "ken-burns": wrapSvg(
    `<rect x="10" y="8" width="44" height="28" rx="4" fill="#0F172A" stroke="#38BDF8" stroke-width="1.5"/><path d="M14 31l10-10 7 6 8-10 11 14H14z" fill="#22D3EE" fill-opacity="0.3"/><rect x="18" y="12" width="22" height="14" stroke="#FACC15" stroke-dasharray="2 2"/><path d="M40 26l6 5" stroke="#FACC15" stroke-width="1.6" stroke-linecap="round"/>`
  ),
  "diagonal-curtain": wrapSvg(
    `<rect x="11" y="9" width="42" height="26" rx="4" stroke="#475569"/><polygon points="11,9 43,9 23,35 11,35" fill="#22D3EE" fill-opacity="0.35" stroke="#22D3EE" stroke-width="1.6"/><line x1="43" y1="7" x2="22" y2="37" stroke="#FFFFFF" stroke-width="1.6"/>`
  ),
  "zoom-hover-lift": wrapSvg(
    `<rect x="16" y="12" width="32" height="22" rx="4" stroke="#64748B" stroke-dasharray="2 2"/><rect x="12" y="7" width="40" height="24" rx="5" fill="#22D3EE" fill-opacity="0.24" stroke="#22D3EE" stroke-width="1.6"/><circle cx="24" cy="16" r="3" fill="#FACC15"/><path d="M17 27l9-8 6 5 7-7 9 10" stroke="#38BDF8" stroke-width="1.4"/>`
  ),
  "tilt-3d-hover": wrapSvg(
    `<polygon points="16,9 51,14 47,35 12,30" fill="#A78BFA" fill-opacity="0.25" stroke="#A78BFA" stroke-width="1.6"/><circle cx="48" cy="14" r="3" fill="#22D3EE"/><path d="M44 26l4-2-1-4" stroke="#E2E8F0" stroke-width="1.5" stroke-linecap="round"/>`
  ),
  "dual-layer-reveal": wrapSvg(
    `<rect x="10" y="9" width="34" height="22" rx="4" fill="#38BDF8" fill-opacity="0.3" stroke="#38BDF8" stroke-width="1.5"/><rect x="20" y="13" width="34" height="22" rx="4" fill="#0F172A" fill-opacity="0.7" stroke="#22D3EE" stroke-width="1.5"/><path d="M26 30l8-8 6 5 8-7" stroke="#22D3EE" stroke-width="1.5"/>`
  ),
  "dual-split-reveal": wrapSvg(
    `<rect x="10" y="9" width="19" height="26" rx="3" fill="#22D3EE" fill-opacity="0.28" stroke="#22D3EE" stroke-width="1.5"/><rect x="35" y="9" width="19" height="26" rx="3" fill="#38BDF8" fill-opacity="0.28" stroke="#38BDF8" stroke-width="1.5"/><line x1="32" y1="6" x2="32" y2="38" stroke="#FFFFFF" stroke-width="1.5"/>`
  ),
  "shimmer-sweep": wrapSvg(
    `<rect x="11" y="9" width="42" height="26" rx="4" fill="#1E293B" stroke="#38BDF8" stroke-width="1.5"/><polygon points="24,9 36,9 26,35 14,35" fill="#FFFFFF" fill-opacity="0.35"/><path d="M44 15l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#FACC15"/>`
  ),
  "lens-blur-focus": wrapSvg(
    `<circle cx="32" cy="22" r="15" stroke="#475569" stroke-dasharray="3 2" stroke-width="1.5"/><circle cx="32" cy="22" r="9" stroke="#22D3EE" stroke-width="1.8" fill="#22D3EE" fill-opacity="0.18"/><circle cx="32" cy="22" r="3" fill="#38BDF8"/>`
  ),
  "glitch-photo": wrapSvg(
    `<rect x="13" y="10" width="38" height="24" rx="3" stroke="#EF4444" stroke-opacity="0.75" stroke-width="1.4"/><rect x="17" y="10" width="38" height="24" rx="3" stroke="#06B6D4" stroke-opacity="0.8" stroke-width="1.4"/><line x1="9" y1="19" x2="55" y2="19" stroke="#F8FAFC" stroke-width="2"/><line x1="15" y1="26" x2="51" y2="26" stroke="#22D3EE" stroke-width="1.6"/>`
  ),
  "wave-warp": wrapSvg(
    `<path d="M11 12q10-4 21 0t21 0v20q-10 4-21 0t-21 0z" fill="#22D3EE" fill-opacity="0.22" stroke="#22D3EE" stroke-width="1.6"/><path d="M15 22q8-4 17 0t17 0" stroke="#38BDF8" stroke-width="1.4"/>`
  ),
  "iris-circle-reveal": wrapSvg(
    `<rect x="11" y="9" width="42" height="26" rx="4" stroke="#475569" stroke-dasharray="2 2"/><circle cx="32" cy="22" r="11" fill="#22D3EE" fill-opacity="0.28" stroke="#22D3EE" stroke-width="1.8"/><path d="M32 11l4 7M43 22l-7 4M32 33l-4-7M21 22l7-4" stroke="#38BDF8" stroke-width="1.2"/>`
  ),
  "film-grain-fade": wrapSvg(
    `<rect x="12" y="9" width="40" height="26" rx="4" fill="#1E293B" stroke="#F59E0B" stroke-width="1.5"/><circle cx="22" cy="18" r="1.4" fill="#FDE047"/><circle cx="34" cy="15" r="1.4" fill="#FDE047"/><circle cx="42" cy="25" r="1.4" fill="#FDE047"/><circle cx="26" cy="28" r="1.4" fill="#FDE047"/><circle cx="38" cy="21" r="1.8" fill="#F59E0B"/>`
  ),

  // === 6. INTERACTIVE & BUTTONS (10) ===
  "magnetic-pull": wrapSvg(
    `<path d="M22 14v10a10 10 0 0 0 20 0V14" stroke="#EF4444" stroke-width="4" stroke-linecap="round"/><path d="M22 12v4M42 12v4" stroke="#CBD5E1" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="11" r="3" fill="#22D3EE"/>`
  ),
  "ripple-click": wrapSvg(
    `<circle cx="32" cy="22" r="15" stroke="#22D3EE" stroke-opacity="0.35" stroke-width="1.3"/><circle cx="32" cy="22" r="10" stroke="#22D3EE" stroke-opacity="0.7" stroke-width="1.5"/><polygon points="33,22 39,34 42,30 46,32" fill="#FFFFFF" stroke="#0F172A" stroke-width="0.8"/>`
  ),
  "hover-scale-glow": wrapSvg(
    `<rect x="13" y="13" width="38" height="18" rx="9" fill="#22D3EE" fill-opacity="0.28" stroke="#22D3EE" stroke-width="1.8"/><rect x="10" y="10" width="44" height="24" rx="12" stroke="#38BDF8" stroke-opacity="0.4" stroke-width="2"/><line x1="22" y1="22" x2="42" y2="22" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>`
  ),
  "border-draw": wrapSvg(
    `<rect x="13" y="11" width="38" height="22" rx="5" stroke="#334155" stroke-width="1.4"/><path d="M13 16v-2a3 3 0 0 1 3-3h32a3 3 0 0 1 3 3v14" stroke="#22D3EE" stroke-width="2" stroke-linecap="round"/><circle cx="51" cy="28" r="2.2" fill="#FACC15"/>`
  ),
  "icon-bounce": wrapSvg(
    `<rect x="12" y="13" width="40" height="18" rx="6" fill="#1E293B" stroke="#475569" stroke-width="1.4"/><line x1="18" y1="22" x2="34" y2="22" stroke="#CBD5E1" stroke-width="2" stroke-linecap="round"/><path d="M40 19l4-4 4 4m-4-4v11" stroke="#22D3EE" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`
  ),
  "spring-push": wrapSvg(
    `<rect x="16" y="14" width="32" height="16" rx="5" fill="#22D3EE" fill-opacity="0.24" stroke="#22D3EE" stroke-width="1.6"/><path d="M22 35l4-3 4 3 4-3 4 3 4-3" stroke="#38BDF8" stroke-width="1.5" stroke-linecap="round"/>`
  ),
  "floating-shadow": wrapSvg(
    `<ellipse cx="32" cy="35" rx="18" ry="3.5" fill="#22D3EE" fill-opacity="0.38"/><rect x="16" y="10" width="32" height="17" rx="5" fill="#1E293B" stroke="#38BDF8" stroke-width="1.6"/>`
  ),
  "liquid-morph": wrapSvg(
    `<path d="M18 14c7-5 21-3 28 2s5 15-4 18-23 2-27-5-4-10 3-15z" fill="#EC4899" fill-opacity="0.26" stroke="#F472B6" stroke-width="1.6"/><circle cx="28" cy="21" r="2.5" fill="#FFFFFF" fill-opacity="0.7"/>`
  ),
  "sheen-swipe": wrapSvg(
    `<rect x="12" y="13" width="40" height="18" rx="9" fill="#0F172A" stroke="#38BDF8" stroke-width="1.5"/><polygon points="27,13 35,13 28,31 20,31" fill="#FFFFFF" fill-opacity="0.45"/>`
  ),
  "press-tactile": wrapSvg(
    `<rect x="16" y="17" width="32" height="15" rx="5" fill="#334155"/><rect x="16" y="13" width="32" height="14" rx="5" fill="#22D3EE" fill-opacity="0.3" stroke="#22D3EE" stroke-width="1.6"/><path d="M32 6v5m-3-2l3 3 3-3" stroke="#FACC15" stroke-width="1.5" stroke-linecap="round"/>`
  ),
};

interface RawSpec {
  id: string;
  name: string;
  description: string;
  category: AnimationCategory;
  defaultTrigger?: AnimationTrigger;
  defaultDuration?: number;
  defaultEasing?: AnimationEasingId;
}

const RAW_SPECS: RawSpec[] = [
  // Category 1: Entrance (16)
  { id: "fade-in", name: "Fade In", description: "Smooth opacity dissolve", category: "entrance" },
  { id: "fade-in-up", name: "Fade In Up", description: "Rise with soft opacity fade", category: "entrance" },
  { id: "fade-in-down", name: "Fade In Down", description: "Drop in from above", category: "entrance" },
  { id: "fade-in-left", name: "Fade In Left", description: "Sweep in from left edge", category: "entrance" },
  { id: "fade-in-right", name: "Fade In Right", description: "Sweep in from right edge", category: "entrance" },
  { id: "slide-in-up", name: "Slide In Up", description: "Crisp upward glide entry", category: "entrance" },
  { id: "slide-in-down", name: "Slide In Down", description: "Crisp downward glide entry", category: "entrance" },
  { id: "slide-in-left", name: "Slide In Left", description: "Full track slide from left", category: "entrance" },
  { id: "slide-in-right", name: "Slide In Right", description: "Full track slide from right", category: "entrance" },
  { id: "zoom-in", name: "Zoom In", description: "Focal scale zoom entrance", category: "entrance", defaultEasing: "elastic" },
  { id: "scale-in", name: "Scale In", description: "Clean center pop-up", category: "entrance" },
  { id: "rotate-in", name: "Rotate In", description: "Angular spin entrance", category: "entrance" },
  { id: "flip-in-x", name: "Flip In X", description: "Horizontal 3D card flip", category: "entrance", defaultDuration: 0.8 },
  { id: "flip-in-y", name: "Flip In Y", description: "Vertical 3D card turn", category: "entrance", defaultDuration: 0.8 },
  { id: "bounce-in", name: "Bounce In", description: "Playful spring landing", category: "entrance", defaultEasing: "bounce", defaultDuration: 0.85 },
  { id: "light-speed-in", name: "Light Speed In", description: "Skewed velocity streak", category: "entrance" },

  // Category 2: Classic / Interaction (16)
  { id: "pulse", name: "Pulse", description: "Rhythmic scale attention", category: "classic", defaultDuration: 1.2 },
  { id: "flash", name: "Flash", description: "Sharp highlight blink", category: "classic", defaultDuration: 0.9 },
  { id: "shake", name: "Shake", description: "Alert horizontal rattle", category: "classic", defaultDuration: 0.65 },
  { id: "rubber-band", name: "Rubber Band", description: "Stretchy elastic snap", category: "classic", defaultEasing: "elastic", defaultDuration: 0.85 },
  { id: "swing", name: "Swing", description: "Top-pivot pendulum sway", category: "classic", defaultDuration: 0.9 },
  { id: "wobble", name: "Wobble", description: "Playful tilt & shift", category: "classic", defaultDuration: 0.9 },
  { id: "jello", name: "Jello", description: "Fluid skew bounce", category: "classic", defaultDuration: 0.9 },
  { id: "tada", name: "Tada", description: "Celebration twist & pop", category: "classic", defaultDuration: 0.9 },
  { id: "bounce", name: "Bounce", description: "Vertical spring hop", category: "classic", defaultDuration: 0.9 },
  { id: "floating-loop", name: "Floating Loop", description: "Continuous weightless drift", category: "classic", defaultDuration: 3.0, defaultEasing: "bezier" },
  { id: "heartbeat", name: "Heartbeat", description: "Double-beat pulse loop", category: "classic", defaultDuration: 1.3 },
  { id: "pop-in", name: "Pop In", description: "Snappy burst appearance", category: "classic", defaultEasing: "elastic", defaultDuration: 0.55 },
  { id: "roll-in", name: "Roll In", description: "Wheel roll arrival", category: "classic", defaultDuration: 0.8 },
  { id: "hinge", name: "Hinge", description: "Corner pin swing drop", category: "classic", defaultDuration: 1.2 },
  { id: "elastic-pop", name: "Elastic Pop", description: "Overshoot spring settle", category: "classic", defaultEasing: "elastic", defaultDuration: 0.8 },
  { id: "breathe-loop", name: "Breathe Loop", description: "Ambient slow scale glow", category: "classic", defaultDuration: 3.2, defaultEasing: "bezier" },

  // Category 3: Modern Typography & Text (16)
  { id: "char-reveal", name: "Character Reveal", description: "Staggered glyph entrance", category: "text", defaultDuration: 0.9 },
  { id: "word-reveal", name: "Word Reveal", description: "Word-by-word cadence rise", category: "text", defaultDuration: 0.85 },
  { id: "line-reveal", name: "Line Reveal", description: "Clean masked line sweep", category: "text", defaultDuration: 0.8 },
  { id: "text-mask-reveal", name: "Text Mask Reveal", description: "Premium typography reveal", category: "text", defaultDuration: 0.85 },
  { id: "typewriter", name: "Typewriter", description: "Letter-by-letter typing", category: "text", defaultDuration: 1.6, defaultEasing: "linear" },
  { id: "text-scramble", name: "Text Scramble", description: "Matrix character decode", category: "text", defaultDuration: 1.2, defaultEasing: "linear" },
  { id: "text-morph", name: "Text Morph", description: "Blur-focus typographic shift", category: "text", defaultDuration: 0.85 },
  { id: "kinetic-assemble", name: "Kinetic Assemble", description: "Scattered glyphs lock in", category: "text", defaultDuration: 0.95, defaultEasing: "elastic" },
  { id: "text-wave-ripple", name: "Text Wave Ripple", description: "Fluid letter wave crest", category: "text", defaultDuration: 1.4 },
  { id: "gradient-sweep", name: "Gradient Sweep", description: "Shining spectrum flow", category: "text", defaultDuration: 2.0 },
  { id: "outline-to-fill", name: "Outline-to-Fill", description: "Stroke fills with ink", category: "text", defaultDuration: 1.0 },
  { id: "neon-flicker", name: "Neon Flicker", description: "Tube ignition glow", category: "text", defaultDuration: 1.3 },
  { id: "text-glitch", name: "Text Glitch", description: "RGB chromatic slice split", category: "text", defaultDuration: 0.7 },
  { id: "text-3d-flip", name: "3D Text Flip", description: "Perspective character flip", category: "text", defaultDuration: 0.9 },
  { id: "handwriting-draw", name: "Handwriting Draw", description: "Left-to-right ink brush", category: "text", defaultDuration: 1.3 },
  { id: "letter-spacing-expand", name: "Tracking Expand", description: "Cinematic letter breathing", category: "text", defaultDuration: 0.95 },

  // Category 4: Scroll-Triggered (14)
  { id: "scroll-fade-in", name: "Scroll Fade In", description: "Reveal smoothly on view", category: "scroll", defaultTrigger: "scroll" },
  { id: "scroll-slide-up", name: "Scroll Slide Up", description: "Lift into viewport", category: "scroll", defaultTrigger: "scroll" },
  { id: "scroll-zoom-in", name: "Scroll Zoom In", description: "Focus scale on scroll", category: "scroll", defaultTrigger: "scroll" },
  { id: "scroll-blur-reveal", name: "Scroll Blur Reveal", description: "Deblur crisp focus in view", category: "scroll", defaultTrigger: "scroll", defaultDuration: 0.85 },
  { id: "scroll-clip-mask", name: "Scroll Clip Mask Reveal", description: "Diagonal mask slice open", category: "scroll", defaultTrigger: "scroll", defaultDuration: 0.85 },
  { id: "sticky-card-stack", name: "Sticky Card Stack", description: "Layered deck card rise", category: "scroll", defaultTrigger: "scroll", defaultDuration: 0.9 },
  { id: "expanding-scroll-card", name: "Expanding Scroll Card", description: "Widen width on entrance", category: "scroll", defaultTrigger: "scroll", defaultDuration: 0.85 },
  { id: "scroll-word-highlight", name: "Scroll Word Highlight", description: "Accent highlight sweep", category: "scroll", defaultTrigger: "scroll", defaultDuration: 1.0 },
  { id: "scroll-horizontal-slide", name: "Scroll Horizontal Slide", description: "Track sideways arrival", category: "scroll", defaultTrigger: "scroll" },
  { id: "parallax-lift", name: "Parallax Lift", description: "Depth-reactive vertical shift", category: "scroll", defaultTrigger: "scroll", defaultDuration: 0.95 },
  { id: "scroll-perspective-tilt", name: "Scroll Perspective Tilt", description: "3D pitch settle on view", category: "scroll", defaultTrigger: "scroll", defaultDuration: 0.85 },
  { id: "curtain-reveal", name: "Curtain Reveal", description: "Split drape wipe unveil", category: "scroll", defaultTrigger: "scroll", defaultDuration: 0.9 },
  { id: "scroll-counter-pop", name: "Scroll Pop Scale", description: "Metric badge spring pop", category: "scroll", defaultTrigger: "scroll", defaultEasing: "elastic" },
  { id: "scroll-rotate-unfold", name: "Scroll Unfold", description: "Angled card straighten", category: "scroll", defaultTrigger: "scroll", defaultDuration: 0.85 },

  // Category 5: Image & Photo (12)
  { id: "ken-burns", name: "Ken Burns Pan & Zoom", description: "Slow cinematic photo pan", category: "image", defaultDuration: 4.0, defaultEasing: "linear" },
  { id: "diagonal-curtain", name: "Diagonal Curtain Clip", description: "Angled blade photo reveal", category: "image", defaultDuration: 0.95 },
  { id: "zoom-hover-lift", name: "Zoom Hover Lift", description: "Elevated card scale zoom", category: "image", defaultTrigger: "hover", defaultDuration: 0.45 },
  { id: "tilt-3d-hover", name: "3D Tilt Hover", description: "Pointer-reactive depth card", category: "image", defaultTrigger: "hover", defaultDuration: 0.35 },
  { id: "dual-layer-reveal", name: "Dual Layer Reveal", description: "Offset backing card unveil", category: "image", defaultDuration: 0.9 },
  { id: "dual-split-reveal", name: "Dual Split Reveal", description: "Center-out two-half wipe", category: "image", defaultDuration: 0.85 },
  { id: "shimmer-sweep", name: "Shimmer Sweep", description: "Glossy light glint pass", category: "image", defaultDuration: 1.4 },
  { id: "lens-blur-focus", name: "Lens Blur Focus", description: "Bokeh rack to razor sharp", category: "image", defaultDuration: 0.9 },
  { id: "glitch-photo", name: "Glitch Photo", description: "Digital frame slice jitter", category: "image", defaultDuration: 0.75 },
  { id: "wave-warp", name: "Wave Warp", description: "Liquid ripple photo settle", category: "image", defaultDuration: 1.0 },
  { id: "iris-circle-reveal", name: "Iris Circle Reveal", description: "Radial aperture open", category: "image", defaultDuration: 0.9 },
  { id: "film-grain-fade", name: "Cinema Exposure Reveal", description: "Warm highlight exposure fade", category: "image", defaultDuration: 1.0 },

  // Category 6: Interactive & Buttons (10)
  { id: "magnetic-pull", name: "Magnetic Pull", description: "Cursor-attracted micro lift", category: "interactive", defaultTrigger: "hover", defaultDuration: 0.35 },
  { id: "ripple-click", name: "Ripple Click", description: "Expanding tap shockwave", category: "interactive", defaultTrigger: "click", defaultDuration: 0.6 },
  { id: "hover-scale-glow", name: "Hover Scale Glow", description: "Crisp bloom & scale", category: "interactive", defaultTrigger: "hover", defaultDuration: 0.35 },
  { id: "border-draw", name: "Border Draw", description: "Animated perimeter trace", category: "interactive", defaultTrigger: "hover", defaultDuration: 0.65 },
  { id: "icon-bounce", name: "Icon Bounce", description: "Spring hop on hover", category: "interactive", defaultTrigger: "hover", defaultEasing: "bounce", defaultDuration: 0.55 },
  { id: "spring-push", name: "Spring Push", description: "Bouncy elastic squeeze", category: "interactive", defaultTrigger: "hover", defaultEasing: "elastic", defaultDuration: 0.45 },
  { id: "floating-shadow", name: "Floating Shadow", description: "Elevated drop shadow hover", category: "interactive", defaultTrigger: "hover", defaultDuration: 0.4 },
  { id: "liquid-morph", name: "Liquid Morph", description: "Organic blob border flex", category: "interactive", defaultTrigger: "hover", defaultDuration: 1.2 },
  { id: "sheen-swipe", name: "Sheen Swipe", description: "Diagonal glass glint swipe", category: "interactive", defaultTrigger: "hover", defaultDuration: 0.75 },
  { id: "press-tactile", name: "Tactile Press", description: "Physical button click press", category: "interactive", defaultTrigger: "click", defaultDuration: 0.35 },
];

const BASE_ANIMATION_PRESETS: AnimationPresetDef[] = RAW_SPECS.map((spec) => {
  const defaultTrigger: AnimationTrigger =
    spec.defaultTrigger ||
    (spec.category === "scroll"
      ? "scroll"
      : spec.category === "interactive"
      ? "hover"
      : "load");
  return {
    id: spec.id,
    name: spec.name,
    description: spec.description,
    category: spec.category,
    triggerOptions: ["load", "scroll", "scroll-scrub", "hover", "click"],
    defaultTrigger,
    defaultDuration: spec.defaultDuration ?? 0.75,
    defaultDelay: 0,
    defaultEasing: spec.defaultEasing ?? "ease-out",
    cssClass: `alif-anim-${spec.id}`,
    svgPreview: SVG_BY_ID[spec.id] || wrapSvg(`<circle cx="32" cy="22" r="10" stroke="#22D3EE"/>`),
  };
});

export const ANIMATION_PRESETS: AnimationPresetDef[] = [
  ...BASE_ANIMATION_PRESETS,
  ...ADVANCED_TEXT_PRESETS,
  ...WEBGL_IMAGE_PRESETS,
];

const PRESET_BY_ID = new Map<string, AnimationPresetDef>(
  ANIMATION_PRESETS.map((p) => [p.id, p])
);

export function getAnimationPreset(id: string | undefined | null): AnimationPresetDef | undefined {
  if (!id) return undefined;
  return PRESET_BY_ID.get(id);
}

export function isWebglImagePreset(id: string | undefined | null): boolean {
  return Boolean(id && WEBGL_FX_ID_SET.has(id));
}

export function createDefaultAnimationConfig(id: string): ElementAnimationConfig {
  const preset = getAnimationPreset(id);
  return {
    id,
    duration: preset?.defaultDuration ?? 0.75,
    delay: preset?.defaultDelay ?? 0,
    trigger: preset?.defaultTrigger ?? "load",
    easing: preset?.defaultEasing ?? "ease-out",
    once: true,
    intensity: 1,
    speed: 1,
    dirX: 0,
    dirY: 0,
    dirZ: 1,
  };
}

export function parseAnimationConfig(raw: string | null | undefined): ElementAnimationConfig | null {
  if (!raw || typeof raw !== "string") return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.id !== "string" || !getAnimationPreset(parsed.id)) {
      return null;
    }
    const validTriggers: AnimationTrigger[] = [
      "load",
      "scroll",
      "scroll-scrub",
      "hover",
      "click",
      "cursor",
    ];
    return {
      id: parsed.id,
      duration: typeof parsed.duration === "number" ? Math.max(0.1, Math.min(10, parsed.duration)) : 0.75,
      delay: typeof parsed.delay === "number" ? Math.max(0, Math.min(5, parsed.delay)) : 0,
      trigger: validTriggers.includes(parsed.trigger) ? parsed.trigger : "load",
      easing:
        parsed.easing === "elastic" ||
        parsed.easing === "bounce" ||
        parsed.easing === "linear" ||
        parsed.easing === "bezier" ||
        parsed.easing === "ease-out"
          ? parsed.easing
          : "ease-out",
      once: parsed.once !== false,
      intensity: typeof parsed.intensity === "number" ? Math.max(0, Math.min(2, parsed.intensity)) : 1,
      speed: typeof parsed.speed === "number" ? Math.max(0.25, Math.min(3, parsed.speed)) : 1,
      dirX: typeof parsed.dirX === "number" ? Math.max(-1, Math.min(1, parsed.dirX)) : 0,
      dirY: typeof parsed.dirY === "number" ? Math.max(-1, Math.min(1, parsed.dirY)) : 0,
      dirZ: typeof parsed.dirZ === "number" ? Math.max(-1, Math.min(1, parsed.dirZ)) : 1,
      customBezier:
        Array.isArray(parsed.customBezier) && parsed.customBezier.length === 4
          ? (parsed.customBezier.map(Number) as [number, number, number, number])
          : undefined,
    };
  } catch {
    return null;
  }
}

export function serializeAnimationConfig(cfg: ElementAnimationConfig | null): string {
  if (!cfg || !cfg.id) return "";
  const out: Record<string, unknown> = {
    id: cfg.id,
    duration: Number(cfg.duration.toFixed(2)),
    delay: Number(cfg.delay.toFixed(2)),
    trigger: cfg.trigger,
    easing: cfg.easing,
    once: cfg.once,
  };
  if (cfg.intensity !== undefined && cfg.intensity !== 1) out.intensity = Number(cfg.intensity.toFixed(2));
  if (cfg.speed !== undefined && cfg.speed !== 1) out.speed = Number(cfg.speed.toFixed(2));
  if (cfg.dirX) out.dirX = Number(cfg.dirX.toFixed(2));
  if (cfg.dirY) out.dirY = Number(cfg.dirY.toFixed(2));
  if (cfg.dirZ !== undefined && cfg.dirZ !== 1) out.dirZ = Number(cfg.dirZ.toFixed(2));
  if (cfg.customBezier) out.customBezier = cfg.customBezier.map((n) => Number(n.toFixed(2)));
  return JSON.stringify(out);
}

const KEYFRAMES_CSS = `
@keyframes alifFadeIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes alifFadeInUp { from { opacity: 0; transform: translate3d(0, 32px, 0); } to { opacity: 1; transform: translate3d(0,0,0); } }
@keyframes alifFadeInDown { from { opacity: 0; transform: translate3d(0, -32px, 0); } to { opacity: 1; transform: translate3d(0,0,0); } }
@keyframes alifFadeInLeft { from { opacity: 0; transform: translate3d(-36px, 0, 0); } to { opacity: 1; transform: translate3d(0,0,0); } }
@keyframes alifFadeInRight { from { opacity: 0; transform: translate3d(36px, 0, 0); } to { opacity: 1; transform: translate3d(0,0,0); } }
@keyframes alifSlideInUp { from { transform: translate3d(0, 56px, 0); opacity: 0.15; } to { transform: translate3d(0,0,0); opacity: 1; } }
@keyframes alifSlideInDown { from { transform: translate3d(0, -56px, 0); opacity: 0.15; } to { transform: translate3d(0,0,0); opacity: 1; } }
@keyframes alifSlideInLeft { from { transform: translate3d(-64px, 0, 0); opacity: 0.15; } to { transform: translate3d(0,0,0); opacity: 1; } }
@keyframes alifSlideInRight { from { transform: translate3d(64px, 0, 0); opacity: 0.15; } to { transform: translate3d(0,0,0); opacity: 1; } }
@keyframes alifZoomIn { from { opacity: 0; transform: scale3d(0.65, 0.65, 1); } to { opacity: 1; transform: scale3d(1,1,1); } }
@keyframes alifScaleIn { from { opacity: 0; transform: scale3d(0.84, 0.84, 1); } to { opacity: 1; transform: scale3d(1,1,1); } }
@keyframes alifRotateIn { from { opacity: 0; transform: rotate(-18deg) scale(0.86); } to { opacity: 1; transform: rotate(0deg) scale(1); } }
@keyframes alifFlipInX { from { opacity: 0; transform: perspective(700px) rotateX(68deg); } to { opacity: 1; transform: perspective(700px) rotateX(0deg); } }
@keyframes alifFlipInY { from { opacity: 0; transform: perspective(700px) rotateY(68deg); } to { opacity: 1; transform: perspective(700px) rotateY(0deg); } }
@keyframes alifBounceIn { 0% { opacity: 0; transform: scale(0.35); } 55% { opacity: 1; transform: scale(1.07); } 78% { transform: scale(0.95); } 100% { opacity: 1; transform: scale(1); } }
@keyframes alifLightSpeedIn { from { opacity: 0; transform: translate3d(80px,0,0) skewX(-22deg); } 65% { opacity: 1; transform: skewX(10deg); } to { transform: skewX(0deg); opacity: 1; } }

@keyframes alifPulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.07); } }
@keyframes alifFlash { 0%,50%,100% { opacity: 1; } 25%,75% { opacity: 0.18; } }
@keyframes alifShake { 0%,100% { transform: translateX(0); } 20%,60% { transform: translateX(-8px); } 40%,80% { transform: translateX(8px); } }
@keyframes alifRubberBand { 0%,100% { transform: scale3d(1,1,1); } 30% { transform: scale3d(1.2,0.8,1); } 45% { transform: scale3d(0.84,1.16,1); } 65% { transform: scale3d(1.08,0.92,1); } }
@keyframes alifSwing { 20% { transform: rotate(12deg); } 40% { transform: rotate(-9deg); } 60% { transform: rotate(5deg); } 80% { transform: rotate(-3deg); } 100% { transform: rotate(0deg); } }
@keyframes alifWobble { 0%,100% { transform: translateX(0) rotate(0deg); } 25% { transform: translateX(-10px) rotate(-4deg); } 50% { transform: translateX(8px) rotate(3deg); } 75% { transform: translateX(-5px) rotate(-2deg); } }
@keyframes alifJello { 0%,100% { transform: skewX(0) skewY(0); } 30% { transform: skewX(-10deg) skewY(-6deg); } 50% { transform: skewX(8deg) skewY(4deg); } 75% { transform: skewX(-4deg) skewY(-2deg); } }
@keyframes alifTada { 0%,100% { transform: scale(1) rotate(0); } 20% { transform: scale(0.92) rotate(-4deg); } 45%,65% { transform: scale(1.09) rotate(4deg); } 55%,75% { transform: scale(1.09) rotate(-4deg); } }
@keyframes alifBounce { 0%,100% { transform: translateY(0); } 40% { transform: translateY(-18px); } 65% { transform: translateY(-8px); } }
@keyframes alifFloatingLoop { 0%,100% { transform: translateY(0px); } 50% { transform: translateY(-10px); } }
@keyframes alifHeartbeat { 0%,100% { transform: scale(1); } 18% { transform: scale(1.12); } 32% { transform: scale(1); } 46% { transform: scale(1.08); } }
@keyframes alifPopIn { 0% { opacity: 0; transform: scale(0.4); } 70% { opacity: 1; transform: scale(1.09); } 100% { opacity: 1; transform: scale(1); } }
@keyframes alifRollIn { from { opacity: 0; transform: translateX(-60px) rotate(-90deg); } to { opacity: 1; transform: translateX(0) rotate(0); } }
@keyframes alifHinge { 0% { transform-origin: top left; transform: rotate(0deg); } 30% { transform-origin: top left; transform: rotate(24deg); } 65% { transform-origin: top left; transform: rotate(12deg); } 100% { transform: rotate(0deg); } }
@keyframes alifElasticPop { 0% { opacity: 0; transform: scale(0.6); } 60% { opacity: 1; transform: scale(1.1); } 80% { transform: scale(0.96); } 100% { opacity: 1; transform: scale(1); } }
@keyframes alifBreatheLoop { 0%,100% { transform: scale(1); opacity: 0.94; } 50% { transform: scale(1.035); opacity: 1; } }

@keyframes alifMaskReveal { from { clip-path: inset(0 0 100% 0); transform: translateY(16px); opacity: 0.2; } to { clip-path: inset(0 0 0 0); transform: translateY(0); opacity: 1; } }
@keyframes alifLineReveal { from { clip-path: inset(0 100% 0 0); opacity: 0.3; } to { clip-path: inset(0 0 0 0); opacity: 1; } }
@keyframes alifTextMorph { from { filter: blur(12px); letter-spacing: 0.14em; opacity: 0; } to { filter: blur(0px); letter-spacing: inherit; opacity: 1; } }
@keyframes alifGradientSweep { 0% { filter: hue-rotate(0deg) saturate(1.3); } 50% { filter: hue-rotate(60deg) brightness(1.18); } 100% { filter: hue-rotate(0deg) saturate(1); } }
@keyframes alifOutlineToFill { 0% { -webkit-text-stroke: 1.5px currentColor; opacity: 0.35; } 60% { opacity: 0.85; } 100% { -webkit-text-stroke: 0px transparent; opacity: 1; } }
@keyframes alifNeonFlicker { 0%,19%,23%,52%,100% { opacity: 1; text-shadow: 0 0 14px rgba(56,189,248,0.85); } 21%,25% { opacity: 0.38; text-shadow: none; } 54% { opacity: 0.72; } }
@keyframes alifTextGlitch { 0%,100% { text-shadow: none; transform: translate(0); } 20% { text-shadow: -3px 0 #ef4444, 3px 0 #22d3ee; transform: translate(-2px, 1px); } 45% { text-shadow: 3px 0 #ef4444, -3px 0 #22d3ee; transform: translate(2px, -1px); } 75% { text-shadow: -2px 0 #22d3ee; transform: translate(0); } }
@keyframes alifHandwritingDraw { from { clip-path: polygon(0 0, 0 0, 0 100%, 0 100%); opacity: 0.2; } to { clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%); opacity: 1; } }
@keyframes alifTrackingExpand { from { letter-spacing: -0.06em; opacity: 0; } to { letter-spacing: inherit; opacity: 1; } }
@keyframes alifWordHi { 0% { filter: brightness(0.8); } 45% { filter: brightness(1.35) drop-shadow(0 0 10px rgba(250,204,21,0.5)); } 100% { filter: brightness(1); } }

@keyframes alifScrollBlur { from { opacity: 0; filter: blur(14px); transform: translateY(18px); } to { opacity: 1; filter: blur(0px); transform: translateY(0); } }
@keyframes alifClipDiag { from { clip-path: polygon(0 0, 0 0, 0 100%, 0 100%); opacity: 0.15; } to { clip-path: polygon(0 0, 140% 0, 100% 100%, 0 100%); opacity: 1; } }
@keyframes alifExpandCard { from { transform: scaleX(0.76); opacity: 0.3; } to { transform: scaleX(1); opacity: 1; } }
@keyframes alifPerspTilt { from { opacity: 0; transform: perspective(800px) rotateX(18deg) rotateY(-8deg) translateY(20px); } to { opacity: 1; transform: perspective(800px) rotateX(0) rotateY(0) translateY(0); } }
@keyframes alifCurtain { from { clip-path: inset(0 50% 0 50%); opacity: 0.25; } to { clip-path: inset(0 0 0 0); opacity: 1; } }
@keyframes alifUnfold { from { opacity: 0; transform: perspective(700px) rotate(-8deg) rotateX(22deg); } to { opacity: 1; transform: perspective(700px) rotate(0) rotateX(0); } }

@keyframes alifKenBurns { 0% { transform: scale(1) translate(0, 0); } 50% { transform: scale(1.1) translate(-2%, -1.5%); } 100% { transform: scale(1) translate(0, 0); } }
@keyframes alifShimmerSweep { 0% { filter: brightness(1); } 45% { filter: brightness(1.32) contrast(1.08); } 100% { filter: brightness(1); } }
@keyframes alifIris { from { clip-path: circle(8% at 50% 50%); opacity: 0.25; } to { clip-path: circle(100% at 50% 50%); opacity: 1; } }
@keyframes alifWaveWarp { 0%,100% { transform: skewX(0deg) scale(1); } 30% { transform: skewX(4deg) scale(1.02); } 65% { transform: skewX(-4deg) scale(1.01); } }
@keyframes alifFilmExposure { from { opacity: 0; filter: brightness(1.85) sepia(0.35) contrast(0.85); } to { opacity: 1; filter: brightness(1) sepia(0) contrast(1); } }

@keyframes alifHoverGlow { 0%,100% { transform: scale(1); box-shadow: none; } 50% { transform: scale(1.05); box-shadow: 0 0 24px rgba(56,189,248,0.55); } }
@keyframes alifBorderDraw { 0% { box-shadow: inset 0 0 0 0 #22D3EE; } 50% { box-shadow: inset 0 0 0 2.5px #22D3EE; } 100% { box-shadow: inset 0 0 0 1px rgba(34,211,238,0.45); } }
@keyframes alifSpringPush { 0%,100% { transform: scale(1); } 40% { transform: scale(0.92); } 75% { transform: scale(1.05); } }
@keyframes alifFloatShadow { 0%,100% { transform: translateY(0); filter: drop-shadow(0 4px 8px rgba(0,0,0,0.2)); } 50% { transform: translateY(-6px); filter: drop-shadow(0 18px 22px rgba(0,0,0,0.42)); } }
@keyframes alifLiquidMorph { 0%,100% { border-radius: 16px; } 35% { border-radius: 28px 10px 26px 12px; } 70% { border-radius: 10px 28px 12px 26px; } }
@keyframes alifTactilePress { 0%,100% { transform: translateY(0) scale(1); } 40% { transform: translateY(3px) scale(0.96); } }
@keyframes alifCharItem { from { opacity: 0; transform: translateY(14px) scale(0.9); } to { opacity: 1; transform: translateY(0) scale(1); } }
@keyframes alifChar3D { from { opacity: 0; transform: perspective(400px) rotateX(85deg); } to { opacity: 1; transform: perspective(400px) rotateX(0); } }
@keyframes alifCharWave { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
@keyframes alifRippleDot { from { transform: translate(-50%, -50%) scale(0); opacity: 0.7; } to { transform: translate(-50%, -50%) scale(3.2); opacity: 0; } }
`;

const CSS_RULE_BY_ID: Record<string, string> = {
  "fade-in": "alifFadeIn",
  "fade-in-up": "alifFadeInUp",
  "fade-in-down": "alifFadeInDown",
  "fade-in-left": "alifFadeInLeft",
  "fade-in-right": "alifFadeInRight",
  "slide-in-up": "alifSlideInUp",
  "slide-in-down": "alifSlideInDown",
  "slide-in-left": "alifSlideInLeft",
  "slide-in-right": "alifSlideInRight",
  "zoom-in": "alifZoomIn",
  "scale-in": "alifScaleIn",
  "rotate-in": "alifRotateIn",
  "flip-in-x": "alifFlipInX",
  "flip-in-y": "alifFlipInY",
  "bounce-in": "alifBounceIn",
  "light-speed-in": "alifLightSpeedIn",
  "pulse": "alifPulse",
  "flash": "alifFlash",
  "shake": "alifShake",
  "rubber-band": "alifRubberBand",
  "swing": "alifSwing",
  "wobble": "alifWobble",
  "jello": "alifJello",
  "tada": "alifTada",
  "bounce": "alifBounce",
  "floating-loop": "alifFloatingLoop infinite",
  "heartbeat": "alifHeartbeat",
  "pop-in": "alifPopIn",
  "roll-in": "alifRollIn",
  "hinge": "alifHinge",
  "elastic-pop": "alifElasticPop",
  "breathe-loop": "alifBreatheLoop infinite",
  "text-mask-reveal": "alifMaskReveal",
  "line-reveal": "alifLineReveal",
  "text-morph": "alifTextMorph",
  "gradient-sweep": "alifGradientSweep",
  "outline-to-fill": "alifOutlineToFill",
  "neon-flicker": "alifNeonFlicker",
  "text-glitch": "alifTextGlitch",
  "handwriting-draw": "alifHandwritingDraw",
  "letter-spacing-expand": "alifTrackingExpand",
  "scroll-fade-in": "alifFadeIn",
  "scroll-slide-up": "alifFadeInUp",
  "scroll-zoom-in": "alifZoomIn",
  "scroll-blur-reveal": "alifScrollBlur",
  "scroll-clip-mask": "alifClipDiag",
  "sticky-card-stack": "alifFadeInUp",
  "expanding-scroll-card": "alifExpandCard",
  "scroll-word-highlight": "alifWordHi",
  "scroll-horizontal-slide": "alifFadeInLeft",
  "parallax-lift": "alifFadeInUp",
  "scroll-perspective-tilt": "alifPerspTilt",
  "curtain-reveal": "alifCurtain",
  "scroll-counter-pop": "alifElasticPop",
  "scroll-rotate-unfold": "alifUnfold",
  "ken-burns": "alifKenBurns",
  "diagonal-curtain": "alifClipDiag",
  "zoom-hover-lift": "alifZoomIn",
  "tilt-3d-hover": "alifPerspTilt",
  "dual-layer-reveal": "alifFadeInLeft",
  "dual-split-reveal": "alifCurtain",
  "shimmer-sweep": "alifShimmerSweep",
  "lens-blur-focus": "alifScrollBlur",
  "glitch-photo": "alifTextGlitch",
  "wave-warp": "alifWaveWarp",
  "iris-circle-reveal": "alifIris",
  "film-grain-fade": "alifFilmExposure",
  "magnetic-pull": "alifHoverGlow",
  "ripple-click": "alifSpringPush",
  "hover-scale-glow": "alifHoverGlow",
  "border-draw": "alifBorderDraw",
  "icon-bounce": "alifBounce",
  "spring-push": "alifSpringPush",
  "floating-shadow": "alifFloatShadow",
  "liquid-morph": "alifLiquidMorph",
  "sheen-swipe": "alifShimmerSweep",
  "press-tactile": "alifTactilePress",
};

export function ensureAnimationStyleInDoc(doc: Document): void {
  if (!doc || !doc.head) return;
  if (doc.getElementById("alif-anim-styles")) return;
  const styleEl = doc.createElement("style");
  styleEl.id = "alif-anim-styles";
  const classRules = ANIMATION_PRESETS.map((p) => {
    const kf = CSS_RULE_BY_ID[p.id] || "alifFadeIn";
    return `.alif-anim--${p.id}.alif-anim-play { animation: ${kf} var(--alif-dur, ${p.defaultDuration}s) var(--alif-ease, cubic-bezier(0.22,1,0.36,1)) var(--alif-delay, 0s) both; }`;
  }).join("\n");
  styleEl.textContent = `${KEYFRAMES_CSS}\n${classRules}\n.alif-anim-char { display: inline-block; will-change: transform, opacity; }\n.alif-anim-cursor { display: inline-block; margin-left: 2px; color: #22D3EE; animation: alifFlash 0.7s infinite; }`;
  doc.head.appendChild(styleEl);
}

const activeTimersByEl = new WeakMap<HTMLElement, number[]>();

export function stopAnimationOnDomElement(el: HTMLElement): void {
  const timers = activeTimersByEl.get(el);
  if (timers) {
    timers.forEach((id) => window.clearTimeout(id));
    activeTimersByEl.delete(el);
  }
  stopWebglImageFxOnDom(el);
  const origHtml = el.getAttribute("data-alif-anim-orig-html");
  if (origHtml !== null) {
    el.innerHTML = origHtml;
    el.removeAttribute("data-alif-anim-orig-html");
  }
  el.classList.remove("alif-anim-play");
  el.style.animation = "";
}

export function playAnimationOnDomElement(
  doc: Document,
  el: HTMLElement,
  cfg: ElementAnimationConfig
): void {
  ensureAnimationStyleInDoc(doc);
  stopAnimationOnDomElement(el);

  const effDuration = Number((cfg.duration / Math.max(0.25, cfg.speed ?? 1)).toFixed(2));
  const easeCss = resolveEasingCss(cfg.easing, cfg.customBezier);
  el.style.setProperty("--alif-dur", `${effDuration}s`);
  el.style.setProperty("--alif-delay", `${cfg.delay}s`);
  el.style.setProperty("--alif-ease", easeCss);

  const timers: number[] = [];
  const registerTimer = (id: number) => timers.push(id);

  // Check if it is a Pro WebGL / Shader Image effect
  if (WEBGL_FX_ID_SET.has(cfg.id)) {
    playWebglImageFxOnDom(doc, el, {
      id: cfg.id,
      intensity: cfg.intensity ?? 1,
      speed: cfg.speed ?? 1,
      dirX: cfg.dirX ?? 0,
      dirY: cfg.dirY ?? 0,
      dirZ: cfg.dirZ ?? 1,
      interactive: cfg.trigger === "cursor" || cfg.trigger === "hover",
      scrollScrub: cfg.trigger === "scroll-scrub",
      duration: effDuration,
      trigger: cfg.trigger === "click" ? "hover" : cfg.trigger,
    });
    return;
  }

  // Check if it is one of the 55 Advanced Kinetic / Letter / Word animations
  if (
    playAdvancedTextAnimation(
      doc,
      el,
      cfg.id,
      { duration: effDuration, delay: cfg.delay, easingCss: easeCss, intensity: cfg.intensity },
      registerTimer
    )
  ) {
    activeTimersByEl.set(el, timers);
    return;
  }

  const delayMs = Math.round(cfg.delay * 1000);
  const durMs = Math.round(effDuration * 1000);

  if (cfg.id === "typewriter") {
    const origText = el.textContent || "";
    if (!origText.trim()) return;
    el.setAttribute("data-alif-anim-orig-html", el.innerHTML);
    el.textContent = "";
    const cursor = doc.createElement("span");
    cursor.className = "alif-anim-cursor";
    cursor.textContent = "|";
    el.appendChild(cursor);
    const stepMs = Math.max(18, Math.round(durMs / Math.max(1, origText.length)));
    for (let i = 0; i < origText.length; i++) {
      const t = window.setTimeout(() => {
        if (!cursor.parentNode) return;
        cursor.before(doc.createTextNode(origText[i]));
      }, delayMs + i * stepMs);
      timers.push(t);
    }
    const endT = window.setTimeout(() => {
      cursor.remove();
      const origHtml = el.getAttribute("data-alif-anim-orig-html");
      if (origHtml !== null) {
        el.innerHTML = origHtml;
        el.removeAttribute("data-alif-anim-orig-html");
      }
    }, delayMs + origText.length * stepMs + 550);
    timers.push(endT);
    activeTimersByEl.set(el, timers);
    return;
  }

  if (cfg.id === "text-scramble") {
    const origText = el.textContent || "";
    if (!origText.trim()) return;
    const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#@$%&*";
    el.setAttribute("data-alif-anim-orig-html", el.innerHTML);
    const steps = 18;
    const interval = Math.max(20, Math.round(durMs / steps));
    for (let s = 0; s <= steps; s++) {
      const t = window.setTimeout(() => {
        const revealed = Math.floor((s / steps) * origText.length);
        let out = "";
        for (let i = 0; i < origText.length; i++) {
          if (i < revealed || origText[i] === " " || origText[i] === "\n") {
            out += origText[i];
          } else {
            out += glyphs[Math.floor(Math.random() * glyphs.length)];
          }
        }
        el.textContent = out;
        if (s === steps) {
          const origHtml = el.getAttribute("data-alif-anim-orig-html");
          if (origHtml !== null) {
            el.innerHTML = origHtml;
            el.removeAttribute("data-alif-anim-orig-html");
          }
        }
      }, delayMs + s * interval);
      timers.push(t);
    }
    activeTimersByEl.set(el, timers);
    return;
  }

  if (
    cfg.id === "char-reveal" ||
    cfg.id === "word-reveal" ||
    cfg.id === "kinetic-assemble" ||
    cfg.id === "text-wave-ripple" ||
    cfg.id === "text-3d-flip"
  ) {
    const origText = el.textContent || "";
    if (origText.trim() && el.children.length === 0) {
      el.setAttribute("data-alif-anim-orig-html", el.innerHTML);
      el.textContent = "";
      const parts =
        cfg.id === "word-reveal" ? origText.split(/(\s+)/) : origText.split("");
      const animName =
        cfg.id === "text-wave-ripple"
          ? "alifCharWave"
          : cfg.id === "text-3d-flip"
          ? "alifChar3D"
          : "alifCharItem";
      const total = Math.max(1, parts.length);
      const stagger = Math.min(70, Math.round((durMs * 0.55) / total));
      parts.forEach((part, idx) => {
        if (/^\s+$/.test(part)) {
          el.appendChild(doc.createTextNode(part));
          return;
        }
        const span = doc.createElement("span");
        span.className = "alif-anim-char";
        span.textContent = part;
        const offsetX =
          cfg.id === "kinetic-assemble" ? `${((idx % 5) - 2) * 14}px` : "0px";
        const offsetY =
          cfg.id === "kinetic-assemble" ? `${((idx % 3) - 1) * 16}px` : "12px";
        if (cfg.id === "kinetic-assemble") {
          span.style.transform = `translate(${offsetX}, ${offsetY})`;
        }
        span.style.animation = `${animName} ${Math.max(0.28, cfg.duration * 0.55).toFixed(2)}s ${resolveEasingCss(cfg.easing)} ${((delayMs + idx * stagger) / 1000).toFixed(3)}s both`;
        el.appendChild(span);
      });
      const endT = window.setTimeout(() => {
        const origHtml = el.getAttribute("data-alif-anim-orig-html");
        if (origHtml !== null) {
          el.innerHTML = origHtml;
          el.removeAttribute("data-alif-anim-orig-html");
        }
      }, delayMs + parts.length * stagger + Math.round(cfg.duration * 700));
      timers.push(endT);
      activeTimersByEl.set(el, timers);
      return;
    }
  }

  // Trigger CSS keyframe animation cleanly by reflowing .alif-anim-play
  el.classList.remove("alif-anim-play");
  void el.offsetWidth;
  el.classList.add("alif-anim", `alif-anim--${cfg.id}`, `alif-trig--${cfg.trigger}`, "alif-anim-play");
}
