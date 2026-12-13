import type { AnimationCategory, AnimationPresetDef } from "@/lib/siteEditor/animationRegistry";

export type WebglShaderFamily =
  | "cinematic-lens"
  | "thermal-ir"
  | "halftone-dots"
  | "hologram-prism"
  | "refraction-lens"
  | "ripple-wave"
  | "spotlight-depth"
  | "painterly-art"
  | "glitch-pixel"
  | "blueprint-edge"
  | "mesh-3d"
  | "noise-dissolve"
  | "voronoi-grid"
  | "kaleidoscope-tunnel"
  | "geometric-mask";

export interface ImageFxConfig {
  id: string;
  intensity: number; // 0..2
  speed: number; // 0.25..3
  dirX: number; // -1..1
  dirY: number; // -1..1
  dirZ: number; // -1..1
  interactive: boolean;
  scrollScrub: boolean;
  duration: number; // 0.3..8
  trigger: "load" | "scroll" | "scroll-scrub" | "hover" | "cursor";
}

interface FxSeedDef {
  id: string;
  name: string;
  description: string;
  category: AnimationCategory;
  family: WebglShaderFamily;
  accent: string;
  accent2: string;
  motif: number;
  interactiveDefault?: boolean;
}

function slugToHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Generates a 100% unique custom visual SVG thumbnail for each WebGL / shader image effect.
 * Combines category-specific visual archetypes (lens, mesh, wave, voronoi, thermal, halftone, etc.)
 * with deterministic per-ID geometric variations and a subtle micro-signature so zero SVGs ever collide.
 */
function buildUniqueFxSvg(def: FxSeedDef, index: number): string {
  const h = slugToHash(def.id);
  const a1 = def.accent;
  const a2 = def.accent2;
  const angle = ((h % 14) - 7) * 4;
  const cx = 24 + (h % 16);
  const cy = 16 + ((h >> 3) % 12);
  const r = 7 + (h % 6);
  const tag = def.name
    .split(/[\s-]+/)
    .slice(0, 2)
    .map((w) => w[0] || "")
    .join("")
    .toUpperCase();

  let body = "";
  switch (def.family) {
    case "cinematic-lens": {
      body = `<rect x="7" y="8" width="50" height="28" rx="4" stroke="#334155" stroke-width="1.2"/><ellipse cx="${cx}" cy="${cy}" rx="${r + 8}" ry="${Math.max(4, r - 2)}" stroke="${a1}" stroke-width="1.6" fill="${a1}" fill-opacity="0.14"/><line x1="6" y1="${cy}" x2="58" y2="${cy}" stroke="${a2}" stroke-width="1.2" stroke-opacity="0.75"/><circle cx="${cx}" cy="${cy}" r="3" fill="${a2}"/>`;
      break;
    }
    case "thermal-ir": {
      body = `<defs><linearGradient id="th_${index}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${a1}"/><stop offset="55%" stop-color="${a2}"/><stop offset="100%" stop-color="#3B82F6"/></linearGradient></defs><rect x="9" y="8" width="46" height="28" rx="5" fill="url(#th_${index})" fill-opacity="0.32" stroke="${a1}" stroke-width="1.4"/><circle cx="${cx}" cy="${cy}" r="${r}" stroke="${a2}" stroke-width="1.5" stroke-dasharray="3 2"/><circle cx="${cx}" cy="${cy}" r="3.2" fill="${a1}"/>`;
      break;
    }
    case "halftone-dots": {
      const dots: string[] = [];
      for (let gx = 0; gx < 5; gx++) {
        for (let gy = 0; gy < 3; gy++) {
          const dr = Math.max(0.8, 3.2 - Math.abs(gx - (index % 3)) * 0.55 - gy * 0.35);
          dots.push(
            `<circle cx="${13 + gx * 9.5}" cy="${12 + gy * 10}" r="${dr.toFixed(1)}" fill="${gx % 2 === 0 ? a1 : a2}"/>`
          );
        }
      }
      body = `<rect x="7" y="7" width="50" height="30" rx="4" fill="#0F172A" stroke="#334155"/>${dots.join("")}`;
      break;
    }
    case "hologram-prism": {
      body = `<polygon points="${cx - 14},34 ${cx},8 ${cx + 14},34" fill="${a1}" fill-opacity="0.2" stroke="${a1}" stroke-width="1.5"/><line x1="8" y1="${13 + (index % 7)}" x2="56" y2="${19 + (index % 7)}" stroke="${a2}" stroke-width="1.5"/><line x1="10" y1="${23 + (index % 6)}" x2="54" y2="${28 + (index % 5)}" stroke="#FACC15" stroke-width="1.2" stroke-opacity="0.75"/>`;
      break;
    }
    case "refraction-lens": {
      body = `<rect x="8" y="8" width="48" height="28" rx="4" stroke="#334155"/><circle cx="${cx}" cy="${cy}" r="${r + 3}" fill="${a1}" fill-opacity="0.18" stroke="${a1}" stroke-width="1.7"/><path d="M${cx - 6} ${cy - 3}a7 7 0 0 1 9-3" stroke="#FFFFFF" stroke-opacity="0.75" stroke-width="1.4" stroke-linecap="round"/><circle cx="${cx + 2}" cy="${cy + 2}" r="2.2" fill="${a2}"/>`;
      break;
    }
    case "ripple-wave": {
      body = `<circle cx="${cx}" cy="${cy}" r="3.5" fill="${a1}"/><circle cx="${cx}" cy="${cy}" r="${r}" stroke="${a1}" stroke-opacity="0.75" stroke-width="1.4"/><circle cx="${cx}" cy="${cy}" r="${r + 5}" stroke="${a2}" stroke-opacity="0.45" stroke-dasharray="3 2" stroke-width="1.3"/><path d="M9 35Q24 ${26 + (index % 6)} 38 35T56 32" stroke="${a2}" stroke-width="1.4"/>`;
      break;
    }
    case "spotlight-depth": {
      body = `<rect x="8" y="8" width="48" height="28" rx="4" fill="#090D16" stroke="#334155"/><polygon points="${cx},6 10,36 54,36" fill="${a1}" fill-opacity="0.2"/><circle cx="${cx}" cy="${cy + 3}" r="${r - 1}" fill="${a2}" fill-opacity="0.32" stroke="${a1}" stroke-width="1.5"/>`;
      break;
    }
    case "painterly-art": {
      body = `<path d="M10 ${15 + (index % 6)}C22 7 34 26 52 13" stroke="${a1}" stroke-width="4.5" stroke-linecap="round" stroke-opacity="0.7"/><path d="M12 ${28 - (index % 5)}C26 20 38 36 53 25" stroke="${a2}" stroke-width="3.8" stroke-linecap="round" stroke-opacity="0.75"/><circle cx="${cx}" cy="${cy}" r="3" fill="#FDE047"/>`;
      break;
    }
    case "glitch-pixel": {
      const y1 = 10 + (index % 5);
      const y2 = 21 + (index % 4);
      body = `<rect x="11" y="${y1}" width="26" height="8" rx="1.5" fill="${a1}" fill-opacity="0.45"/><rect x="27" y="${y2}" width="25" height="8" rx="1.5" fill="${a2}" fill-opacity="0.45"/><rect x="16" y="${y1 + 5}" width="32" height="9" rx="1.5" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="1.3"/>`;
      break;
    }
    case "blueprint-edge": {
      body = `<rect x="9" y="8" width="46" height="28" rx="3" fill="#0A2540" stroke="${a1}" stroke-width="1.3"/><path d="M9 17h46M9 27h46M22 8v28M42 8v28" stroke="${a1}" stroke-opacity="0.28" stroke-width="1"/><polygon points="${cx - 9},30 ${cx},12 ${cx + 10},30" stroke="${a2}" stroke-width="1.6"/>`;
      break;
    }
    case "mesh-3d": {
      body = `<path d="M10 14Q24 ${6 + (index % 7)} 36 14T54 14M10 23Q24 ${15 + (index % 7)} 36 23T54 23M10 32Q24 ${24 + (index % 7)} 36 32T54 32" stroke="${a1}" stroke-width="1.3"/><path d="M18 10v24M32 10v24M46 10v24" stroke="${a2}" stroke-opacity="0.6" stroke-width="1.1" transform="skewX(${angle})"/>`;
      break;
    }
    case "noise-dissolve": {
      const specks: string[] = [];
      for (let s = 0; s < 9; s++) {
        const sx = 12 + ((h + s * 17) % 40);
        const sy = 10 + ((h + s * 13) % 24);
        const sw = 2.5 + ((s + index) % 3);
        specks.push(`<rect x="${sx}" y="${sy}" width="${sw}" height="${sw}" rx="0.8" fill="${s % 2 === 0 ? a1 : a2}" opacity="${(0.45 + (s % 4) * 0.14).toFixed(2)}"/>`);
      }
      body = `<rect x="8" y="8" width="22" height="28" rx="3" fill="${a1}" fill-opacity="0.24" stroke="${a1}"/>${specks.join("")}`;
      break;
    }
    case "voronoi-grid": {
      body = `<polygon points="10,10 28,8 24,23 11,22" fill="${a1}" fill-opacity="0.28" stroke="${a1}" stroke-width="1.2"/><polygon points="28,8 52,11 46,24 24,23" fill="${a2}" fill-opacity="0.24" stroke="${a2}" stroke-width="1.2"/><polygon points="11,22 24,23 30,36 12,35" fill="${a2}" fill-opacity="0.18" stroke="${a1}" stroke-width="1.2"/><polygon points="24,23 46,24 53,35 30,36" fill="${a1}" fill-opacity="0.32" stroke="${a2}" stroke-width="1.2"/>`;
      break;
    }
    case "kaleidoscope-tunnel": {
      body = `<polygon points="32,6 48,22 32,38 16,22" stroke="${a1}" stroke-width="1.4" transform="rotate(${angle} 32 22)"/><polygon points="32,12 42,22 32,32 22,22" stroke="${a2}" stroke-width="1.4" fill="${a2}" fill-opacity="0.2"/><circle cx="32" cy="22" r="3" fill="${a1}"/>`;
      break;
    }
    case "geometric-mask":
    default: {
      body = `<rect x="9" y="8" width="46" height="28" rx="4" stroke="#475569" stroke-dasharray="2 2"/><circle cx="${cx}" cy="${cy}" r="${r + 2}" fill="${a1}" fill-opacity="0.26" stroke="${a1}" stroke-width="1.6" transform="rotate(${angle} ${cx} ${cy})"/><polygon points="${cx},${cy - 6} ${cx + 6},${cy + 5} ${cx - 6},${cy + 5}" fill="${a2}"/>`;
      break;
    }
  }

  return `<svg viewBox="0 0 64 44" width="64" height="44" xmlns="http://www.w3.org/2000/svg" fill="none" data-fx-id="${def.id}">${body}<text x="53" y="40" text-anchor="end" fill="#94A3B8" font-size="6.5" font-weight="800">${tag}</text></svg>`;
}

