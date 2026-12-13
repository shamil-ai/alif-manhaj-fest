import type { AnimationPresetDef } from "@/lib/siteEditor/animationRegistry";

function wrapTxtSvg(inner: string): string {
  return `<svg viewBox="0 0 64 44" width="64" height="44" xmlns="http://www.w3.org/2000/svg" fill="none">${inner}</svg>`;
}

export const ADVANCED_TEXT_PRESETS: AnimationPresetDef[] = [
  // ================= PACK A: ADVANCED KINETIC TYPOGRAPHY (18) =================
  {
    id: "var-font-weight-wave",
    name: "Variable Font Weight Wave",
    description: "Weight 200→900 ripple across chars",
    category: "kinetic-text",
    triggerOptions: ["load", "scroll", "hover", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.4,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--var-font-weight-wave",
    svgPreview: wrapTxtSvg(
      `<text x="8" y="28" fill="#64748B" font-size="16" font-weight="300">A</text><text x="20" y="28" fill="#38BDF8" font-size="16" font-weight="600">B</text><text x="32" y="28" fill="#22D3EE" font-size="17" font-weight="900">C</text><text x="45" y="28" fill="#38BDF8" font-size="16" font-weight="500">D</text><path d="M8 34Q32 29 56 34" stroke="#22D3EE" stroke-width="1.4"/>`
    ),
  },
  {
    id: "var-font-width-pulse",
    name: "Variable Font Width Pulse",
    description: "Horizontal stretch & width pulse",
    category: "kinetic-text",
    triggerOptions: ["load", "scroll", "hover", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.3,
    defaultDelay: 0,
    defaultEasing: "elastic",
    cssClass: "alif-anim--var-font-width-pulse",
    svgPreview: wrapTxtSvg(
      `<rect x="10" y="13" width="12" height="18" rx="2" stroke="#64748B" stroke-width="1.3"/><rect x="26" y="13" width="28" height="18" rx="3" fill="#22D3EE" fill-opacity="0.2" stroke="#22D3EE" stroke-width="1.6"/><path d="M30 22h20m-4-3l4 3-4 3" stroke="#38BDF8" stroke-width="1.5" stroke-linecap="round"/>`
    ),
  },
  {
    id: "perspective-distortion",
    name: "Perspective Distortion",
    description: "3D vanishing-point text warp",
    category: "kinetic-text",
    triggerOptions: ["load", "scroll", "hover", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.0,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--perspective-distortion",
    svgPreview: wrapTxtSvg(
      `<polygon points="10,16 54,8 50,36 14,29" fill="#A78BFA" fill-opacity="0.2" stroke="#A78BFA" stroke-width="1.5"/><text x="20" y="26" fill="#E9D5FF" font-size="12" font-weight="900">PRSP</text>`
    ),
  },
  {
    id: "3d-extruded-depth",
    name: "3D Extruded Depth",
    description: "Multi-layer stacked 3D shadow extrusion",
    category: "kinetic-text",
    triggerOptions: ["load", "scroll", "hover", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.1,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--3d-extruded-depth",
    svgPreview: wrapTxtSvg(
      `<text x="20" y="30" fill="#0E7490" font-size="18" font-weight="900">3D</text><text x="17" y="27" fill="#0891B2" font-size="18" font-weight="900">3D</text><text x="14" y="24" fill="#22D3EE" font-size="18" font-weight="900">3D</text><line x1="40" y1="14" x2="50" y2="24" stroke="#38BDF8" stroke-width="1.4" stroke-dasharray="2 2"/>`
    ),
  },
  {
    id: "liquid-typography",
    name: "Liquid Typography",
    description: "SVG feTurbulence molten fluid text",
    category: "kinetic-text",
    triggerOptions: ["load", "scroll", "hover", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.6,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--liquid-typography",
    svgPreview: wrapTxtSvg(
      `<path d="M12 24c4-9 10 8 15-1s10-9 14 1 9 7 11-2" stroke="#22D3EE" stroke-width="2.6" stroke-linecap="round"/><circle cx="22" cy="31" r="2.5" fill="#38BDF8"/><circle cx="42" cy="12" r="2" fill="#67E8F9"/>`
    ),
  },
  {
    id: "wave-distortion",
    name: "Wave Distortion",
    description: "Sinusoidal shear & vertical wave",
    category: "kinetic-text",
    triggerOptions: ["load", "scroll", "hover", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.4,
    defaultDelay: 0,
    defaultEasing: "linear",
    cssClass: "alif-anim--wave-distortion",
    svgPreview: wrapTxtSvg(
      `<path d="M8 15Q20 7 32 15T56 15" stroke="#38BDF8" stroke-width="1.7"/><path d="M8 23Q20 15 32 23T56 23" stroke="#22D3EE" stroke-width="2"/><path d="M8 31Q20 23 32 31T56 31" stroke="#818CF8" stroke-width="1.7"/>`
    ),
  },
  {
    id: "baseline-wave",
    name: "Baseline Wave",
    description: "Smooth undulation along baseline",
    category: "kinetic-text",
    triggerOptions: ["load", "scroll", "hover", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.3,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--baseline-wave",
    svgPreview: wrapTxtSvg(
      `<path d="M8 30Q20 18 32 28T56 24" stroke="#64748B" stroke-dasharray="2 2" stroke-width="1.3"/><text x="12" y="25" fill="#E2E8F0" font-size="11" font-weight="800">W</text><text x="23" y="20" fill="#22D3EE" font-size="11" font-weight="800">A</text><text x="34" y="24" fill="#38BDF8" font-size="11" font-weight="800">V</text><text x="45" y="19" fill="#A78BFA" font-size="11" font-weight="800">E</text>`
    ),
  },
  {
    id: "rotation-wave",
    name: "Rotation Wave",
    description: "Sequential character tilt ripple",
    category: "kinetic-text",
    triggerOptions: ["load", "scroll", "hover", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.2,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--rotation-wave",
    svgPreview: wrapTxtSvg(
      `<rect x="11" y="15" width="9" height="14" rx="2" transform="rotate(-18 15 22)" stroke="#38BDF8" stroke-width="1.5"/><rect x="27" y="14" width="9" height="14" rx="2" transform="rotate(14 31 21)" fill="#22D3EE" fill-opacity="0.24" stroke="#22D3EE" stroke-width="1.5"/><rect x="43" y="15" width="9" height="14" rx="2" transform="rotate(-10 47 22)" stroke="#A78BFA" stroke-width="1.5"/>`
    ),
  },
  {
    id: "elastic-stretch",
    name: "Elastic Stretch",
    description: "Rubbery squash & stretch spring",
    category: "kinetic-text",
    triggerOptions: ["load", "scroll", "hover", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.1,
    defaultDelay: 0,
    defaultEasing: "elastic",
    cssClass: "alif-anim--elastic-stretch",
    svgPreview: wrapTxtSvg(
      `<path d="M12 18c8-6 32-6 40 0v8c-8 6-32 6-40 0z" fill="#34D399" fill-opacity="0.2" stroke="#34D399" stroke-width="1.6"/><path d="M22 22h20M16 22l3-2v4zM48 22l-3-2v4z" stroke="#6EE7B7" stroke-width="1.4"/>`
    ),
  },
  {
    id: "compression-expansion",
    name: "Compression / Expansion",
    description: "Accordion letter-spacing & scale",
    category: "kinetic-text",
    triggerOptions: ["load", "scroll", "hover", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.1,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--compression-expansion",
    svgPreview: wrapTxtSvg(
      `<line x1="12" y1="10" x2="12" y2="34" stroke="#F59E0B" stroke-width="1.6"/><line x1="52" y1="10" x2="52" y2="34" stroke="#F59E0B" stroke-width="1.6"/><text x="20" y="26" fill="#FDE68A" font-size="13" font-weight="900">CMP</text><path d="M18 33h28" stroke="#FBBF24" stroke-width="1.5"/>`
    ),
  },
  {
    id: "gravity-drop-physics",
    name: "Gravity Drop Physics",
    description: "Weighted freefall with floor rebound",
    category: "kinetic-text",
    triggerOptions: ["load", "scroll", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.25,
    defaultDelay: 0,
    defaultEasing: "bounce",
    cssClass: "alif-anim--gravity-drop-physics",
    svgPreview: wrapTxtSvg(
      `<line x1="10" y1="36" x2="54" y2="36" stroke="#475569" stroke-width="1.5"/><path d="M20 8v18M32 10v22M44 12v16" stroke="#38BDF8" stroke-dasharray="2 2" stroke-width="1.4"/><circle cx="20" cy="30" r="3.5" fill="#22D3EE"/><circle cx="32" cy="32" r="3.5" fill="#F59E0B"/><circle cx="44" cy="29" r="3.5" fill="#A78BFA"/>`
    ),
  },
  {
    id: "magnetic-cursor-text",
    name: "Magnetic Cursor Repel",
    description: "Letters react dynamically to cursor",
    category: "kinetic-text",
    triggerOptions: ["cursor", "hover", "load"],
    defaultTrigger: "cursor",
    defaultDuration: 0.9,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--magnetic-cursor-text",
    svgPreview: wrapTxtSvg(
      `<polygon points="30,18 35,30 38,26 42,25" fill="#F8FAFC" stroke="#22D3EE" stroke-width="1.2"/><circle cx="16" cy="14" r="4" stroke="#38BDF8" stroke-width="1.5"/><circle cx="48" cy="14" r="4" stroke="#F472B6" stroke-width="1.5"/><path d="M21 17l5 3M43 17l-5 3" stroke="#22D3EE" stroke-width="1.3" stroke-linecap="round"/>`
    ),
  },
  {
    id: "circular-motion-text",
    name: "Circular Motion Text",
    description: "Letters sweep along circular arc",
    category: "kinetic-text",
    triggerOptions: ["load", "scroll", "hover"],
    defaultTrigger: "load",
    defaultDuration: 1.6,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--circular-motion-text",
    svgPreview: wrapTxtSvg(
      `<circle cx="32" cy="22" r="14" stroke="#334155" stroke-dasharray="3 2" stroke-width="1.3"/><text x="28" y="11" fill="#22D3EE" font-size="8" font-weight="900">A</text><text x="44" y="24" fill="#38BDF8" font-size="8" font-weight="900">B</text><text x="28" y="38" fill="#A78BFA" font-size="8" font-weight="900">C</text><text x="14" y="24" fill="#F472B6" font-size="8" font-weight="900">D</text>`
    ),
  },
  {
    id: "spiral-assemble-text",
    name: "Spiral Assemble",
    description: "Characters spiral inward to target",
    category: "kinetic-text",
    triggerOptions: ["load", "scroll", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.4,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--spiral-assemble-text",
    svgPreview: wrapTxtSvg(
      `<path d="M32 22c2-2 5 0 4 4-2 5-9 5-11 0-3-7 3-13 11-13 9 0 14 8 12 17" stroke="#A78BFA" stroke-width="1.7" stroke-linecap="round"/><text x="27" y="25" fill="#FDE68A" font-size="10" font-weight="900">S</text>`
    ),
  },
  {
    id: "orbit-text",
    name: "Orbit Text",
    description: "Characters orbit 3D ring center",
    category: "kinetic-text",
    triggerOptions: ["load", "hover", "scroll"],
    defaultTrigger: "load",
    defaultDuration: 2.2,
    defaultDelay: 0,
    defaultEasing: "linear",
    cssClass: "alif-anim--orbit-text",
    svgPreview: wrapTxtSvg(
      `<ellipse cx="32" cy="22" rx="22" ry="9" transform="rotate(-15 32 22)" stroke="#38BDF8" stroke-width="1.4"/><circle cx="32" cy="22" r="4" fill="#F59E0B"/><circle cx="14" cy="26" r="2.8" fill="#22D3EE"/><circle cx="50" cy="18" r="2.8" fill="#E879F9"/>`
    ),
  },
  {
    id: "pendulum-swing-text",
    name: "Pendulum Swing",
    description: "Top-anchored harmonic pendulum sway",
    category: "kinetic-text",
    triggerOptions: ["load", "hover", "scroll"],
    defaultTrigger: "load",
    defaultDuration: 1.5,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--pendulum-swing-text",
    svgPreview: wrapTxtSvg(
      `<circle cx="32" cy="6" r="2.5" fill="#F59E0B"/><line x1="32" y1="8" x2="20" y2="28" stroke="#64748B" stroke-width="1.4"/><line x1="32" y1="8" x2="44" y2="28" stroke="#64748B" stroke-dasharray="2 2" stroke-width="1.2"/><text x="15" y="34" fill="#22D3EE" font-size="11" font-weight="900">P</text><text x="41" y="34" fill="#38BDF8" fill-opacity="0.45" font-size="11" font-weight="900">P</text>`
    ),
  },
  {
    id: "bounce-physics-text",
    name: "Bounce Physics",
    description: "Elastic floor-squash letter bounce",
    category: "kinetic-text",
    triggerOptions: ["load", "scroll", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.2,
    defaultDelay: 0,
    defaultEasing: "bounce",
    cssClass: "alif-anim--bounce-physics-text",
    svgPreview: wrapTxtSvg(
      `<path d="M12 14Q20 35 28 19Q36 10 44 34Q48 24 54 31" stroke="#34D399" stroke-width="1.7" stroke-linecap="round"/><ellipse cx="28" cy="36" rx="7" ry="2" fill="#34D399" fill-opacity="0.35"/><text x="23" y="21" fill="#6EE7B7" font-size="11" font-weight="900">B</text>`
    ),
  },
  {
    id: "floating-letters",
    name: "Floating Letters",
    description: "Weightless staggered zero-G drift",
    category: "kinetic-text",
    triggerOptions: ["load", "hover", "scroll"],
    defaultTrigger: "load",
    defaultDuration: 2.4,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--floating-letters",
    svgPreview: wrapTxtSvg(
      `<text x="11" y="19" fill="#38BDF8" font-size="11" font-weight="900">F</text><text x="23" y="29" fill="#22D3EE" font-size="11" font-weight="900">L</text><text x="35" y="16" fill="#A78BFA" font-size="11" font-weight="900">O</text><text x="47" y="27" fill="#F472B6" font-size="11" font-weight="900">T</text><path d="M14 24v5M26 14v5M38 22v5" stroke="#64748B" stroke-dasharray="2 2" stroke-width="1.1"/>`
    ),
  },

  // ================= PACK B: LETTER TRANSFORMATION ENGINE (20) =================
  {
    id: "letter-morphing",
    name: "Letter Morphing",
    description: "Glyph blur-to-crisp morph transition",
    category: "letter-fx",
    triggerOptions: ["load", "scroll", "hover", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.1,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--letter-morphing",
    svgPreview: wrapTxtSvg(
      `<text x="10" y="27" fill="#64748B" font-size="15" font-weight="900">X</text><path d="M24 22h14m-4-3l4 3-4 3" stroke="#A78BFA" stroke-width="1.6" stroke-linecap="round"/><text x="43" y="27" fill="#22D3EE" font-size="15" font-weight="900">A</text>`
    ),
  },
  {
    id: "seq-3d-flip",
    name: "Sequential 3D Flip",
    description: "Ordered 3D card flip per character",
    category: "letter-fx",
    triggerOptions: ["load", "scroll", "hover", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.1,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--seq-3d-flip",
    svgPreview: wrapTxtSvg(
      `<polygon points="10,12 22,10 22,34 10,32" fill="#22D3EE" fill-opacity="0.28" stroke="#22D3EE" stroke-width="1.4"/><polygon points="27,10 38,13 38,31 27,34" fill="#38BDF8" fill-opacity="0.18" stroke="#38BDF8" stroke-width="1.4"/><rect x="43" y="13" width="11" height="18" rx="2" stroke="#64748B" stroke-dasharray="2 2"/>`
    ),
  },
  {
    id: "rand-3d-flip",
    name: "Random 3D Flip",
    description: "Randomized multi-axis character flips",
    category: "letter-fx",
    triggerOptions: ["load", "scroll", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.2,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--rand-3d-flip",
    svgPreview: wrapTxtSvg(
      `<polygon points="10,14 21,10 23,32 12,35" fill="#E879F9" fill-opacity="0.25" stroke="#E879F9" stroke-width="1.4"/><polygon points="28,11 39,16 37,35 26,30" fill="#38BDF8" fill-opacity="0.25" stroke="#38BDF8" stroke-width="1.4"/><polygon points="44,10 54,14 52,32 42,35" fill="#F59E0B" fill-opacity="0.25" stroke="#F59E0B" stroke-width="1.4"/>`
    ),
  },
  {
    id: "seq-rotate",
    name: "Sequential Rotate",
    description: "Domino-order character spin-in",
    category: "letter-fx",
    triggerOptions: ["load", "scroll", "hover", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.0,
    defaultDelay: 0,
    defaultEasing: "elastic",
    cssClass: "alif-anim--seq-rotate",
    svgPreview: wrapTxtSvg(
      `<text x="11" y="27" fill="#22D3EE" font-size="14" font-weight="900">1</text><text x="27" y="27" fill="#38BDF8" font-size="14" font-weight="900" transform="rotate(24 31 22)">2</text><text x="44" y="27" fill="#818CF8" font-size="14" font-weight="900" transform="rotate(52 48 22)">3</text>`
    ),
  },
  {
    id: "rand-rotate",
    name: "Random Rotate",
    description: "Jittered chaotic angular settle",
    category: "letter-fx",
    triggerOptions: ["load", "scroll", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.0,
    defaultDelay: 0,
    defaultEasing: "elastic",
    cssClass: "alif-anim--rand-rotate",
    svgPreview: wrapTxtSvg(
      `<text x="11" y="25" fill="#F472B6" font-size="13" font-weight="900" transform="rotate(-30 15 21)">R</text><text x="28" y="26" fill="#FACC15" font-size="13" font-weight="900" transform="rotate(38 32 22)">N</text><text x="45" y="25" fill="#22D3EE" font-size="13" font-weight="900" transform="rotate(-19 49 21)">D</text>`
    ),
  },
  {
    id: "letter-scatter",
    name: "Letter Scatter",
    description: "Letters disperse outward into space",
    category: "letter-fx",
    triggerOptions: ["load", "scroll", "hover", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.1,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--letter-scatter",
    svgPreview: wrapTxtSvg(
      `<text x="9" y="13" fill="#38BDF8" font-size="10" font-weight="900">A</text><text x="47" y="12" fill="#F472B6" font-size="10" font-weight="900">B</text><text x="13" y="37" fill="#FACC15" font-size="10" font-weight="900">C</text><text x="49" y="36" fill="#34D399" font-size="10" font-weight="900">D</text><path d="M27 20l-8-5M37 20l8-5M27 25l-7 7M37 25l8 7" stroke="#94A3B8" stroke-width="1.3" stroke-linecap="round"/>`
    ),
  },
  {
    id: "letter-assemble",
    name: "Letter Assemble",
    description: "Scattered glyphs snap into alignment",
    category: "letter-fx",
    triggerOptions: ["load", "scroll", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.2,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--letter-assemble",
    svgPreview: wrapTxtSvg(
      `<path d="M12 10l11 9M52 10l-11 9M12 34l11-9M52 34l-11-9" stroke="#22D3EE" stroke-width="1.4" stroke-linecap="round"/><rect x="23" y="16" width="18" height="12" rx="3" fill="#22D3EE" fill-opacity="0.25" stroke="#22D3EE" stroke-width="1.5"/>`
    ),
  },
  {
    id: "letter-disassemble",
    name: "Letter Disassemble",
    description: "Text breaks apart along vectors",
    category: "letter-fx",
    triggerOptions: ["load", "hover", "click"],
    defaultTrigger: "hover",
    defaultDuration: 1.0,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--letter-disassemble",
    svgPreview: wrapTxtSvg(
      `<rect x="19" y="16" width="10" height="12" rx="2" stroke="#64748B" stroke-dasharray="2 2"/><rect x="35" y="16" width="10" height="12" rx="2" stroke="#64748B" stroke-dasharray="2 2"/><path d="M17 18L9 11M47 18l8-7M17 26l-8 7M47 26l8 7" stroke="#F87171" stroke-width="1.6" stroke-linecap="round"/>`
    ),
  },
  {
    id: "letter-explosion",
    name: "Letter Explosion",
    description: "High-velocity radial burst of chars",
    category: "letter-fx",
    triggerOptions: ["load", "hover", "click"],
    defaultTrigger: "click",
    defaultDuration: 1.1,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--letter-explosion",
    svgPreview: wrapTxtSvg(
      `<circle cx="32" cy="22" r="4" fill="#F97316"/><path d="M32 6v7M32 31v7M14 22h9M41 22h9M19 10l6 6M45 10l-6 6M19 34l6-6M45 34l-6-6" stroke="#FB923C" stroke-width="1.7" stroke-linecap="round"/>`
    ),
  },
  {
    id: "letter-implosion",
    name: "Letter Implosion",
    description: "Reverse explosion sucking glyphs inward",
    category: "letter-fx",
    triggerOptions: ["load", "scroll", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.0,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--letter-implosion",
    svgPreview: wrapTxtSvg(
      `<circle cx="32" cy="22" r="6" stroke="#22D3EE" stroke-width="1.6" fill="#22D3EE" fill-opacity="0.2"/><path d="M14 10l10 7m0 0l-4 0m4 0l0-4M50 10L40 17m0 0h4m-4 0v-4M14 34l10-7M50 34l-10-7" stroke="#38BDF8" stroke-width="1.5" stroke-linecap="round"/>`
    ),
  },
  {
    id: "letter-shatter",
    name: "Letter Shatter",
    description: "Glass-shard angular fracture pieces",
    category: "letter-fx",
    triggerOptions: ["load", "hover", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.1,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--letter-shatter",
    svgPreview: wrapTxtSvg(
      `<polygon points="15,12 31,14 26,24" fill="#38BDF8" fill-opacity="0.35" stroke="#38BDF8"/><polygon points="34,10 49,16 39,25" fill="#E0F2FE" fill-opacity="0.28" stroke="#22D3EE"/><polygon points="20,27 36,26 28,36" fill="#818CF8" fill-opacity="0.35" stroke="#818CF8"/>`
    ),
  },
  {
    id: "particle-formation",
    name: "Particle Formation",
    description: "Glowing micro-dots condense into letters",
    category: "letter-fx",
    triggerOptions: ["load", "scroll", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.35,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--particle-formation",
    svgPreview: wrapTxtSvg(
      `<circle cx="14" cy="14" r="1.6" fill="#22D3EE"/><circle cx="19" cy="28" r="1.4" fill="#38BDF8"/><circle cx="24" cy="18" r="1.8" fill="#A78BFA"/><circle cx="16" cy="21" r="1.3" fill="#67E8F9"/><text x="34" y="28" fill="#E2E8F0" font-size="16" font-weight="900">P</text><path d="M26 22h6" stroke="#22D3EE" stroke-width="1.4"/>`
    ),
  },
  {
    id: "particle-dissolve",
    name: "Particle Dissolve",
    description: "Text evaporates into drifting sparks",
    category: "letter-fx",
    triggerOptions: ["load", "hover", "click"],
    defaultTrigger: "hover",
    defaultDuration: 1.25,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--particle-dissolve",
    svgPreview: wrapTxtSvg(
      `<text x="12" y="28" fill="#E2E8F0" font-size="16" font-weight="900">D</text><circle cx="33" cy="16" r="1.7" fill="#F472B6"/><circle cx="40" cy="22" r="1.5" fill="#FACC15"/><circle cx="48" cy="14" r="1.3" fill="#38BDF8"/><circle cx="44" cy="29" r="1.6" fill="#22D3EE"/><circle cx="52" cy="25" r="1.2" fill="#A78BFA"/>`
    ),
  },
  {
    id: "falling-gravity-letters",
    name: "Falling Gravity Letters",
    description: "Heavy letters tumble & stack down",
    category: "letter-fx",
    triggerOptions: ["load", "scroll", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.3,
    defaultDelay: 0,
    defaultEasing: "bounce",
    cssClass: "alif-anim--falling-gravity-letters",
    svgPreview: wrapTxtSvg(
      `<text x="12" y="16" fill="#38BDF8" font-size="11" font-weight="900" transform="rotate(-14 15 14)">F</text><text x="27" y="24" fill="#22D3EE" font-size="11" font-weight="900" transform="rotate(18 30 22)">A</text><text x="42" y="34" fill="#F59E0B" font-size="11" font-weight="900" transform="rotate(-8 45 32)">L</text><path d="M16 19v10M31 27v7" stroke="#64748B" stroke-dasharray="2 2"/>`
    ),
  },
  {
    id: "rolling-letters",
    name: "Rolling Letters",
    description: "360° rolling wheel entry per character",
    category: "letter-fx",
    triggerOptions: ["load", "scroll", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.15,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--rolling-letters",
    svgPreview: wrapTxtSvg(
      `<circle cx="38" cy="22" r="10" stroke="#22D3EE" stroke-width="1.6" fill="#22D3EE" fill-opacity="0.16"/><text x="34" y="26" fill="#E0F2FE" font-size="11" font-weight="900">R</text><path d="M10 32h42" stroke="#475569" stroke-width="1.4"/><path d="M14 22h11" stroke="#38BDF8" stroke-width="1.6" stroke-linecap="round"/>`
    ),
  },
  {
    id: "sliding-puzzle-letters",
    name: "Sliding Puzzle",
    description: "Grid tiles slide from alternating axes",
    category: "letter-fx",
    triggerOptions: ["load", "scroll", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.1,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--sliding-puzzle-letters",
    svgPreview: wrapTxtSvg(
      `<rect x="12" y="10" width="12" height="11" rx="2" fill="#22D3EE" fill-opacity="0.28" stroke="#22D3EE"/><rect x="26" y="10" width="12" height="11" rx="2" stroke="#64748B" stroke-dasharray="2 2"/><rect x="26" y="23" width="12" height="11" rx="2" fill="#38BDF8" fill-opacity="0.28" stroke="#38BDF8"/><rect x="40" y="23" width="12" height="11" rx="2" fill="#A78BFA" fill-opacity="0.28" stroke="#A78BFA"/>`
    ),
  },
  {
    id: "letter-swap",
    name: "Letter Swap",
    description: "Adjacent character pair arc swap",
    category: "letter-fx",
    triggerOptions: ["load", "hover", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.0,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--letter-swap",
    svgPreview: wrapTxtSvg(
      `<text x="15" y="27" fill="#22D3EE" font-size="14" font-weight="900">A</text><text x="41" y="27" fill="#F59E0B" font-size="14" font-weight="900">B</text><path d="M19 14Q32 6 45 14" stroke="#38BDF8" stroke-width="1.5" stroke-linecap="round"/><path d="M45 31Q32 39 19 31" stroke="#F59E0B" stroke-width="1.5" stroke-linecap="round"/>`
    ),
  },
  {
    id: "letter-shuffle",
    name: "Letter Shuffle",
    description: "Dynamic index permutation & settle",
    category: "letter-fx",
    triggerOptions: ["load", "hover", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.15,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--letter-shuffle",
    svgPreview: wrapTxtSvg(
      `<path d="M12 15h14l12 14h14M12 29h14l12-14h14" stroke="#34D399" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="15" r="2.2" fill="#22D3EE"/><circle cx="52" cy="29" r="2.2" fill="#F59E0B"/>`
    ),
  },
  {
    id: "letter-squeeze-stretch",
    name: "Letter Squeeze & Stretch",
    description: "Vertical squash into elastic snap",
    category: "letter-fx",
    triggerOptions: ["load", "hover", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.0,
    defaultDelay: 0,
    defaultEasing: "elastic",
    cssClass: "alif-anim--letter-squeeze-stretch",
    svgPreview: wrapTxtSvg(
      `<rect x="13" y="17" width="14" height="10" rx="3" fill="#F472B6" fill-opacity="0.25" stroke="#F472B6" stroke-width="1.5"/><rect x="37" y="8" width="9" height="28" rx="3" fill="#22D3EE" fill-opacity="0.25" stroke="#22D3EE" stroke-width="1.5"/><path d="M29 22h6" stroke="#94A3B8" stroke-width="1.4"/>`
    ),
  },
  {
    id: "spin-formation",
    name: "Spin Formation",
    description: "Vortex spin-in per letter",
    category: "letter-fx",
    triggerOptions: ["load", "scroll", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.25,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--spin-formation",
    svgPreview: wrapTxtSvg(
      `<path d="M32 9a13 13 0 1 1-11 6" stroke="#22D3EE" stroke-width="1.8" stroke-linecap="round"/><polygon points="21,10 19,17 26,15" fill="#22D3EE"/><text x="27" y="26" fill="#E2E8F0" font-size="12" font-weight="900">S</text>`
    ),
  },

  // ================= PACK C: WORD-LEVEL ANIMATIONS (17) =================
  {
    id: "word-stagger",
    name: "Word-by-Word Stagger",
    description: "Crisp stepped word cascade",
    category: "word-fx",
    triggerOptions: ["load", "scroll", "hover"],
    defaultTrigger: "load",
    defaultDuration: 1.1,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--word-stagger",
    svgPreview: wrapTxtSvg(
      `<rect x="8" y="10" width="18" height="7" rx="2" fill="#22D3EE"/><rect x="18" y="20" width="22" height="7" rx="2" fill="#38BDF8" fill-opacity="0.7"/><rect x="30" y="30" width="24" height="7" rx="2" fill="#818CF8" fill-opacity="0.5"/>`
    ),
  },
  {
    id: "word-3d-flip",
    name: "Word 3D Flip",
    description: "Perspective X-axis word flip-up",
    category: "word-fx",
    triggerOptions: ["load", "scroll", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.1,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--word-3d-flip",
    svgPreview: wrapTxtSvg(
      `<polygon points="10,16 32,12 30,28 12,31" fill="#22D3EE" fill-opacity="0.28" stroke="#22D3EE" stroke-width="1.4"/><polygon points="35,12 54,16 52,31 37,28" fill="#A78BFA" fill-opacity="0.24" stroke="#A78BFA" stroke-width="1.4"/>`
    ),
  },
  {
    id: "word-rotation",
    name: "Word Rotation",
    description: "Pivoting word swing into baseline",
    category: "word-fx",
    triggerOptions: ["load", "scroll", "hover"],
    defaultTrigger: "load",
    defaultDuration: 1.0,
    defaultDelay: 0,
    defaultEasing: "elastic",
    cssClass: "alif-anim--word-rotation",
    svgPreview: wrapTxtSvg(
      `<rect x="12" y="16" width="22" height="10" rx="3" transform="rotate(-14 14 24)" fill="#38BDF8" fill-opacity="0.3" stroke="#38BDF8" stroke-width="1.4"/><rect x="36" y="17" width="18" height="10" rx="3" fill="#22D3EE" fill-opacity="0.25" stroke="#22D3EE" stroke-width="1.4"/>`
    ),
  },
  {
    id: "word-morph",
    name: "Word Morph",
    description: "Focus-blur & tracking word morph",
    category: "word-fx",
    triggerOptions: ["load", "scroll", "hover"],
    defaultTrigger: "load",
    defaultDuration: 1.1,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--word-morph",
    svgPreview: wrapTxtSvg(
      `<rect x="10" y="15" width="16" height="14" rx="7" fill="#EC4899" fill-opacity="0.25" stroke="#EC4899"/><path d="M29 22h7" stroke="#F472B6" stroke-width="1.6"/><rect x="38" y="15" width="18" height="14" rx="2.5" fill="#22D3EE" fill-opacity="0.25" stroke="#22D3EE"/>`
    ),
  },
  {
    id: "word-shuffle",
    name: "Word Shuffle",
    description: "Swapping word order with smooth settle",
    category: "word-fx",
    triggerOptions: ["load", "hover", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.1,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--word-shuffle",
    svgPreview: wrapTxtSvg(
      `<rect x="9" y="12" width="18" height="8" rx="2" fill="#22D3EE" fill-opacity="0.3" stroke="#22D3EE"/><rect x="37" y="24" width="18" height="8" rx="2" fill="#F59E0B" fill-opacity="0.3" stroke="#F59E0B"/><path d="M29 16c6 0 2 12 8 12" stroke="#CBD5E1" stroke-width="1.5"/>`
    ),
  },
  {
    id: "word-scramble-decrypt",
    name: "Word Scramble / Decryption",
    description: "Cipher decode word-by-word reveal",
    category: "word-fx",
    triggerOptions: ["load", "scroll", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.35,
    defaultDelay: 0,
    defaultEasing: "linear",
    cssClass: "alif-anim--word-scramble-decrypt",
    svgPreview: wrapTxtSvg(
      `<rect x="9" y="12" width="46" height="20" rx="4" fill="#064E3B" fill-opacity="0.45" stroke="#10B981"/><text x="13" y="25" fill="#34D399" font-size="9" font-family="monospace" font-weight="900">0xF9→OK</text>`
    ),
  },
  {
    id: "word-assembly",
    name: "Word Assembly",
    description: "Words converge from left & right edges",
    category: "word-fx",
    triggerOptions: ["load", "scroll", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.05,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--word-assembly",
    svgPreview: wrapTxtSvg(
      `<rect x="9" y="17" width="16" height="10" rx="2" fill="#38BDF8" fill-opacity="0.3" stroke="#38BDF8"/><rect x="39" y="17" width="16" height="10" rx="2" fill="#22D3EE" fill-opacity="0.3" stroke="#22D3EE"/><path d="M27 22h10m-7-3l-3 3 3 3m4-6l3 3-3 3" stroke="#E2E8F0" stroke-width="1.3"/>`
    ),
  },
  {
    id: "word-scatter-explosion",
    name: "Word Scatter / Explosion",
    description: "Whole words burst from center",
    category: "word-fx",
    triggerOptions: ["load", "hover", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.1,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--word-scatter-explosion",
    svgPreview: wrapTxtSvg(
      `<rect x="10" y="9" width="16" height="7" rx="2" transform="rotate(-12 18 12)" fill="#F97316" fill-opacity="0.35" stroke="#FB923C"/><rect x="38" y="9" width="16" height="7" rx="2" transform="rotate(14 46 12)" fill="#38BDF8" fill-opacity="0.35" stroke="#38BDF8"/><rect x="22" y="29" width="20" height="7" rx="2" fill="#E879F9" fill-opacity="0.35" stroke="#E879F9"/>`
    ),
  },
  {
    id: "word-wave",
    name: "Word Wave",
    description: "Whole words bob in ocean wave",
    category: "word-fx",
    triggerOptions: ["load", "hover", "scroll"],
    defaultTrigger: "load",
    defaultDuration: 1.5,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--word-wave",
    svgPreview: wrapTxtSvg(
      `<rect x="8" y="22" width="14" height="8" rx="2" fill="#38BDF8"/><rect x="25" y="13" width="14" height="8" rx="2" fill="#22D3EE"/><rect x="42" y="23" width="14" height="8" rx="2" fill="#818CF8"/><path d="M8 34Q32 24 56 34" stroke="#22D3EE" stroke-width="1.3"/>`
    ),
  },
  {
    id: "word-elastic-bounce",
    name: "Word Elastic Bounce",
    description: "Springy word pop with overshoot",
    category: "word-fx",
    triggerOptions: ["load", "scroll", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.15,
    defaultDelay: 0,
    defaultEasing: "elastic",
    cssClass: "alif-anim--word-elastic-bounce",
    svgPreview: wrapTxtSvg(
      `<rect x="12" y="12" width="18" height="10" rx="5" fill="#34D399" fill-opacity="0.3" stroke="#34D399"/><rect x="34" y="18" width="18" height="10" rx="5" fill="#22D3EE" fill-opacity="0.3" stroke="#22D3EE"/><path d="M21 26c3 8 15 8 22 4" stroke="#6EE7B7" stroke-dasharray="2 2" stroke-width="1.4"/>`
    ),
  },
  {
    id: "word-orbit-spiral",
    name: "Word Orbit / Spiral",
    description: "Words sweep in curved orbital arc",
    category: "word-fx",
    triggerOptions: ["load", "scroll", "hover"],
    defaultTrigger: "load",
    defaultDuration: 1.4,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--word-orbit-spiral",
    svgPreview: wrapTxtSvg(
      `<ellipse cx="32" cy="22" rx="21" ry="11" stroke="#A78BFA" stroke-dasharray="3 2" stroke-width="1.4"/><rect x="12" y="12" width="16" height="7" rx="3" fill="#22D3EE"/><rect x="36" y="25" width="16" height="7" rx="3" fill="#E879F9"/>`
    ),
  },
  {
    id: "sliding-track-carousel",
    name: "Sliding Track Carousel",
    description: "Horizontal ticker / slot-track slide",
    category: "word-fx",
    triggerOptions: ["load", "hover", "scroll"],
    defaultTrigger: "load",
    defaultDuration: 1.3,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--sliding-track-carousel",
    svgPreview: wrapTxtSvg(
      `<rect x="8" y="13" width="48" height="18" rx="4" stroke="#334155" stroke-width="1.4"/><rect x="13" y="17" width="16" height="10" rx="2" fill="#22D3EE"/><rect x="33" y="17" width="18" height="10" rx="2" fill="#38BDF8" fill-opacity="0.4"/><path d="M10 36h44" stroke="#22D3EE" stroke-width="1.4"/>`
    ),
  },
  {
    id: "word-perspective-flip",
    name: "Word Perspective Flip",
    description: "Deep Y-axis hinge perspective turn",
    category: "word-fx",
    triggerOptions: ["load", "scroll", "hover"],
    defaultTrigger: "load",
    defaultDuration: 1.05,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--word-perspective-flip",
    svgPreview: wrapTxtSvg(
      `<polygon points="14,10 38,14 38,30 14,34" fill="#38BDF8" fill-opacity="0.28" stroke="#38BDF8" stroke-width="1.5"/><path d="M43 16c5 3 5 9 0 12" stroke="#22D3EE" stroke-width="1.6" stroke-linecap="round"/>`
    ),
  },
  {
    id: "word-mask-transition",
    name: "Word Mask Transition",
    description: "Clean vertical clip-mask wipe per word",
    category: "word-fx",
    triggerOptions: ["load", "scroll", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.0,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--word-mask-transition",
    svgPreview: wrapTxtSvg(
      `<rect x="10" y="14" width="20" height="13" rx="2" fill="#22D3EE" fill-opacity="0.3"/><rect x="34" y="14" width="20" height="13" rx="2" fill="#38BDF8" fill-opacity="0.18"/><line x1="8" y1="27" x2="56" y2="27" stroke="#22D3EE" stroke-width="2"/>`
    ),
  },
  {
    id: "word-highlight-sweep",
    name: "Word Highlight Sweep",
    description: "Neon marker sweep across each word",
    category: "word-fx",
    triggerOptions: ["load", "scroll", "hover"],
    defaultTrigger: "load",
    defaultDuration: 1.2,
    defaultDelay: 0,
    defaultEasing: "ease-out",
    cssClass: "alif-anim--word-highlight-sweep",
    svgPreview: wrapTxtSvg(
      `<rect x="10" y="14" width="22" height="16" rx="3" fill="#FACC15" fill-opacity="0.35"/><text x="13" y="26" fill="#FEF08A" font-size="11" font-weight="900">HI</text><text x="36" y="26" fill="#94A3B8" font-size="11" font-weight="700">LO</text>`
    ),
  },
  {
    id: "word-color-shift",
    name: "Word Color Shift",
    description: "Chromatic spectrum cycle across words",
    category: "word-fx",
    triggerOptions: ["load", "hover", "scroll"],
    defaultTrigger: "load",
    defaultDuration: 1.6,
    defaultDelay: 0,
    defaultEasing: "linear",
    cssClass: "alif-anim--word-color-shift",
    svgPreview: wrapTxtSvg(
      `<rect x="9" y="15" width="13" height="14" rx="3" fill="#F43F5E"/><rect x="25" y="15" width="13" height="14" rx="3" fill="#22D3EE"/><rect x="41" y="15" width="13" height="14" rx="3" fill="#FACC15"/>`
    ),
  },
  {
    id: "word-gravity-fall",
    name: "Word Gravity Fall",
    description: "Staggered heavy word drop & bounce",
    category: "word-fx",
    triggerOptions: ["load", "scroll", "click"],
    defaultTrigger: "load",
    defaultDuration: 1.2,
    defaultDelay: 0,
    defaultEasing: "bounce",
    cssClass: "alif-anim--word-gravity-fall",
    svgPreview: wrapTxtSvg(
      `<rect x="11" y="10" width="18" height="8" rx="2" fill="#38BDF8"/><rect x="33" y="24" width="20" height="8" rx="2" fill="#F59E0B"/><path d="M20 20v12M43 11v11" stroke="#64748B" stroke-dasharray="2 2" stroke-width="1.4"/><line x1="8" y1="36" x2="56" y2="36" stroke="#475569" stroke-width="1.4"/>`
    ),
  },
];

export const ADVANCED_TEXT_ID_SET = new Set(ADVANCED_TEXT_PRESETS.map((p) => p.id));

/**
 * Plays any of the 55 advanced Kinetic / Letter / Word animations on a DOM element.
 */
export function playAdvancedTextAnimation(
  doc: Document,
  el: HTMLElement,
  id: string,
  opts: { duration: number; delay: number; easingCss: string; intensity?: number },
  registerTimer: (timerId: number) => void
): boolean {
  if (!ADVANCED_TEXT_ID_SET.has(id)) return false;

  const origText = el.textContent || "";
  if (!origText.trim()) return false;

  if (!el.hasAttribute("aria-label")) {
    el.setAttribute("aria-label", origText.trim());
  }

  if (id === "liquid-typography") {
    let svgEl = doc.getElementById("alif-liquid-txt-svg") as SVGSVGElement | null;
    if (!svgEl) {
      svgEl = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
      svgEl.setAttribute("id", "alif-liquid-txt-svg");
      svgEl.setAttribute("data-alif-editor-ui", "1");
      svgEl.setAttribute("style", "position:absolute;width:0;height:0;pointer-events:none;");
      svgEl.innerHTML = `<defs><filter id="alif-liquid-turb"><feTurbulence type="fractalNoise" baseFrequency="0.02 0.08" numOctaves="2" result="noise"><animate attributeName="baseFrequency" values="0.02 0.09;0.005 0.01;0.02 0.09" dur="1.8s" repeatCount="1"/></feTurbulence><feDisplacementMap in="SourceGraphic" in2="noise" scale="16"/></filter></defs>`;
      doc.body?.appendChild(svgEl);
    }
    el.style.filter = "url(#alif-liquid-turb)";
    const t = window.setTimeout(() => {
      el.style.filter = "";
    }, Math.round((opts.duration + opts.delay) * 1000) + 120);
    registerTimer(t);
    return true;
  }

  if (id === "magnetic-cursor-text") {
    if (el.children.length === 0) {
      el.setAttribute("data-alif-anim-orig-html", el.innerHTML);
      const chars = origText.split("");
      el.textContent = "";
      const spans: HTMLSpanElement[] = [];
      chars.forEach((c) => {
        if (/\s/.test(c)) {
          el.appendChild(doc.createTextNode(c));
          return;
        }
        const sp = doc.createElement("span");
        sp.className = "alif-anim-char";
        sp.textContent = c;
        sp.style.transition = "transform 0.18s ease-out";
        el.appendChild(sp);
        spans.push(sp);
      });
      const onMove = (e: MouseEvent) => {
        spans.forEach((sp) => {
          const r = sp.getBoundingClientRect();
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;
          const dx = e.clientX - cx;
          const dy = e.clientY - cy;
          const dist = Math.hypot(dx, dy);
          if (dist < 110) {
            const push = (1 - dist / 110) * 16 * (opts.intensity ?? 1);
            const ang = Math.atan2(dy, dx);
            sp.style.transform = `translate3d(${(-Math.cos(ang) * push).toFixed(1)}px, ${(-Math.sin(ang) * push).toFixed(1)}px, 0)`;
          } else {
            sp.style.transform = "";
          }
        });
      };
      const onLeave = () => {
        spans.forEach((sp) => {
          sp.style.transform = "";
        });
      };
      el.addEventListener("mousemove", onMove);
      el.addEventListener("mouseleave", onLeave);
      spans.forEach((sp, i) => {
        sp.style.transform = `translateY(${Math.sin(i * 0.7) * -10}px)`;
        const t = window.setTimeout(() => {
          sp.style.transform = "";
        }, 550 + i * 25);
        registerTimer(t);
      });
    }
    return true;
  }

  const isWordMode = id.startsWith("word-") || id === "sliding-track-carousel";
  if (id === "word-scramble-decrypt") {
    el.setAttribute("data-alif-anim-orig-html", el.innerHTML);
    const words = origText.split(/(\s+)/);
    const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*";
    const steps = 16;
    const durMs = Math.max(300, Math.round(opts.duration * 1000));
    const delayMs = Math.round(opts.delay * 1000);
    for (let s = 0; s <= steps; s++) {
      const t = window.setTimeout(() => {
        const revealWords = Math.floor((s / steps) * words.length);
        const out = words
          .map((w, wi) => {
            if (/^\s+$/.test(w) || wi < revealWords) return w;
            return w
              .split("")
              .map(() => glyphs[Math.floor(Math.random() * glyphs.length)])
              .join("");
          })
          .join("");
        el.textContent = out;
        if (s === steps) {
          const saved = el.getAttribute("data-alif-anim-orig-html");
          if (saved !== null) {
            el.innerHTML = saved;
            el.removeAttribute("data-alif-anim-orig-html");
          }
        }
      }, delayMs + Math.round((s / steps) * durMs));
      registerTimer(t);
    }
    return true;
  }

  if (el.children.length > 0) {
    el.style.animation = `alifFadeInUp ${opts.duration}s ${opts.easingCss} ${opts.delay}s both`;
    return true;
  }

  el.setAttribute("data-alif-anim-orig-html", el.innerHTML);
  const parts = isWordMode ? origText.split(/(\s+)/) : origText.split("");
  el.textContent = "";

  const tokens: { span: HTMLSpanElement; idx: number }[] = [];
  let tokenIdx = 0;
  parts.forEach((part) => {
    if (/^\s+$/.test(part)) {
      el.appendChild(doc.createTextNode(part));
      return;
    }
    const sp = doc.createElement("span");
    sp.className = "alif-anim-char";
    sp.textContent = part;
    el.appendChild(sp);
    tokens.push({ span: sp, idx: tokenIdx++ });
  });

  const total = Math.max(1, tokens.length);
  const durMs = Math.max(300, Math.round(opts.duration * 1000));
  const delayMs = Math.round(opts.delay * 1000);
  const intensity = opts.intensity ?? 1;
  const staggerMs = Math.min(75, Math.round((durMs * 0.48) / total));
  const itemDurSec = Math.max(0.28, opts.duration * 0.58);

  tokens.forEach(({ span, idx }) => {
    const randSeed = ((idx * 37 + 13) % 100) / 100;
    const itemDelaySec = ((delayMs + idx * staggerMs) / 1000).toFixed(3);
    const randDelaySec = ((delayMs + randSeed * durMs * 0.45) / 1000).toFixed(3);

    switch (id) {
      case "var-font-weight-wave": {
        span.animate(
          [
            { fontWeight: 200, transform: "scale(0.95)" },
            { fontWeight: 900, transform: `scale(${1 + 0.08 * intensity})`, color: "#22D3EE" },
            { fontWeight: 600, transform: "scale(1)" },
          ],
          { duration: Math.round(itemDurSec * 1000), delay: delayMs + idx * staggerMs, fill: "both" }
        );
        break;
      }
      case "var-font-width-pulse": {
        span.animate(
          [
            { transform: "scaleX(0.65)", opacity: 0.3 },
            { transform: `scaleX(${1.25 * intensity})`, opacity: 1 },
            { transform: "scaleX(1)", opacity: 1 },
          ],
          { duration: Math.round(itemDurSec * 1000), delay: delayMs + idx * staggerMs, fill: "both" }
        );
        break;
      }
      case "perspective-distortion": {
        span.animate(
          [
            { opacity: 0, transform: `perspective(360px) rotateX(62deg) skewX(${(idx - total / 2) * 3}deg) scale(0.8)` },
            { opacity: 1, transform: "perspective(360px) rotateX(0deg) skewX(0deg) scale(1)" },
          ],
          { duration: Math.round(itemDurSec * 1000), delay: delayMs + idx * staggerMs, easing: opts.easingCss, fill: "both" }
        );
        break;
      }
      case "3d-extruded-depth": {
        span.animate(
          [
            { opacity: 0, transform: "translate3d(-12px,-12px,0)", textShadow: "6px 6px 0 #0891B2, 12px 12px 0 #0E7490" },
            { opacity: 1, transform: "translate3d(0,0,0)", textShadow: "2px 2px 0 rgba(34,211,238,0.45)" },
          ],
          { duration: Math.round(itemDurSec * 1000), delay: delayMs + idx * staggerMs, easing: opts.easingCss, fill: "both" }
        );
        break;
      }
      case "wave-distortion":
      case "baseline-wave":
      case "word-wave": {
        const amp = Math.round(14 * intensity);
        span.animate(
          [
            { transform: "translateY(0px) skewX(0deg)" },
            { transform: `translateY(${-amp}px) skewX(${id === "wave-distortion" ? 8 : 0}deg)` },
            { transform: `translateY(${Math.round(amp * 0.45)}px) skewX(${id === "wave-distortion" ? -6 : 0}deg)` },
            { transform: "translateY(0px) skewX(0deg)" },
          ],
          { duration: Math.round(itemDurSec * 1000), delay: delayMs + idx * staggerMs, easing: "ease-in-out", fill: "both" }
        );
        break;
      }
      case "rotation-wave":
      case "word-rotation": {
        span.animate(
          [
            { opacity: 0, transform: `rotate(${(idx % 2 === 0 ? -28 : 28) * intensity}deg) translateY(12px)` },
            { opacity: 1, transform: "rotate(0deg) translateY(0)" },
          ],
          { duration: Math.round(itemDurSec * 1000), delay: delayMs + idx * staggerMs, easing: opts.easingCss, fill: "both" }
        );
        break;
      }
      case "elastic-stretch":
      case "letter-squeeze-stretch": {
        span.animate(
          [
            { transform: "scale(1.35, 0.65)", opacity: 0.25 },
            { transform: "scale(0.8, 1.28)", opacity: 1 },
            { transform: "scale(1.08, 0.94)" },
            { transform: "scale(1, 1)" },
          ],
          { duration: Math.round(itemDurSec * 1000), delay: delayMs + idx * staggerMs, fill: "both" }
        );
        break;
      }
      case "compression-expansion": {
        span.animate(
          [
            { letterSpacing: "-0.25em", transform: "scaleX(0.55)", opacity: 0 },
            { letterSpacing: "0.18em", transform: "scaleX(1.12)", opacity: 1 },
            { letterSpacing: "0em", transform: "scaleX(1)", opacity: 1 },
          ],
          { duration: durMs, delay: delayMs, easing: opts.easingCss, fill: "both" }
        );
        break;
      }
      case "gravity-drop-physics":
      case "falling-gravity-letters":
      case "word-gravity-fall": {
        span.animate(
          [
            { opacity: 0, transform: `translateY(${-65 * intensity}px) rotate(${(randSeed - 0.5) * 32}deg)` },
            { opacity: 1, transform: "translateY(4px) scaleY(0.86)", offset: 0.65 },
            { opacity: 1, transform: "translateY(-8px) scaleY(1.05)", offset: 0.82 },
            { opacity: 1, transform: "translateY(0) rotate(0deg) scaleY(1)" },
          ],
          { duration: Math.round(itemDurSec * 1150), delay: delayMs + idx * staggerMs, fill: "both" }
        );
        break;
      }
      case "circular-motion-text":
      case "spiral-assemble-text":
      case "orbit-text":
      case "word-orbit-spiral": {
        const ang = (idx / total) * Math.PI * 2;
        const rad = (id === "spiral-assemble-text" ? 48 : 34) * intensity;
        span.animate(
          [
            { opacity: 0, transform: `translate(${(Math.cos(ang) * rad).toFixed(1)}px, ${(Math.sin(ang) * rad).toFixed(1)}px) rotate(${Math.round(ang * 57)}deg) scale(0.5)` },
            { opacity: 1, transform: "translate(0,0) rotate(0deg) scale(1)" },
          ],
          { duration: Math.round(itemDurSec * 1100), delay: delayMs + idx * staggerMs, easing: opts.easingCss, fill: "both" }
        );
        break;
      }
      case "pendulum-swing-text": {
        span.style.transformOrigin = "top center";
        span.animate(
          [
            { transform: `rotate(${24 * intensity}deg)` },
            { transform: `rotate(${-18 * intensity}deg)` },
            { transform: `rotate(${10 * intensity}deg)` },
            { transform: "rotate(0deg)" },
          ],
          { duration: Math.round(itemDurSec * 1150), delay: delayMs + idx * Math.min(40, staggerMs), fill: "both" }
        );
        break;
      }
      case "bounce-physics-text":
      case "word-elastic-bounce": {
        span.animate(
          [
            { opacity: 0, transform: "scale(0.35) translateY(20px)" },
            { opacity: 1, transform: "scale(1.16) translateY(-10px)", offset: 0.55 },
            { opacity: 1, transform: "scale(0.94) translateY(3px)", offset: 0.78 },
            { opacity: 1, transform: "scale(1) translateY(0)" },
          ],
          { duration: Math.round(itemDurSec * 1000), delay: delayMs + idx * staggerMs, fill: "both" }
        );
        break;
      }
      case "floating-letters": {
        span.animate(
          [
            { transform: "translateY(0px)" },
            { transform: `translateY(${(idx % 2 === 0 ? -10 : 8) * intensity}px)` },
            { transform: "translateY(0px)" },
          ],
          { duration: durMs, delay: delayMs + idx * 45, easing: "ease-in-out", fill: "both" }
        );
        break;
      }
      case "letter-morphing":
      case "word-morph": {
        span.animate(
          [
            { opacity: 0, filter: "blur(10px)", transform: "scale(1.35, 0.7)" },
            { opacity: 1, filter: "blur(0px)", transform: "scale(1, 1)" },
          ],
          { duration: Math.round(itemDurSec * 1000), delay: delayMs + idx * staggerMs, easing: opts.easingCss, fill: "both" }
        );
        break;
      }
      case "seq-3d-flip":
      case "rand-3d-flip":
      case "word-3d-flip":
      case "word-perspective-flip": {
        const isRand = id === "rand-3d-flip";
        const d = isRand ? Number(randDelaySec) * 1000 : delayMs + idx * staggerMs;
        span.animate(
          [
            { opacity: 0, transform: `perspective(420px) ${id === "word-perspective-flip" ? "rotateY(90deg)" : "rotateX(90deg)"} scale(0.85)` },
            { opacity: 1, transform: "perspective(420px) rotateX(0deg) rotateY(0deg) scale(1)" },
          ],
          { duration: Math.round(itemDurSec * 1000), delay: d, easing: opts.easingCss, fill: "both" }
        );
        break;
      }
      case "seq-rotate":
      case "rand-rotate":
      case "spin-formation": {
        const isRand = id === "rand-rotate";
        const deg = id === "spin-formation" ? 360 : isRand ? (randSeed - 0.5) * 180 : -90;
        span.animate(
          [
            { opacity: 0, transform: `rotate(${deg}deg) scale(0.5)` },
            { opacity: 1, transform: "rotate(0deg) scale(1)" },
          ],
          { duration: Math.round(itemDurSec * 1000), delay: isRand ? Number(randDelaySec) * 1000 : delayMs + idx * staggerMs, easing: opts.easingCss, fill: "both" }
        );
        break;
      }
      case "letter-scatter":
      case "letter-disassemble":
      case "letter-explosion":
      case "letter-shatter":
      case "word-scatter-explosion": {
        const ang = randSeed * Math.PI * 2;
        const dist = (id.includes("explosion") ? 58 : 34) * intensity;
        span.animate(
          [
            { opacity: 1, transform: "translate(0,0) rotate(0deg) scale(1)" },
            { opacity: 0.35, transform: `translate(${(Math.cos(ang) * dist).toFixed(1)}px, ${(Math.sin(ang) * dist).toFixed(1)}px) rotate(${Math.round((randSeed - 0.5) * 140)}deg) scale(0.75)` },
            { opacity: 1, transform: "translate(0,0) rotate(0deg) scale(1)" },
          ],
          { duration: Math.round(itemDurSec * 1150), delay: delayMs + idx * Math.min(25, staggerMs), easing: opts.easingCss, fill: "both" }
        );
        break;
      }
      case "letter-assemble":
      case "letter-implosion":
      case "word-assembly": {
        const ang = (idx / total) * Math.PI * 2;
        const dist = (id === "word-assembly" ? (idx % 2 === 0 ? -46 : 46) : Math.cos(ang) * 44) * intensity;
        const distY = id === "word-assembly" ? 0 : Math.sin(ang) * 32 * intensity;
        span.animate(
          [
            { opacity: 0, transform: `translate(${dist.toFixed(1)}px, ${distY.toFixed(1)}px) scale(0.5)` },
            { opacity: 1, transform: "translate(0,0) scale(1)" },
          ],
          { duration: Math.round(itemDurSec * 1050), delay: delayMs + idx * staggerMs, easing: opts.easingCss, fill: "both" }
        );
        break;
      }
      case "particle-formation":
      case "particle-dissolve": {
        const dissolve = id === "particle-dissolve";
        const px = ((randSeed - 0.5) * 40 * intensity).toFixed(1);
        const py = (((((idx * 19) % 10) / 10) - 0.5) * 36 * intensity).toFixed(1);
        const frames = dissolve
          ? [
              { opacity: 1, filter: "blur(0px)", transform: "translate(0,0) scale(1)" },
              { opacity: 0.15, filter: "blur(6px)", transform: `translate(${px}px, ${py}px) scale(0.25)` },
              { opacity: 1, filter: "blur(0px)", transform: "translate(0,0) scale(1)" },
            ]
          : [
              { opacity: 0, filter: "blur(7px)", transform: `translate(${px}px, ${py}px) scale(0.2)` },
              { opacity: 1, filter: "blur(0px)", transform: "translate(0,0) scale(1)" },
            ];
        span.animate(frames, {
          duration: Math.round(itemDurSec * 1150),
          delay: delayMs + idx * Math.min(30, staggerMs),
          easing: opts.easingCss,
          fill: "both",
        });
        break;
      }
      case "rolling-letters": {
        span.animate(
          [
            { opacity: 0, transform: "translateX(-48px) rotate(-360deg)" },
            { opacity: 1, transform: "translateX(0) rotate(0deg)" },
          ],
          { duration: Math.round(itemDurSec * 1050), delay: delayMs + idx * staggerMs, easing: opts.easingCss, fill: "both" }
        );
        break;
      }
      case "sliding-puzzle-letters":
      case "sliding-track-carousel": {
        const fromX = idx % 2 === 0 ? -24 : 24;
        const fromY = idx % 3 === 0 ? -18 : 18;
        span.animate(
          [
            { opacity: 0, transform: `translate(${fromX}px, ${id === "sliding-track-carousel" ? 0 : fromY}px)` },
            { opacity: 1, transform: "translate(0,0)" },
          ],
          { duration: Math.round(itemDurSec * 1000), delay: delayMs + idx * staggerMs, easing: opts.easingCss, fill: "both" }
        );
        break;
      }
      case "letter-swap":
      case "letter-shuffle":
      case "word-shuffle": {
        const dir = idx % 2 === 0 ? 18 : -18;
        span.animate(
          [
            { transform: `translateX(${dir}px) translateY(${idx % 2 === 0 ? -10 : 10}px)` },
            { transform: "translateX(0) translateY(0)" },
          ],
          { duration: Math.round(itemDurSec * 1000), delay: delayMs + idx * staggerMs, easing: opts.easingCss, fill: "both" }
        );
        break;
      }
      case "word-mask-transition": {
        span.animate(
          [
            { clipPath: "inset(0 0 100% 0)", transform: "translateY(14px)", opacity: 0.2 },
            { clipPath: "inset(0 0 0 0)", transform: "translateY(0)", opacity: 1 },
          ],
          { duration: Math.round(itemDurSec * 1000), delay: delayMs + idx * staggerMs, easing: opts.easingCss, fill: "both" }
        );
        break;
      }
      case "word-highlight-sweep": {
        span.animate(
          [
            { backgroundColor: "transparent", color: "inherit" },
            { backgroundColor: "rgba(34,211,238,0.32)", color: "#ffffff", borderRadius: "4px" },
            { backgroundColor: "transparent", color: "inherit" },
          ],
          { duration: Math.round(itemDurSec * 1100), delay: delayMs + idx * staggerMs, fill: "both" }
        );
        break;
      }
      case "word-color-shift": {
        const palette = ["#22D3EE", "#F472B6", "#FACC15", "#34D399", "#A78BFA"];
        span.animate(
          [
            { color: palette[idx % palette.length], transform: "translateY(-4px)" },
            { color: palette[(idx + 2) % palette.length], transform: "translateY(0)" },
            { color: "inherit" },
          ],
          { duration: Math.round(itemDurSec * 1200), delay: delayMs + idx * staggerMs, fill: "both" }
        );
        break;
      }
      case "word-stagger":
      default: {
        span.style.animation = `alifCharItem ${itemDurSec.toFixed(2)}s ${opts.easingCss} ${itemDelaySec}s both`;
        break;
      }
    }
  });

  const restoreAtMs = delayMs + tokens.length * staggerMs + Math.round(opts.duration * 850) + 120;
  const endT = window.setTimeout(() => {
    const origHtml = el.getAttribute("data-alif-anim-orig-html");
    if (origHtml !== null) {
      el.innerHTML = origHtml;
      el.removeAttribute("data-alif-anim-orig-html");
    }
  }, restoreAtMs);
  registerTimer(endT);

  return true;
}