const FX_SEED_LIST: FxSeedDef[] = [
  // ================= PACK 1: PREMIUM CINEMATIC (18) =================
  { id: "anamorphic-lens-flow", name: "Anamorphic Lens Flow", description: "Wide blue cinema flare & streak", category: "fx-cinematic", family: "cinematic-lens", accent: "#38BDF8", accent2: "#E0F2FE", motif: 1 },
  { id: "film-gate-movement", name: "Film Gate Movement", description: "Organic 35mm gate weave & shutter", category: "fx-cinematic", family: "cinematic-lens", accent: "#F59E0B", accent2: "#FDE68A", motif: 2 },
  { id: "volumetric-light-reveal", name: "Volumetric Light Reveal", description: "God-ray volumetric beam sweep", category: "fx-cinematic", family: "spotlight-depth", accent: "#FACC15", accent2: "#FEF08A", motif: 3 },
  { id: "thermal-vision-transition", name: "Thermal Vision Transition", description: "Infrared heat-map spectrum shift", category: "fx-cinematic", family: "thermal-ir", accent: "#EF4444", accent2: "#FACC15", motif: 4 },
  { id: "film-burn-transition", name: "Film Burn Transition", description: "Celluloid amber ember burn reveal", category: "fx-cinematic", family: "thermal-ir", accent: "#F97316", accent2: "#FDE047", motif: 5 },
  { id: "light-leak-reveal", name: "Light Leak Reveal", description: "Warm analog film edge leak wash", category: "fx-cinematic", family: "cinematic-lens", accent: "#FB7185", accent2: "#FBBF24", motif: 6 },
  { id: "lens-flare-tracking", name: "Lens Flare Tracking", description: "Optical flare orbs tracking motion", category: "fx-cinematic", family: "cinematic-lens", accent: "#60A5FA", accent2: "#FDE047", motif: 7, interactiveDefault: true },
  { id: "bokeh-refraction", name: "Bokeh Refraction", description: "Creamy out-of-focus hexagonal bokeh", category: "fx-cinematic", family: "refraction-lens", accent: "#F472B6", accent2: "#38BDF8", motif: 8 },
  { id: "tilt-shift-focus", name: "Tilt-Shift Focus Transition", description: "Miniature shallow-plane focus band", category: "fx-cinematic", family: "cinematic-lens", accent: "#22D3EE", accent2: "#A78BFA", motif: 9 },
  { id: "selective-focus-reveal", name: "Selective Focus Reveal", description: "Rack-focus sharp-to-soft isolation", category: "fx-cinematic", family: "refraction-lens", accent: "#38BDF8", accent2: "#34D399", motif: 10 },
  { id: "depth-of-field-anim", name: "Depth of Field Animation", description: "Dynamic foreground/bg blur rack", category: "fx-cinematic", family: "refraction-lens", accent: "#818CF8", accent2: "#22D3EE", motif: 11 },
  { id: "focus-pull-transition", name: "Focus Pull Transition", description: "Cinema follow-focus rack pull", category: "fx-cinematic", family: "cinematic-lens", accent: "#34D399", accent2: "#E2E8F0", motif: 12 },
  { id: "grain-evolution", name: "Grain Evolution", description: "Animated 16mm halide film grain", category: "fx-cinematic", family: "noise-dissolve", accent: "#94A3B8", accent2: "#F8FAFC", motif: 13 },
  { id: "infrared-color-transform", name: "Infrared Color Transformation", description: "Aerochrome crimson foliage IR shift", category: "fx-cinematic", family: "thermal-ir", accent: "#EC4899", accent2: "#EF4444", motif: 14 },
  { id: "night-vision-transition", name: "Night Vision Transition", description: "Phosphor green NVG scan & amplify", category: "fx-cinematic", family: "thermal-ir", accent: "#10B981", accent2: "#6EE7B7", motif: 15 },
  { id: "thermal-mapping-anim", name: "Thermal Mapping Animation", description: "Live false-color FLIR temperature map", category: "fx-cinematic", family: "thermal-ir", accent: "#F43F5E", accent2: "#38BDF8", motif: 16 },
  { id: "negative-to-positive", name: "Negative-to-Positive Transition", description: "Film negative invert develop wash", category: "fx-cinematic", family: "hologram-prism", accent: "#CBD5E1", accent2: "#22D3EE", motif: 17 },
  { id: "monochrome-to-color", name: "Monochrome-to-Color Transition", description: "B&W silver wash blooming to color", category: "fx-cinematic", family: "cinematic-lens", accent: "#64748B", accent2: "#F59E0B", motif: 18 },

  // ================= PACK 2: CREATIVE TRANSFORMATIONS (33) =================
  { id: "double-exposure-reveal", name: "Double Exposure Reveal", description: "Screen-blended dual ghost silhouette", category: "fx-creative", family: "hologram-prism", accent: "#E879F9", accent2: "#38BDF8", motif: 1 },
  { id: "halftone-dot-transform", name: "Halftone Dot Transformation", description: "Print raster halftone dot matrix", category: "fx-creative", family: "halftone-dots", accent: "#22D3EE", accent2: "#FACC15", motif: 2 },
  { id: "lenticular-image-shift", name: "Lenticular Image Shift", description: "Ridged parallax lenticular tilt slats", category: "fx-creative", family: "hologram-prism", accent: "#38BDF8", accent2: "#F472B6", motif: 3 },
  { id: "iridescent-hologram-surface", name: "Iridescent Hologram Surface", description: "Soap-film rainbow foil sheen", category: "fx-creative", family: "hologram-prism", accent: "#22D3EE", accent2: "#E879F9", motif: 4 },
  { id: "topographic-contour-reveal", name: "Topographic Contour Reveal", description: "Elevation contour line scan", category: "fx-creative", family: "blueprint-edge", accent: "#34D399", accent2: "#22D3EE", motif: 5 },
  { id: "pointillism-reconstruction", name: "Pointillism Reconstruction", description: "Seurat-style painted dot buildup", category: "fx-creative", family: "halftone-dots", accent: "#F59E0B", accent2: "#EC4899", motif: 6 },
  { id: "duotone-transformation", name: "Duotone Transformation", description: "Two-ink editorial gradient map", category: "fx-creative", family: "thermal-ir", accent: "#8B5CF6", accent2: "#22D3EE", motif: 7 },
  { id: "solarization-transition", name: "Solarization Transition", description: "Sabattier tonal curve inversion", category: "fx-creative", family: "thermal-ir", accent: "#FACC15", accent2: "#A855F7", motif: 8 },
  { id: "posterization-reveal", name: "Posterization Reveal", description: "Stepped pop-art tonal band quantization", category: "fx-creative", family: "halftone-dots", accent: "#F43F5E", accent2: "#38BDF8", motif: 9 },
  { id: "color-quantization", name: "Color Quantization", description: "Indexed 8-bit palette reduction", category: "fx-creative", family: "glitch-pixel", accent: "#10B981", accent2: "#F59E0B", motif: 10 },
  { id: "color-channel-separation", name: "Color Channel Separation", description: "Split RGB/CYM plate offset", category: "fx-creative", family: "glitch-pixel", accent: "#EF4444", accent2: "#06B6D4", motif: 11 },
  { id: "spectral-refraction", name: "Spectral Refraction", description: "Glass prism rainbow wavelength split", category: "fx-creative", family: "hologram-prism", accent: "#EC4899", accent2: "#22D3EE", motif: 12 },
  { id: "prismatic-light-sweep", name: "Prismatic Light Sweep", description: "Diagonal rainbow caustic beam", category: "fx-creative", family: "hologram-prism", accent: "#A78BFA", accent2: "#FACC15", motif: 13 },
  { id: "caustic-light-animation", name: "Caustic Light Animation", description: "Refracted water-pool light webs", category: "fx-creative", family: "ripple-wave", accent: "#38BDF8", accent2: "#BAE6FD", motif: 14 },
  { id: "subsurface-scattering", name: "Subsurface Scattering", description: "Soft translucent wax-skin glow", category: "fx-creative", family: "spotlight-depth", accent: "#FB7185", accent2: "#FDE68A", motif: 15 },
  { id: "iridescent-foil-reveal", name: "Iridescent Foil Reveal", description: "Metallic holographic stamp shimmer", category: "fx-creative", family: "hologram-prism", accent: "#C084FC", accent2: "#34D399", motif: 16 },
  { id: "pearlescent-surface", name: "Pearlescent Surface Animation", description: "Nacreous pastel luster sheen", category: "fx-creative", family: "hologram-prism", accent: "#F9A8D4", accent2: "#67E8F9", motif: 17 },
  { id: "kaleidoscope-reflection", name: "Kaleidoscope Reflection", description: "8-fold radial mirror symmetry", category: "fx-creative", family: "kaleidoscope-tunnel", accent: "#E879F9", accent2: "#22D3EE", motif: 18 },
  { id: "mirror-symmetry-anim", name: "Mirror Symmetry Animation", description: "Quad-axis folded mirror bloom", category: "fx-creative", family: "kaleidoscope-tunnel", accent: "#38BDF8", accent2: "#818CF8", motif: 19 },
  { id: "infinite-mirror-effect", name: "Infinite Mirror Effect", description: "Nested vanishing mirror reflections", category: "fx-creative", family: "kaleidoscope-tunnel", accent: "#22D3EE", accent2: "#F59E0B", motif: 20 },
  { id: "recursive-image-tunnel", name: "Recursive Image Tunnel", description: "Rotating inward portal stack", category: "fx-creative", family: "kaleidoscope-tunnel", accent: "#A78BFA", accent2: "#F472B6", motif: 21 },
  { id: "droste-effect", name: "Droste Effect", description: "Self-similar spiral recursion zoom", category: "fx-creative", family: "kaleidoscope-tunnel", accent: "#34D399", accent2: "#38BDF8", motif: 22 },
  { id: "image-tunnel-projection", name: "Image Tunnel Projection", description: "3D cylindrical warp-tunnel zoom", category: "fx-creative", family: "kaleidoscope-tunnel", accent: "#F43F5E", accent2: "#22D3EE", motif: 23 },
  { id: "stereoscopic-depth-anim", name: "Stereoscopic Depth Animation", description: "Wiggle-3D parallax binocular shift", category: "fx-creative", family: "mesh-3d", accent: "#38BDF8", accent2: "#F43F5E", motif: 24 },
  { id: "anaglyph-3d-transition", name: "Anaglyph 3D Transition", description: "Red/Cyan 3D glasses depth split", category: "fx-creative", family: "glitch-pixel", accent: "#EF4444", accent2: "#22D3EE", motif: 25 },
  { id: "rgb-channel-drift", name: "RGB Channel Drift", description: "Smooth phase-shifted R/G/B separation", category: "fx-creative", family: "glitch-pixel", accent: "#F43F5E", accent2: "#10B981", motif: 26 },
  { id: "cmyk-print-registration", name: "CMYK Print Registration", description: "Halftone CMYK plates snapping to align", category: "fx-creative", family: "halftone-dots", accent: "#06B6D4", accent2: "#EC4899", motif: 27 },
  { id: "holographic-image-proj", name: "Holographic Image Projection", description: "Sci-fi cyan scanline holo-emitter", category: "fx-creative", family: "blueprint-edge", accent: "#22D3EE", accent2: "#A5F3FC", motif: 28 },
  { id: "hologram-scan-reveal", name: "Hologram Scan Reveal", description: "Sweeping volumetric laser slice", category: "fx-creative", family: "blueprint-edge", accent: "#38BDF8", accent2: "#34D399", motif: 29 },
  { id: "laser-scan-reconstruct", name: "Laser Scan Reconstruction", description: "Horizontal lidar beam buildup", category: "fx-creative", family: "blueprint-edge", accent: "#F43F5E", accent2: "#22D3EE", motif: 30 },
  { id: "radar-scan-reveal", name: "Radar Scan Reveal", description: "Rotating polar radar sweep mask", category: "fx-creative", family: "geometric-mask", accent: "#10B981", accent2: "#34D399", motif: 31 },
  { id: "xray-scan-transition", name: "X-Ray Scan Transition", description: "Moving diagnostic radiograph window", category: "fx-creative", family: "blueprint-edge", accent: "#93C5FD", accent2: "#FFFFFF", motif: 32 },
  { id: "medical-scan-reconstruct", name: "Medical Scan Reconstruction", description: "CT cross-section slice stack", category: "fx-creative", family: "blueprint-edge", accent: "#38BDF8", accent2: "#FACC15", motif: 33 },

  // ================= PACK 3: INTERACTIVE CURSOR / TOUCH (27) =================
  { id: "liquid-lens-refraction", name: "Liquid Lens Refraction", description: "Interactive fluid glass lens warp", category: "fx-interactive", family: "refraction-lens", accent: "#22D3EE", accent2: "#38BDF8", motif: 1, interactiveDefault: true },
  { id: "mouse-driven-refraction", name: "Mouse-Driven Refraction", description: "Cursor bends light rays in real time", category: "fx-interactive", family: "refraction-lens", accent: "#A78BFA", accent2: "#22D3EE", motif: 2, interactiveDefault: true },
  { id: "dynamic-glass-surface", name: "Dynamic Glass Surface", description: "Frosted fluted glass cursor sweep", category: "fx-interactive", family: "refraction-lens", accent: "#BAE6FD", accent2: "#38BDF8", motif: 3, interactiveDefault: true },
  { id: "depth-map-parallax", name: "Depth Map Parallax", description: "Luminance-driven 2.5D tilt parallax", category: "fx-interactive", family: "mesh-3d", accent: "#34D399", accent2: "#22D3EE", motif: 4, interactiveDefault: true },
  { id: "realtime-light-reflection", name: "Real-Time Light Reflection", description: "Specular Phong gloss follows pointer", category: "fx-interactive", family: "spotlight-depth", accent: "#FACC15", accent2: "#FFFFFF", motif: 5, interactiveDefault: true },
  { id: "interactive-spotlight-reveal", name: "Interactive Spotlight Reveal", description: "Darkroom beam illuminates under cursor", category: "fx-interactive", family: "spotlight-depth", accent: "#FDE047", accent2: "#38BDF8", motif: 6, interactiveDefault: true },
  { id: "cursor-surface-displacement", name: "Cursor Surface Displacement", description: "Pointer pushes elastic pixel mesh", category: "fx-interactive", family: "mesh-3d", accent: "#F472B6", accent2: "#22D3EE", motif: 7, interactiveDefault: true },
  { id: "image-surface-ripple", name: "Image Surface Ripple Mapping", description: "Touch/click spawns water ripples", category: "fx-interactive", family: "ripple-wave", accent: "#38BDF8", accent2: "#67E8F9", motif: 8, interactiveDefault: true },
  { id: "optical-flow-distortion", name: "Optical Flow Distortion", description: "Velocity-trailed fluid smearing", category: "fx-interactive", family: "ripple-wave", accent: "#C084FC", accent2: "#38BDF8", motif: 9, interactiveDefault: true },
  { id: "perspective-lens-tracking", name: "Perspective Lens Tracking", description: "3D gimbal card tracking cursor", category: "fx-interactive", family: "mesh-3d", accent: "#22D3EE", accent2: "#818CF8", motif: 10, interactiveDefault: true },
  { id: "interactive-magnification", name: "Interactive Magnification", description: "Live 2.2x optical loupe lens", category: "fx-interactive", family: "refraction-lens", accent: "#F59E0B", accent2: "#22D3EE", motif: 11, interactiveDefault: true },
  { id: "realtime-shadow-projection", name: "Real-Time Shadow Projection", description: "Dynamic offset drop-shadow light", category: "fx-interactive", family: "spotlight-depth", accent: "#64748B", accent2: "#FACC15", motif: 12, interactiveDefault: true },
  { id: "dynamic-image-refraction", name: "Dynamic Image Refraction", description: "Crystal facet refraction angle shift", category: "fx-interactive", family: "refraction-lens", accent: "#38BDF8", accent2: "#E879F9", motif: 13, interactiveDefault: true },
  { id: "multi-layer-depth-sep", name: "Multi-Layer Depth Separation", description: "Separated foreground/mid/bg planes", category: "fx-interactive", family: "mesh-3d", accent: "#22D3EE", accent2: "#F472B6", motif: 14, interactiveDefault: true },
  { id: "image-depth-parallax-map", name: "Image Depth Parallax Mapping", description: "Steep parallax occlusion displacement", category: "fx-interactive", family: "mesh-3d", accent: "#34D399", accent2: "#818CF8", motif: 15, interactiveDefault: true },
  { id: "scroll-scrubbed-image", name: "Scroll-Scrubbed Image Animation", description: "Zoom & grade bound to scroll progress", category: "fx-interactive", family: "cinematic-lens", accent: "#38BDF8", accent2: "#F59E0B", motif: 16, interactiveDefault: true },
  { id: "mouse-tracked-image", name: "Mouse-Tracked Image Animation", description: "Smooth damped pointer follow pan", category: "fx-interactive", family: "refraction-lens", accent: "#22D3EE", accent2: "#34D399", motif: 17, interactiveDefault: true },
  { id: "touch-responsive-image", name: "Touch-Responsive Image Animation", description: "Pressure-ripple touch feedback", category: "fx-interactive", family: "ripple-wave", accent: "#F472B6", accent2: "#38BDF8", motif: 18, interactiveDefault: true },
  { id: "gesture-controlled-image", name: "Gesture-Controlled Image Animation", description: "Swipe velocity tilt & inertia", category: "fx-interactive", family: "mesh-3d", accent: "#FACC15", accent2: "#22D3EE", motif: 19, interactiveDefault: true },
  { id: "multi-touch-distortion", name: "Multi-Touch Image Distortion", description: "Dual-node pinch/twist warp field", category: "fx-interactive", family: "ripple-wave", accent: "#A78BFA", accent2: "#F43F5E", motif: 20, interactiveDefault: true },
  { id: "cursor-spotlight-tracking", name: "Cursor Spotlight Tracking", description: "Soft radial vignette spotlight", category: "fx-interactive", family: "spotlight-depth", accent: "#FDE047", accent2: "#FB923C", motif: 21, interactiveDefault: true },
  { id: "interactive-magnifying-lens", name: "Interactive Magnifying Lens", description: "Beveled crystal zoom loupe", category: "fx-interactive", family: "refraction-lens", accent: "#38BDF8", accent2: "#FDE68A", motif: 22, interactiveDefault: true },
  { id: "interactive-mesh-warp", name: "Interactive Image Mesh Warp", description: "Cursor pulls elastic vertex grid", category: "fx-interactive", family: "mesh-3d", accent: "#EC4899", accent2: "#22D3EE", motif: 23, interactiveDefault: true },
  { id: "interactive-particle-field", name: "Interactive Image Particle Field", description: "Pixels scatter away from pointer", category: "fx-interactive", family: "noise-dissolve", accent: "#22D3EE", accent2: "#FACC15", motif: 24, interactiveDefault: true },
  { id: "interactive-surface-wave", name: "Interactive Image Surface Wave", description: "Pointer wakes fluid surface ripples", category: "fx-interactive", family: "ripple-wave", accent: "#06B6D4", accent2: "#A78BFA", motif: 25, interactiveDefault: true },
  { id: "interactive-reflection", name: "Interactive Image Reflection", description: "Dynamic chrome mirror tilt sweep", category: "fx-interactive", family: "hologram-prism", accent: "#E2E8F0", accent2: "#38BDF8", motif: 26, interactiveDefault: true },
  { id: "interactive-perspective-warp", name: "Interactive Image Perspective Warp", description: "Corner-weighted 3D pointer tilt", category: "fx-interactive", family: "mesh-3d", accent: "#818CF8", accent2: "#22D3EE", motif: 27, interactiveDefault: true },

  // ================= PACK 4: ARTISTIC & EXPERIMENTAL (46) =================
  { id: "oil-painting-conversion", name: "Oil Painting Conversion", description: "Impasto brush-kernel painterly look", category: "fx-artistic", family: "painterly-art", accent: "#F59E0B", accent2: "#EC4899", motif: 1 },
  { id: "watercolor-bleed-reveal", name: "Watercolor Bleed Reveal", description: "Wet-edge pigment bloom into paper", category: "fx-artistic", family: "painterly-art", accent: "#38BDF8", accent2: "#F472B6", motif: 2 },
  { id: "ink-diffusion-reconstruct", name: "Ink Diffusion Reconstruction", description: "Sumi-e black ink spread reveal", category: "fx-artistic", family: "painterly-art", accent: "#94A3B8", accent2: "#22D3EE", motif: 3 },
  { id: "smoke-dissolve", name: "Smoke Dissolve", description: "Curling turbulent smoke reveal", category: "fx-artistic", family: "noise-dissolve", accent: "#CBD5E1", accent2: "#64748B", motif: 4 },
  { id: "paper-texture-evolution", name: "Paper Texture Evolution", description: "Fibrous cotton paper grain morph", category: "fx-artistic", family: "painterly-art", accent: "#FDE68A", accent2: "#D97706", motif: 5 },
  { id: "chromatic-print-separation", name: "Chromatic Print Separation", description: "Risograph ink layer registration", category: "fx-artistic", family: "halftone-dots", accent: "#FB7185", accent2: "#22D3EE", motif: 6 },
  { id: "xray-transformation", name: "X-Ray Transformation", description: "High-contrast skeletal cyan inversion", category: "fx-artistic", family: "blueprint-edge", accent: "#67E8F9", accent2: "#FFFFFF", motif: 7 },
  { id: "blueprint-conversion", name: "Blueprint Conversion", description: "Cyanotype architectural CAD lines", category: "fx-artistic", family: "blueprint-edge", accent: "#3B82F6", accent2: "#93C5FD", motif: 8 },
  { id: "sketch-to-photo", name: "Sketch-to-Photo Transition", description: "Graphite edge sketch blooming to photo", category: "fx-artistic", family: "blueprint-edge", accent: "#E2E8F0", accent2: "#F59E0B", motif: 9 },
  { id: "mosaic-tile-reconstruct", name: "Mosaic Tile Reconstruction", description: "Stained-glass ceramic tile cells", category: "fx-artistic", family: "voronoi-grid", accent: "#F43F5E", accent2: "#FACC15", motif: 10 },
  { id: "ascii-image-conversion", name: "ASCII Image Conversion", description: "Monospace ASCII glyph matrix render", category: "fx-artistic", family: "glitch-pixel", accent: "#34D399", accent2: "#10B981", motif: 11 },
  { id: "wireframe-reconstruct", name: "Wireframe Reconstruction", description: "3D vector edge mesh draw-in", category: "fx-artistic", family: "blueprint-edge", accent: "#22D3EE", accent2: "#818CF8", motif: 12 },
  { id: "embossed-surface", name: "Embossed Surface", description: "Directional Sobel bas-relief carving", category: "fx-artistic", family: "painterly-art", accent: "#94A3B8", accent2: "#E2E8F0", motif: 13 },
  { id: "etching-line-reveal", name: "Etching Line Reveal", description: "Engraved copperplate cross-hatching", category: "fx-artistic", family: "blueprint-edge", accent: "#CBD5E1", accent2: "#F59E0B", motif: 14 },
  { id: "liquid-chrome-surface", name: "Liquid Chrome Surface", description: "Molten mercury specular metal", category: "fx-artistic", family: "hologram-prism", accent: "#E2E8F0", accent2: "#38BDF8", motif: 15 },
  { id: "liquid-metal-morph", name: "Liquid Metal Morph", description: "T-1000 silver chrome ripple morph", category: "fx-artistic", family: "ripple-wave", accent: "#CBD5E1", accent2: "#94A3B8", motif: 16 },
  { id: "chrome-reflection-sweep", name: "Chrome Reflection Sweep", description: "Metallic specular bar glide", category: "fx-artistic", family: "hologram-prism", accent: "#F8FAFC", accent2: "#64748B", motif: 17 },
  { id: "heat-haze-distortion", name: "Heat Haze Distortion", description: "Desert shimmer thermal air waves", category: "fx-artistic", family: "ripple-wave", accent: "#FB923C", accent2: "#FDE047", motif: 18 },
  { id: "water-refraction", name: "Water Refraction", description: "Submerged pool surface refraction", category: "fx-artistic", family: "refraction-lens", accent: "#0EA5E9", accent2: "#67E8F9", motif: 19 },
  { id: "underwater-caustics", name: "Underwater Caustics", description: "Dancing ocean floor light caustics", category: "fx-artistic", family: "ripple-wave", accent: "#22D3EE", accent2: "#3B82F6", motif: 20 },
  { id: "frosted-glass-reveal", name: "Frosted Glass Reveal", description: "Cryo-frost blur clearing to sharp", category: "fx-artistic", family: "refraction-lens", accent: "#E0F2FE", accent2: "#38BDF8", motif: 21 },
  { id: "condensation-reveal", name: "Condensation Reveal", description: "Steamy window wipe-clear reveal", category: "fx-artistic", family: "refraction-lens", accent: "#BAE6FD", accent2: "#94A3B8", motif: 22 },
  { id: "ice-crystal-formation", name: "Ice Crystal Formation", description: "Crystalline frost facets freezing in", category: "fx-artistic", family: "voronoi-grid", accent: "#67E8F9", accent2: "#E0F2FE", motif: 23 },
  { id: "crystallization-transition", name: "Crystallization Transition", description: "Faceted mineral crystal refraction", category: "fx-artistic", family: "voronoi-grid", accent: "#A78BFA", accent2: "#67E8F9", motif: 24 },
  { id: "marble-texture-flow", name: "Marble Texture Flow", description: "Swirling liquid marble veining", category: "fx-artistic", family: "painterly-art", accent: "#E2E8F0", accent2: "#A78BFA", motif: 25 },
  { id: "canvas-texture-reveal", name: "Canvas Texture Reveal", description: "Woven linen canvas weave fade-in", category: "fx-artistic", family: "painterly-art", accent: "#FDE68A", accent2: "#94A3B8", motif: 26 },
  { id: "glitch-displacement-map", name: "Glitch Displacement Mapping", description: "Digital scanline block tear & RGB", category: "fx-artistic", family: "glitch-pixel", accent: "#F43F5E", accent2: "#22D3EE", motif: 27 },
  { id: "datamosh-transition", name: "Datamosh Transition", description: "I-frame compression smear artifact", category: "fx-artistic", family: "glitch-pixel", accent: "#10B981", accent2: "#E879F9", motif: 28 },
  { id: "pixel-sorting-anim", name: "Pixel Sorting Animation", description: "Luminance-sorted vertical pixel streaks", category: "fx-artistic", family: "glitch-pixel", accent: "#FACC15", accent2: "#38BDF8", motif: 29 },
  { id: "pixel-stretching", name: "Pixel Stretching", description: "Edge pixel slit-scan smear", category: "fx-artistic", family: "glitch-pixel", accent: "#FB7185", accent2: "#818CF8", motif: 30 },
  { id: "pixel-flow-reconstruct", name: "Pixel Flow Reconstruction", description: "Vector-field pixel stream assembly", category: "fx-artistic", family: "noise-dissolve", accent: "#22D3EE", accent2: "#34D399", motif: 31 },
  { id: "pixel-gravity-sim", name: "Pixel Gravity Simulation", description: "Pixels fall and settle under gravity", category: "fx-artistic", family: "noise-dissolve", accent: "#F59E0B", accent2: "#38BDF8", motif: 32 },
  { id: "pixel-rain-reveal", name: "Pixel Rain Reveal", description: "Matrix-style vertical pixel waterfall", category: "fx-artistic", family: "glitch-pixel", accent: "#34D399", accent2: "#22D3EE", motif: 33 },
  { id: "pixel-growth-anim", name: "Pixel Growth Animation", description: "Blocky macro-pixels refine to HD", category: "fx-artistic", family: "halftone-dots", accent: "#38BDF8", accent2: "#F472B6", motif: 34 },
  { id: "pixel-clustering", name: "Pixel Clustering", description: "K-means color cluster convergence", category: "fx-artistic", family: "voronoi-grid", accent: "#EC4899", accent2: "#FACC15", motif: 35 },
  { id: "paint-stroke-reveal", name: "Paint Stroke Reveal", description: "Sweeping acrylic brush mask wipe", category: "fx-artistic", family: "painterly-art", accent: "#F43F5E", accent2: "#FBBF24", motif: 36 },
  { id: "brushstroke-image-reveal", name: "Brushstroke Image Reveal", description: "Layered diagonal impasto strokes", category: "fx-artistic", family: "painterly-art", accent: "#8B5CF6", accent2: "#38BDF8", motif: 37 },
  { id: "generative-brush-anim", name: "Generative Brush Animation", description: "Procedural living brush strokes", category: "fx-artistic", family: "painterly-art", accent: "#10B981", accent2: "#FACC15", motif: 38 },
  { id: "contour-line-drawing", name: "Contour Line Drawing", description: "Continuous pen contour trace-in", category: "fx-artistic", family: "blueprint-edge", accent: "#F8FAFC", accent2: "#38BDF8", motif: 39 },
  { id: "edge-detection-reveal", name: "Edge Detection Reveal", description: "Neon Sobel edge glow before fill", category: "fx-artistic", family: "blueprint-edge", accent: "#22D3EE", accent2: "#E879F9", motif: 40 },
  { id: "image-wireframe-draw", name: "Image Wireframe Draw", description: "Animated vector polygon trace", category: "fx-artistic", family: "blueprint-edge", accent: "#A78BFA", accent2: "#22D3EE", motif: 41 },
  { id: "blueprint-to-photo", name: "Blueprint-to-Photo Transition", description: "CAD blueprint morphing to full photo", category: "fx-artistic", family: "blueprint-edge", accent: "#3B82F6", accent2: "#FACC15", motif: 42 },
  { id: "sketch-to-color", name: "Sketch-to-Color Reveal", description: "Pencil line-art flooded with color", category: "fx-artistic", family: "painterly-art", accent: "#94A3B8", accent2: "#F472B6", motif: 43 },
  { id: "painting-to-photo", name: "Painting-to-Photo Transition", description: "Canvas oil brushwork refining to lens", category: "fx-artistic", family: "painterly-art", accent: "#F59E0B", accent2: "#34D399", motif: 44 },
  { id: "topographic-contour-anim", name: "Topographic Contour Animation", description: "Animated elevation isolines ripple", category: "fx-artistic", family: "blueprint-edge", accent: "#34D399", accent2: "#FACC15", motif: 45 },
  { id: "elevation-map-reveal", name: "Elevation Map Reveal", description: "3D heightmap terrain extrusion", category: "fx-artistic", family: "mesh-3d", accent: "#22D3EE", accent2: "#10B981", motif: 46 },

  // ================= PACK 5: 3D & WEBGL MESH (49) =================
  { id: "displacement-mesh-3d", name: "3D Displacement Mesh", description: "WebGL luminance Z-extruded vertex mesh", category: "fx-webgl3d", family: "mesh-3d", accent: "#22D3EE", accent2: "#818CF8", motif: 1 },
  { id: "vertex-wave-deformation", name: "Vertex Wave Deformation", description: "Real-time GLSL sine vertex wave", category: "fx-webgl3d", family: "mesh-3d", accent: "#38BDF8", accent2: "#34D399", motif: 2 },
  { id: "surface-wave-simulation", name: "Surface Wave Simulation", description: "2D shallow-water heightfield sim", category: "fx-webgl3d", family: "ripple-wave", accent: "#0EA5E9", accent2: "#BAE6FD", motif: 3 },
  { id: "camera-orbit-3d", name: "3D Camera Orbit", description: "Smooth perspective orbital camera pan", category: "fx-webgl3d", family: "mesh-3d", accent: "#A78BFA", accent2: "#22D3EE", motif: 4 },
  { id: "multi-plane-depth-proj", name: "Multi-Plane Depth Projection", description: "Parallax Z-slice layered 3D planes", category: "fx-webgl3d", family: "mesh-3d", accent: "#F472B6", accent2: "#38BDF8", motif: 5 },
  { id: "texture-dissolve", name: "Texture Dissolve", description: "3D procedural fBM texture burn", category: "fx-webgl3d", family: "noise-dissolve", accent: "#F97316", accent2: "#22D3EE", motif: 6 },
  { id: "dynamic-env-reflection", name: "Dynamic Environment Reflection", description: "Cubemap-style glossy specular sweep", category: "fx-webgl3d", family: "hologram-prism", accent: "#E2E8F0", accent2: "#22D3EE", motif: 7 },
  { id: "image-folding-3d", name: "3D Image Folding", description: "Perspective hinged 3D panel fold", category: "fx-webgl3d", family: "mesh-3d", accent: "#F59E0B", accent2: "#38BDF8", motif: 8 },
  { id: "volumetric-projection", name: "Volumetric Projection", description: "Depth-extruded 3D light projection", category: "fx-webgl3d", family: "spotlight-depth", accent: "#38BDF8", accent2: "#E879F9", motif: 9 },
  { id: "mesh-explosion-reconstruct", name: "Mesh Explosion & Reconstruction", description: "Triangles burst in 3D then reassemble", category: "fx-webgl3d", family: "voronoi-grid", accent: "#FB7185", accent2: "#22D3EE", motif: 10 },
  { id: "realtime-shader-transition", name: "Real-Time Shader Transition", description: "GLSL uniform-driven smooth crossfade", category: "fx-webgl3d", family: "hologram-prism", accent: "#22D3EE", accent2: "#A78BFA", motif: 11 },
  { id: "depth-based-camera-move", name: "Depth-Based Camera Movement", description: "Ken Burns + Z-parallax camera push", category: "fx-webgl3d", family: "cinematic-lens", accent: "#38BDF8", accent2: "#FACC15", motif: 12 },
  { id: "fabric-wave-simulation", name: "Fabric Wave Simulation", description: "Wind-blown flag cloth vertex ripple", category: "fx-webgl3d", family: "mesh-3d", accent: "#F472B6", accent2: "#A78BFA", motif: 13 },
  { id: "silk-surface-ripple", name: "Silk Surface Ripple", description: "Soft satin sheen cloth undulation", category: "fx-webgl3d", family: "ripple-wave", accent: "#F9A8D4", accent2: "#C084FC", motif: 14 },
  { id: "radial-lens-warp", name: "Radial Lens Warp", description: "Concentric radial UV lens stretch", category: "fx-webgl3d", family: "refraction-lens", accent: "#22D3EE", accent2: "#3B82F6", motif: 15 },
  { id: "spherical-lens-distortion", name: "Spherical Lens Distortion", description: "3D crystal orb spherical UV map", category: "fx-webgl3d", family: "refraction-lens", accent: "#38BDF8", accent2: "#F59E0B", motif: 16 },
  { id: "fisheye-transformation", name: "Fisheye Transformation", description: "Ultra-wide 180° fisheye barrel bulge", category: "fx-webgl3d", family: "refraction-lens", accent: "#34D399", accent2: "#22D3EE", motif: 17 },
  { id: "barrel-distortion", name: "Barrel Distortion", description: "Outward convex cinema lens curve", category: "fx-webgl3d", family: "refraction-lens", accent: "#F59E0B", accent2: "#EC4899", motif: 18 },
  { id: "pincushion-distortion", name: "Pincushion Distortion", description: "Inward concave optical pinch warp", category: "fx-webgl3d", family: "refraction-lens", accent: "#818CF8", accent2: "#22D3EE", motif: 19 },
  { id: "voxel-reconstruction", name: "Voxel Reconstruction", description: "3D cube grid voxel assembly", category: "fx-webgl3d", family: "voronoi-grid", accent: "#22D3EE", accent2: "#34D399", motif: 20 },
  { id: "voxel-3d-transform", name: "3D Voxel Transformation", description: "Rotating isometric voxel blocks", category: "fx-webgl3d", family: "mesh-3d", accent: "#A78BFA", accent2: "#FACC15", motif: 21 },
  { id: "particle-image-formation", name: "Particle Image Formation", description: "Swarming particles form photograph", category: "fx-webgl3d", family: "noise-dissolve", accent: "#38BDF8", accent2: "#22D3EE", motif: 22 },
  { id: "particle-flow-mapping", name: "Particle Flow Mapping", description: "Curl-noise particle ribbon trails", category: "fx-webgl3d", family: "noise-dissolve", accent: "#E879F9", accent2: "#38BDF8", motif: 23 },
  { id: "image-to-particle-conv", name: "Image-to-Particle Conversion", description: "Image disintegrates into 3D dust", category: "fx-webgl3d", family: "noise-dissolve", accent: "#FACC15", accent2: "#F43F5E", motif: 24 },
  { id: "particle-repulsion", name: "Particle Repulsion", description: "Radial repulsion force field burst", category: "fx-webgl3d", family: "noise-dissolve", accent: "#FB7185", accent2: "#38BDF8", motif: 25 },
  { id: "particle-attraction", name: "Particle Attraction", description: "Gravitational vortex pull inward", category: "fx-webgl3d", family: "noise-dissolve", accent: "#34D399", accent2: "#A78BFA", motif: 26 },
  { id: "fluid-particle-sim", name: "Fluid Particle Simulation", description: "Navier-Stokes fluid particle swirl", category: "fx-webgl3d", family: "ripple-wave", accent: "#22D3EE", accent2: "#0EA5E9", motif: 27 },
  { id: "image-mesh-warping", name: "Image Mesh Warping", description: "Bilinear control-lattice mesh warp", category: "fx-webgl3d", family: "mesh-3d", accent: "#38BDF8", accent2: "#F472B6", motif: 28 },
  { id: "mesh-pin-animation", name: "Mesh Pin Animation", description: "Pinned corner & center elastic pull", category: "fx-webgl3d", family: "mesh-3d", accent: "#F59E0B", accent2: "#22D3EE", motif: 29 },
  { id: "puppet-warp-animation", name: "Puppet Warp Animation", description: "Articulated skeletal mesh bend", category: "fx-webgl3d", family: "mesh-3d", accent: "#EC4899", accent2: "#FACC15", motif: 30 },
  { id: "elastic-mesh-deform", name: "Elastic Mesh Deformation", description: "Springy jelly vertex oscillation", category: "fx-webgl3d", family: "mesh-3d", accent: "#34D399", accent2: "#38BDF8", motif: 31 },
  { id: "rubber-sheet-distortion", name: "Rubber Sheet Distortion", description: "Biaxial rubber membrane stretch", category: "fx-webgl3d", family: "mesh-3d", accent: "#F43F5E", accent2: "#A78BFA", motif: 32 },
  { id: "cloth-simulation-image", name: "Cloth Simulation Image", description: "Gravity-draped undulating silk cloth", category: "fx-webgl3d", family: "mesh-3d", accent: "#BAE6FD", accent2: "#818CF8", motif: 33 },
  { id: "image-origami-folding", name: "Image Origami Folding", description: "Diagonal triangular origami crease", category: "fx-webgl3d", family: "voronoi-grid", accent: "#FBBF24", accent2: "#38BDF8", motif: 34 },
  { id: "paper-unfolding", name: "Paper Unfolding", description: "Accordion multi-panel unfold reveal", category: "fx-webgl3d", family: "mesh-3d", accent: "#E2E8F0", accent2: "#22D3EE", motif: 35 },
  { id: "paper-cutout-animation", name: "Paper Cutout Animation", description: "Layered paper-craft shadow depth", category: "fx-webgl3d", family: "spotlight-depth", accent: "#FDE68A", accent2: "#FB7185", motif: 36 },
  { id: "layered-paper-reveal", name: "Layered Paper Reveal", description: "Stepped cardstock depth layers", category: "fx-webgl3d", family: "geometric-mask", accent: "#38BDF8", accent2: "#F59E0B", motif: 37 },
  { id: "low-poly-reconstruct", name: "Low-Poly Reconstruction", description: "Delaunay flat-shaded triangle mesh", category: "fx-webgl3d", family: "voronoi-grid", accent: "#22D3EE", accent2: "#EC4899", motif: 38 },
  { id: "polygonal-image-morph", name: "Polygonal Image Morph", description: "Faceted low-poly vertex morph", category: "fx-webgl3d", family: "voronoi-grid", accent: "#818CF8", accent2: "#34D399", motif: 39 },
  { id: "isometric-image-proj", name: "Isometric Image Projection", description: "30° isometric 3D extruded slab", category: "fx-webgl3d", family: "mesh-3d", accent: "#38BDF8", accent2: "#F59E0B", motif: 40 },
  { id: "displacement-map-anim", name: "Displacement Map Animation", description: "Animated grayscale heightmap push", category: "fx-webgl3d", family: "mesh-3d", accent: "#34D399", accent2: "#22D3EE", motif: 41 },
  { id: "normal-map-lighting", name: "Normal Map Lighting Animation", description: "Dynamic relit 3D normal surface", category: "fx-webgl3d", family: "spotlight-depth", accent: "#A78BFA", accent2: "#FACC15", motif: 42 },
  { id: "bump-map-surface-anim", name: "Bump Map Surface Animation", description: "Micro-textured tactile light sweep", category: "fx-webgl3d", family: "spotlight-depth", accent: "#94A3B8", accent2: "#38BDF8", motif: 43 },
  { id: "environment-map-reflect", name: "Environment Map Reflection", description: "Glossy studio HDRI reflection glide", category: "fx-webgl3d", family: "hologram-prism", accent: "#E2E8F0", accent2: "#F472B6", motif: 44 },
  { id: "dynamic-material-morph", name: "Dynamic Material Morphing", description: "Matte-to-chrome PBR material shift", category: "fx-webgl3d", family: "hologram-prism", accent: "#F59E0B", accent2: "#E2E8F0", motif: 45 },
  { id: "shader-based-image-morph", name: "Shader-Based Image Morph", description: "GLSL UV flow morphing distortion", category: "fx-webgl3d", family: "ripple-wave", accent: "#EC4899", accent2: "#22D3EE", motif: 46 },
  { id: "procedural-texture-anim", name: "Procedural Texture Animation", description: "Live simplex-noise shader texture", category: "fx-webgl3d", family: "noise-dissolve", accent: "#818CF8", accent2: "#34D399", motif: 47 },
  { id: "realtime-image-distortion", name: "Real-Time Image Distortion", description: "High-FPS UV wave & pinch warp", category: "fx-webgl3d", family: "ripple-wave", accent: "#22D3EE", accent2: "#F43F5E", motif: 48 },
  { id: "interactive-image-shader", name: "Interactive Image Shader", description: "Pointer-reactive GLSL fragment shader", category: "fx-webgl3d", family: "refraction-lens", accent: "#38BDF8", accent2: "#FACC15", motif: 49, interactiveDefault: true },

  // ================= PACK 6: PROCEDURAL TRANSITIONS (44) =================
  { id: "gradient-noise-transition", name: "Gradient Noise Transition", description: "Smooth simplex noise wipe reveal", category: "fx-transitions", family: "noise-dissolve", accent: "#22D3EE", accent2: "#A78BFA", motif: 1 },
  { id: "cellular-automata-reveal", name: "Cellular Automata Reveal", description: "Conway-like block life growth mask", category: "fx-transitions", family: "glitch-pixel", accent: "#10B981", accent2: "#38BDF8", motif: 2 },
  { id: "voronoi-cell-transition", name: "Voronoi Cell Transition", description: "Organic Voronoi crystal cell wipe", category: "fx-transitions", family: "voronoi-grid", accent: "#38BDF8", accent2: "#F472B6", motif: 3 },
  { id: "perlin-noise-reveal", name: "Perlin Noise Reveal", description: "Cloud-like Perlin threshold dissolve", category: "fx-transitions", family: "noise-dissolve", accent: "#818CF8", accent2: "#22D3EE", motif: 4 },
  { id: "threshold-dissolve", name: "Threshold Dissolve", description: "Luminance-keyed crisp alpha burn", category: "fx-transitions", family: "noise-dissolve", accent: "#F59E0B", accent2: "#EF4444", motif: 5 },
  { id: "directional-pixel-diff", name: "Directional Pixel Diffusion", description: "Wind-blown directional sand dissolve", category: "fx-transitions", family: "noise-dissolve", accent: "#FBBF24", accent2: "#38BDF8", motif: 6 },
  { id: "liquid-chromatic-trans", name: "Liquid Chromatic Transition", description: "Chromatic liquid wave edge wipe", category: "fx-transitions", family: "ripple-wave", accent: "#EC4899", accent2: "#22D3EE", motif: 7 },
  { id: "radial-noise-reveal", name: "Radial Noise Reveal", description: "Jagged starburst radial noise expand", category: "fx-transitions", family: "geometric-mask", accent: "#22D3EE", accent2: "#FACC15", motif: 8 },
  { id: "organic-blob-mask", name: "Organic Blob Mask", description: "Metaball fluid blob clip-path reveal", category: "fx-transitions", family: "geometric-mask", accent: "#34D399", accent2: "#38BDF8", motif: 9 },
  { id: "fragmented-grid-transition", name: "Fragmented Grid Transition", description: "Staggered mosaic square tiles pop-in", category: "fx-transitions", family: "voronoi-grid", accent: "#38BDF8", accent2: "#A78BFA", motif: 10 },
  { id: "multi-scale-texture-trans", name: "Multi-Scale Texture Transition", description: "Octave fractal turbulence wipe", category: "fx-transitions", family: "noise-dissolve", accent: "#A78BFA", accent2: "#F472B6", motif: 11 },
  { id: "procedural-shape-trans", name: "Procedural Shape Transition", description: "Morphing SDF geometric reveal mask", category: "fx-transitions", family: "geometric-mask", accent: "#F59E0B", accent2: "#22D3EE", motif: 12 },
  { id: "smoke-flow-displacement", name: "Smoke Flow Displacement", description: "Advected curl-smoke edge reveal", category: "fx-transitions", family: "noise-dissolve", accent: "#94A3B8", accent2: "#38BDF8", motif: 13 },
  { id: "fire-texture-reveal", name: "Fire Texture Reveal", description: "Glowing plasma flame edge burn", category: "fx-transitions", family: "thermal-ir", accent: "#EF4444", accent2: "#FACC15", motif: 14 },
  { id: "liquid-splash-transition", name: "Liquid Splash Transition", description: "High-energy fluid splash mask", category: "fx-transitions", family: "ripple-wave", accent: "#0EA5E9", accent2: "#22D3EE", motif: 15 },
  { id: "ink-splash-reconstruct", name: "Ink Splash Reconstruction", description: "Calligraphic ink splatter bloom", category: "fx-transitions", family: "painterly-art", accent: "#CBD5E1", accent2: "#F43F5E", motif: 16 },
  { id: "paint-splash-reveal", name: "Paint Splash Reveal", description: "Vibrant pigment splash reveal", category: "fx-transitions", family: "painterly-art", accent: "#EC4899", accent2: "#FACC15", motif: 17 },
  { id: "torn-paper-reveal", name: "Torn Paper Reveal", description: "Jagged deckle-edge paper tear wipe", category: "fx-transitions", family: "geometric-mask", accent: "#FDE68A", accent2: "#94A3B8", motif: 18 },
  { id: "ripped-edge-transition", name: "Ripped Edge Transition", description: "Diagonal ripped collage edge", category: "fx-transitions", family: "geometric-mask", accent: "#FB7185", accent2: "#F8FAFC", motif: 19 },
  { id: "page-curl-reveal", name: "Page Curl Reveal", description: "3D glossy magazine corner curl", category: "fx-transitions", family: "mesh-3d", accent: "#E2E8F0", accent2: "#38BDF8", motif: 20 },
  { id: "page-peel-animation", name: "Page Peel Animation", description: "Diagonal sticker peel-back reveal", category: "fx-transitions", family: "mesh-3d", accent: "#F59E0B", accent2: "#FDE68A", motif: 21 },
  { id: "image-shutter-reveal", name: "Image Shutter Reveal", description: "Venetian blind multi-slat shutter", category: "fx-transitions", family: "geometric-mask", accent: "#22D3EE", accent2: "#64748B", motif: 22 },
  { id: "iris-aperture-reveal", name: "Iris Aperture Reveal", description: "Camera diaphragm blades iris open", category: "fx-transitions", family: "geometric-mask", accent: "#38BDF8", accent2: "#FACC15", motif: 23 },
  { id: "radial-slice-reveal", name: "Radial Slice Reveal", description: "Clockwork radial pie-slice sweep", category: "fx-transitions", family: "geometric-mask", accent: "#A78BFA", accent2: "#22D3EE", motif: 24 },
  { id: "spiral-mask-reveal", name: "Spiral Mask Reveal", description: "Rotating Archimedean spiral wipe", category: "fx-transitions", family: "kaleidoscope-tunnel", accent: "#EC4899", accent2: "#38BDF8", motif: 25 },
  { id: "concentric-circle-reveal", name: "Concentric Circle Reveal", description: "Expanding bullseye ring mask", category: "fx-transitions", family: "ripple-wave", accent: "#22D3EE", accent2: "#34D399", motif: 26 },
  { id: "geometric-mask-anim", name: "Geometric Mask Animation", description: "Rotating diamond-to-square mask", category: "fx-transitions", family: "geometric-mask", accent: "#F59E0B", accent2: "#818CF8", motif: 27 },
  { id: "polygon-mask-reveal", name: "Polygon Mask Reveal", description: "Multi-vertex expanding polygon clip", category: "fx-transitions", family: "geometric-mask", accent: "#34D399", accent2: "#22D3EE", motif: 28 },
  { id: "hexagon-grid-reveal", name: "Hexagon Grid Reveal", description: "Staggered sci-fi hex-cell reveal", category: "fx-transitions", family: "voronoi-grid", accent: "#22D3EE", accent2: "#0EA5E9", motif: 29 },
  { id: "triangle-grid-reconstruct", name: "Triangle Grid Reconstruction", description: "Geometric triangular shutter flip", category: "fx-transitions", family: "voronoi-grid", accent: "#F472B6", accent2: "#38BDF8", motif: 30 },
  { id: "honeycomb-transition", name: "Honeycomb Transition", description: "Golden hexagonal honeycomb bloom", category: "fx-transitions", family: "voronoi-grid", accent: "#FACC15", accent2: "#F59E0B", motif: 31 },
  { id: "voronoi-fragment-reveal", name: "Voronoi Fragment Reveal", description: "Shattered Voronoi glass reassembly", category: "fx-transitions", family: "voronoi-grid", accent: "#E0F2FE", accent2: "#38BDF8", motif: 32 },
  { id: "fractal-growth-reveal", name: "Fractal Growth Reveal", description: "Branching dendritic fractal mask", category: "fx-transitions", family: "noise-dissolve", accent: "#34D399", accent2: "#A78BFA", motif: 33 },
  { id: "fractal-zoom-animation", name: "Fractal Zoom Animation", description: "Infinite self-similar fractal dive", category: "fx-transitions", family: "kaleidoscope-tunnel", accent: "#C084FC", accent2: "#22D3EE", motif: 34 },
  { id: "mandelbrot-image-trans", name: "Mandelbrot Image Transition", description: "Mandelbrot boundary fractal mask", category: "fx-transitions", family: "kaleidoscope-tunnel", accent: "#F43F5E", accent2: "#FACC15", motif: 35 },
  { id: "organic-morphing-mask", name: "Organic Morphing Mask", description: "Amorphous smooth spline clip mask", category: "fx-transitions", family: "geometric-mask", accent: "#34D399", accent2: "#67E8F9", motif: 36 },
  { id: "blob-morph-transition", name: "Blob Morph Transition", description: "Wobbly liquid metaball reveal", category: "fx-transitions", family: "geometric-mask", accent: "#EC4899", accent2: "#A78BFA", motif: 37 },
  { id: "liquid-blob-reveal", name: "Liquid Blob Reveal", description: "Viscous mercury droplet expansion", category: "fx-transitions", family: "ripple-wave", accent: "#22D3EE", accent2: "#818CF8", motif: 38 },
  { id: "fluid-morphing-trans", name: "Fluid Morphing Transition", description: "Smooth Navier fluid alpha wipe", category: "fx-transitions", family: "ripple-wave", accent: "#38BDF8", accent2: "#34D399", motif: 39 },
  { id: "shape-to-image-trans", name: "Shape-to-Image Transformation", description: "Solid emblem morphs into photo", category: "fx-transitions", family: "geometric-mask", accent: "#F59E0B", accent2: "#22D3EE", motif: 40 },
  { id: "image-to-shape-trans", name: "Image-to-Shape Transformation", description: "Photo condenses into clean badge", category: "fx-transitions", family: "geometric-mask", accent: "#A78BFA", accent2: "#F472B6", motif: 41 },
  { id: "silhouette-reconstruct", name: "Silhouette Reconstruction", description: "High-contrast silhouette fills in", category: "fx-transitions", family: "spotlight-depth", accent: "#94A3B8", accent2: "#22D3EE", motif: 42 },
  { id: "shadow-to-image-reveal", name: "Shadow-to-Image Reveal", description: "Deep shadow lifts into crisp detail", category: "fx-transitions", family: "spotlight-depth", accent: "#475569", accent2: "#FACC15", motif: 43 },
  { id: "reflection-to-image", name: "Reflection-to-Image Reveal", description: "Rippled reflection settles to photo", category: "fx-transitions", family: "ripple-wave", accent: "#38BDF8", accent2: "#E2E8F0", motif: 44 },
];

export const WEBGL_IMAGE_PRESETS: AnimationPresetDef[] = FX_SEED_LIST.map((def, idx) => ({
  id: def.id,
  name: def.name,
  description: def.description,
  category: def.category,
  triggerOptions: def.interactiveDefault
    ? ["cursor", "hover", "scroll-scrub", "load"]
    : ["load", "scroll", "scroll-scrub", "hover"],
  defaultTrigger: def.interactiveDefault ? "cursor" : "load",
  defaultDuration: def.family === "mesh-3d" || def.family === "ripple-wave" ? 1.8 : 1.35,
  defaultDelay: 0,
  defaultEasing: "ease-out",
  cssClass: `alif-fx--${def.id}`,
  svgPreview: buildUniqueFxSvg(def, idx),
}));

export const WEBGL_FX_BY_ID: Record<string, FxSeedDef> = Object.fromEntries(
  FX_SEED_LIST.map((d) => [d.id, d])
);

export const WEBGL_FX_ID_SET = new Set(FX_SEED_LIST.map((d) => d.id));

export function createDefaultImageFxConfig(id: string): ImageFxConfig {
  const def = WEBGL_FX_BY_ID[id];
  return {
    id,
    intensity: 1,
    speed: 1,
    dirX: 0,
    dirY: 0,
    dirZ: 1,
    interactive: Boolean(def?.interactiveDefault),
    scrollScrub: false,
    duration: 1.4,
    trigger: def?.interactiveDefault ? "cursor" : "load",
  };
}

export function parseImageFxConfig(raw: string | undefined | null): ImageFxConfig | null {
  if (!raw || !raw.trim()) return null;
  try {
    const p = JSON.parse(raw);
    if (!p || !p.id) return null;
    const def = createDefaultImageFxConfig(String(p.id));
    return {
      ...def,
      intensity: Math.max(0, Math.min(2, Number(p.intensity ?? def.intensity))),
      speed: Math.max(0.25, Math.min(3, Number(p.speed ?? def.speed))),
      dirX: Math.max(-1, Math.min(1, Number(p.dirX ?? 0))),
      dirY: Math.max(-1, Math.min(1, Number(p.dirY ?? 0))),
      dirZ: Math.max(-1, Math.min(1, Number(p.dirZ ?? 1))),
      interactive: p.interactive !== undefined ? Boolean(p.interactive) : def.interactive,
      scrollScrub: Boolean(p.scrollScrub),
      duration: Math.max(0.2, Math.min(8, Number(p.duration ?? def.duration))),
      trigger: (p.trigger as ImageFxConfig["trigger"]) || def.trigger,
    };
  } catch {
    return null;
  }
}

export function serializeImageFxConfig(cfg: ImageFxConfig | null): string {
  if (!cfg) return "";
  return JSON.stringify(cfg);
}

const activeFxCleanups = new WeakMap<HTMLElement, () => void>();

export function stopWebglImageFxOnDom(el: HTMLElement): void {
  const cleanup = activeFxCleanups.get(el);
  if (cleanup) {
    cleanup();
    activeFxCleanups.delete(el);
  }
  el.style.filter = "";
  el.style.clipPath = "";
  el.style.transform = "";
  const doc = el.ownerDocument;
  const eid = el.getAttribute("data-alif-eid");
  if (doc && eid) {
    doc.querySelectorAll(`[data-alif-fx-overlay-for="${eid}"]`).forEach((n) => n.remove());
  }
}

/**
 * Live WebGL2 / Canvas2D + CSS hybrid preview inside the editor iframe.
 * Renders real-time shader/canvas or GPU filter/clip-path effects without mutating source image src.
 */
export function playWebglImageFxOnDom(
  doc: Document,
  el: HTMLElement,
  cfg: ImageFxConfig
): void {
  stopWebglImageFxOnDom(el);
  const meta = WEBGL_FX_BY_ID[cfg.id];
  if (!meta) return;

  const family = meta.family;
  const startTs = performance.now();
  const totalMs = Math.max(300, (cfg.duration / Math.max(0.25, cfg.speed)) * 1000);
  const intensity = cfg.intensity ?? 1;
  let rafId = 0;
  let pointerX = 0.5;
  let pointerY = 0.5;
  let disposed = false;

  // Try creating an interactive overlay canvas on top of <img> if same-origin or non-tainted
  let canvas: HTMLCanvasElement | null = null;
  let ctx2d: CanvasRenderingContext2D | null = null;
  const isImg = el.tagName.toUpperCase() === "IMG";

  if (isImg && el.parentElement) {
    const parent = el.parentElement;
    if (getComputedStyle(parent).position === "static") {
      parent.style.position = "relative";
    }
    const rect = el.getBoundingClientRect();
    if (rect.width > 12 && rect.height > 12) {
      canvas = doc.createElement("canvas");
      canvas.setAttribute("data-alif-fx-canvas", "1");
      canvas.setAttribute("data-alif-editor-ui", "1");
      const eid = el.getAttribute("data-alif-eid") || "";
      if (eid) canvas.setAttribute("data-alif-fx-overlay-for", eid);
      canvas.width = Math.min(480, Math.max(64, Math.round(rect.width)));
      canvas.height = Math.min(480, Math.max(64, Math.round(rect.height)));
      canvas.style.cssText = `position:absolute;left:${el.offsetLeft}px;top:${el.offsetTop}px;width:${el.offsetWidth}px;height:${el.offsetHeight}px;pointer-events:none;border-radius:${getComputedStyle(el).borderRadius};z-index:4;mix-blend-mode:screen;`;
      ctx2d = canvas.getContext("2d");
      if (ctx2d) {
        parent.appendChild(canvas);
      }
    }
  }

  const onPointerMove = (ev: MouseEvent | TouchEvent) => {
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    const cx = "touches" in ev && ev.touches[0] ? ev.touches[0].clientX : (ev as MouseEvent).clientX;
    const cy = "touches" in ev && ev.touches[0] ? ev.touches[0].clientY : (ev as MouseEvent).clientY;
    pointerX = Math.max(0, Math.min(1, (cx - r.left) / r.width));
    pointerY = Math.max(0, Math.min(1, (cy - r.top) / r.height));
  };

  if (cfg.interactive) {
    el.addEventListener("mousemove", onPointerMove);
    el.addEventListener("touchmove", onPointerMove, { passive: true });
  }

  const drawFrame = (now: number) => {
    if (disposed) return;
    const elapsed = now - startTs;
    const u = cfg.interactive
      ? ((elapsed / totalMs) % 1)
      : Math.min(1, elapsed / totalMs);
    const invU = 1 - u;
    const dx = cfg.dirX || 0;
    const dy = cfg.dirY || 0;
    const dz = cfg.dirZ || 1;

    // 1. CSS GPU Transform & Filter modulation
    if (family === "mesh-3d") {
      const rx = ((pointerY - 0.5) * -18 + Math.sin(u * Math.PI * 2) * 8 * dy) * intensity;
      const ry = ((pointerX - 0.5) * 20 + Math.cos(u * Math.PI * 2) * 8 * dx) * intensity;
      const sc = 1 + Math.sin(u * Math.PI) * 0.06 * dz * intensity;
      el.style.transform = `perspective(720px) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg) scale(${sc.toFixed(3)})`;
    } else if (family === "refraction-lens") {
      const sc = 1 + (0.08 * Math.sin(u * Math.PI) + (cfg.interactive ? 0.05 : 0)) * intensity;
      const tiltX = (pointerY - 0.5) * -10 * intensity;
      const tiltY = (pointerX - 0.5) * 10 * intensity;
      el.style.transform = `perspective(680px) rotateX(${tiltX.toFixed(1)}deg) rotateY(${tiltY.toFixed(1)}deg) scale(${sc.toFixed(3)})`;
      el.style.filter = `saturate(${(1 + 0.35 * intensity * Math.sin(u * Math.PI)).toFixed(2)}) contrast(${(1 + 0.14 * intensity).toFixed(2)})`;
    } else if (family === "thermal-ir") {
      const hue = Math.round(invU * 190 * intensity);
      el.style.filter = `hue-rotate(${hue}deg) saturate(${(1 + 1.4 * invU * intensity).toFixed(2)}) contrast(${(1 + 0.35 * invU).toFixed(2)})`;
    } else if (family === "blueprint-edge") {
      const sep = (invU * 0.9 * intensity).toFixed(2);
      const inv = (invU * 0.6 * intensity).toFixed(2);
      el.style.filter = `invert(${inv}) sepia(${sep}) hue-rotate(${Math.round(invU * 185)}deg) contrast(${(1 + 0.45 * invU).toFixed(2)})`;
    } else if (family === "glitch-pixel") {
      const jx = Math.sin(u * 42) * 6 * invU * intensity;
      el.style.transform = `translateX(${jx.toFixed(1)}px) skewX(${(jx * 0.8).toFixed(1)}deg)`;
      el.style.filter = `contrast(${(1 + 0.45 * invU).toFixed(2)}) hue-rotate(${Math.round(invU * 90)}deg)`;
    } else if (family === "geometric-mask" || family === "voronoi-grid") {
      const rad = Math.round(12 + u * 95);
      el.style.clipPath =
        defIdIsPoly(cfg.id)
          ? `polygon(${Math.max(0, 50 - u * 50)}% 0%, ${Math.min(100, 50 + u * 50)}% 0%, 100% ${Math.min(100, 50 + u * 50)}%, ${Math.min(100, 50 + u * 50)}% 100%, ${Math.max(0, 50 - u * 50)}% 100%, 0% ${Math.max(0, 50 - u * 50)}%)`
          : `circle(${rad}% at ${Math.round(pointerX * 100)}% ${Math.round(pointerY * 100)}%)`;
    } else if (family === "noise-dissolve") {
      el.style.filter = `blur(${(invU * 10 * intensity).toFixed(1)}px) contrast(${(1 + invU * 0.8).toFixed(2)})`;
      el.style.opacity = String(Math.min(1, 0.25 + u * 0.75));
    } else if (family === "ripple-wave") {
      const sk = Math.sin(u * Math.PI * 3) * 4 * intensity * (cfg.interactive ? 1 : invU);
      el.style.transform = `skewX(${sk.toFixed(2)}deg) scale(${(1 + 0.04 * Math.sin(u * Math.PI * 2)).toFixed(3)})`;
    } else if (family === "cinematic-lens") {
      el.style.transform = `scale(${(1 + 0.09 * Math.sin(u * Math.PI) * intensity).toFixed(3)}) translate(${(dx * 10 * u).toFixed(1)}px, ${(dy * 10 * u).toFixed(1)}px)`;
      el.style.filter = `brightness(${(1 + 0.28 * Math.sin(u * Math.PI) * intensity).toFixed(2)}) contrast(${(1 + 0.14 * intensity).toFixed(2)})`;
    } else {
      el.style.filter = `saturate(${(1 + 0.45 * Math.sin(u * Math.PI) * intensity).toFixed(2)}) brightness(${(1 + 0.15 * Math.sin(u * Math.PI)).toFixed(2)})`;
    }

    // 2. Canvas2D shader overlay pass (light flares, halftone dots, ripples, holographic sheen, Voronoi lines)
    if (canvas && ctx2d) {
      const w = canvas.width;
      const h = canvas.height;
      ctx2d.clearRect(0, 0, w, h);

      if (family === "cinematic-lens" || family === "spotlight-depth") {
        const gx = w * (cfg.interactive ? pointerX : 0.15 + u * 0.7);
        const gy = h * (cfg.interactive ? pointerY : 0.35 + Math.sin(u * Math.PI) * 0.2);
        const grad = ctx2d.createRadialGradient(gx, gy, 4, gx, gy, w * 0.55);
        grad.addColorStop(0, "rgba(56,189,248,0.52)");
        grad.addColorStop(0.35, "rgba(250,204,21,0.18)");
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx2d.fillStyle = grad;
        ctx2d.fillRect(0, 0, w, h);
        // Anamorphic streak
        ctx2d.fillStyle = "rgba(56,189,248,0.38)";
        ctx2d.fillRect(0, gy - 3, w, 6);
      } else if (family === "hologram-prism") {
        const sweep = (u * 1.4 - 0.2) * w;
        const grad = ctx2d.createLinearGradient(sweep - 60, 0, sweep + 60, h);
        grad.addColorStop(0, "rgba(0,0,0,0)");
        grad.addColorStop(0.35, "rgba(34,211,238,0.38)");
        grad.addColorStop(0.55, "rgba(232,121,249,0.42)");
        grad.addColorStop(0.75, "rgba(250,204,21,0.32)");
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx2d.fillStyle = grad;
        ctx2d.fillRect(0, 0, w, h);
      } else if (family === "ripple-wave" || family === "refraction-lens") {
        const rx = w * pointerX;
        const ry = h * pointerY;
        for (let ring = 0; ring < 3; ring++) {
          const prog = (u + ring * 0.33) % 1;
          ctx2d.beginPath();
          ctx2d.arc(rx, ry, prog * Math.max(w, h) * 0.6, 0, Math.PI * 2);
          ctx2d.strokeStyle = `rgba(34,211,238,${((1 - prog) * 0.55 * intensity).toFixed(2)})`;
          ctx2d.lineWidth = 2.5;
          ctx2d.stroke();
        }
      } else if (family === "halftone-dots" || family === "voronoi-grid") {
        const step = 18;
        ctx2d.fillStyle = `rgba(34,211,238,${(0.38 * invU).toFixed(2)})`;
        for (let x = 8; x < w; x += step) {
          for (let y = 8; y < h; y += step) {
            const rad = Math.max(0.5, (1 - u) * 5 * intensity);
            ctx2d.beginPath();
            ctx2d.arc(x, y, rad, 0, Math.PI * 2);
            ctx2d.fill();
          }
        }
      }
    }

    if (cfg.interactive || elapsed < totalMs) {
      rafId = requestAnimationFrame(drawFrame);
    } else {
      el.style.filter = "";
      el.style.clipPath = "";
      el.style.transform = "";
      el.style.opacity = "";
      canvas?.remove();
    }
  };

  rafId = requestAnimationFrame(drawFrame);

  activeFxCleanups.set(el, () => {
    disposed = true;
    cancelAnimationFrame(rafId);
    el.removeEventListener("mousemove", onPointerMove);
    el.removeEventListener("touchmove", onPointerMove);
    el.style.filter = "";
    el.style.clipPath = "";
    el.style.transform = "";
    el.style.opacity = "";
    canvas?.remove();
  });
}

function defIdIsPoly(id: string): boolean {
  return (
    id.includes("polygon") ||
    id.includes("hex") ||
    id.includes("triangle") ||
    id.includes("honeycomb") ||
    id.includes("voronoi") ||
    id.includes("geometric")
  );
}
