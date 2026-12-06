import type { CSSProperties } from "react";
import type {
  Effects,
  GlassEffectConfig,
  SiteElement,
} from "@/lib/siteEditor/types";

export interface VisualPresetDef {
  id: string;
  label: string;
  category: "glass" | "bubble" | "3d" | "metal";
  previewBg: string;
  glass?: GlassEffectConfig;
  effects?: Partial<Effects>;
  wrapperCss?: CSSProperties;
}

export const VISUAL_EFFECT_PRESETS: VisualPresetDef[] = [
  {
    id: "crystal-glass",
    label: "1. Real Crystal Glass",
    category: "glass",
    previewBg: "linear-gradient(135deg, rgba(255,255,255,0.45), rgba(147,197,253,0.22))",
    glass: {
      enabled: true,
      blur: 18,
      transparency: 24,
      bevelShine: 80,
      glareAngle: 135,
      glareIntensity: 55,
      refraction: 4,
      prismEdge: 25,
      tintColor: "#E0F2FE",
      causticShadow: 40,
    },
  },
  {
    id: "liquid-glass",
    label: "2. Liquid Glass",
    category: "glass",
    previewBg: "linear-gradient(135deg, rgba(186,230,253,0.42), rgba(196,181,253,0.28))",
    glass: {
      enabled: true,
      blur: 16,
      transparency: 28,
      bevelShine: 75,
      glareAngle: 120,
      glareIntensity: 50,
      refraction: 18,
      prismEdge: 35,
      tintColor: "#BAE6FD",
      causticShadow: 45,
    },
  },
  {
    id: "frosted-acrylic",
    label: "3. Frosted Acrylic",
    category: "glass",
    previewBg: "linear-gradient(135deg, rgba(248,250,252,0.48), rgba(226,232,240,0.28))",
    glass: {
      enabled: true,
      blur: 28,
      transparency: 36,
      bevelShine: 55,
      glareAngle: 150,
      glareIntensity: 25,
      refraction: 0,
      prismEdge: 0,
      tintColor: "#F8FAFC",
      causticShadow: 20,
    },
  },
  {
    id: "prismatic-rainbow",
    label: "4. Prismatic Rainbow Edge",
    category: "glass",
    previewBg: "linear-gradient(135deg, rgba(96,165,250,0.35), rgba(244,114,182,0.35), rgba(251,191,36,0.3))",
    glass: {
      enabled: true,
      blur: 14,
      transparency: 22,
      bevelShine: 85,
      glareAngle: 130,
      glareIntensity: 60,
      refraction: 8,
      prismEdge: 95,
      tintColor: "#FFFFFF",
      causticShadow: 55,
    },
  },
  {
    id: "glass-bevel",
    label: "5. Glass Bevel Card",
    category: "glass",
    previewBg: "linear-gradient(145deg, rgba(255,255,255,0.4), rgba(148,163,184,0.2))",
    glass: {
      enabled: true,
      blur: 20,
      transparency: 26,
      bevelShine: 95,
      glareAngle: 140,
      glareIntensity: 48,
      refraction: 2,
      prismEdge: 15,
      tintColor: "#FFFFFF",
      causticShadow: 35,
    },
  },
  {
    id: "caustic-prism",
    label: "6. Caustic Prism Shadow",
    category: "glass",
    previewBg: "linear-gradient(135deg, rgba(56,189,248,0.38), rgba(167,139,250,0.3))",
    glass: {
      enabled: true,
      blur: 12,
      transparency: 20,
      bevelShine: 70,
      glareAngle: 115,
      glareIntensity: 55,
      refraction: 10,
      prismEdge: 55,
      tintColor: "#7DD3FC",
      causticShadow: 95,
    },
  },
  {
    id: "clear-bubble",
    label: "7. Clear Soap Bubble",
    category: "bubble",
    previewBg: "radial-gradient(circle at 30% 30%, rgba(255,255,255,0.75), rgba(186,230,253,0.18) 65%)",
    glass: {
      enabled: true,
      blur: 4,
      transparency: 14,
      bevelShine: 95,
      glareAngle: 125,
      glareIntensity: 78,
      refraction: 14,
      prismEdge: 50,
      tintColor: "#E0F2FE",
      causticShadow: 30,
    },
    wrapperCss: { borderRadius: 9999 },
  },
  {
    id: "iridescent-bubble",
    label: "8. Iridescent Rainbow Bubble",
    category: "bubble",
    previewBg: "radial-gradient(circle at 28% 28%, rgba(255,255,255,0.8), rgba(244,114,182,0.32), rgba(56,189,248,0.32))",
    glass: {
      enabled: true,
      blur: 6,
      transparency: 18,
      bevelShine: 100,
      glareAngle: 135,
      glareIntensity: 80,
      refraction: 16,
      prismEdge: 100,
      tintColor: "#F5D0FE",
      causticShadow: 65,
    },
    wrapperCss: { borderRadius: 9999 },
  },
  {
    id: "pink-liquid-bubble",
    label: "9. Pink-Tint Liquid Bubble",
    category: "bubble",
    previewBg: "radial-gradient(circle at 32% 30%, rgba(255,255,255,0.68), rgba(244,114,182,0.42))",
    glass: {
      enabled: true,
      blur: 10,
      transparency: 26,
      bevelShine: 90,
      glareAngle: 130,
      glareIntensity: 68,
      refraction: 12,
      prismEdge: 45,
      tintColor: "#F472B6",
      causticShadow: 60,
    },
    wrapperCss: { borderRadius: 9999 },
  },
  {
    id: "liquid-blob",
    label: "10. Organic Liquid Blob",
    category: "bubble",
    previewBg: "linear-gradient(135deg, rgba(52,211,153,0.38), rgba(56,189,248,0.38))",
    glass: {
      enabled: true,
      blur: 12,
      transparency: 30,
      bevelShine: 82,
      glareAngle: 145,
      glareIntensity: 55,
      refraction: 24,
      prismEdge: 35,
      tintColor: "#6EE7B7",
      causticShadow: 50,
    },
    wrapperCss: { borderRadius: "58% 42% 65% 35% / 44% 58% 42% 56%" },
  },
  {
    id: "water-droplet",
    label: "11. Water Droplet Lens",
    category: "bubble",
    previewBg: "radial-gradient(circle at 35% 28%, rgba(255,255,255,0.85), rgba(14,165,233,0.22))",
    glass: {
      enabled: true,
      blur: 2,
      transparency: 16,
      bevelShine: 98,
      glareAngle: 120,
      glareIntensity: 85,
      refraction: 28,
      prismEdge: 20,
      tintColor: "#BAE6FD",
      causticShadow: 75,
    },
    wrapperCss: { borderRadius: "48% 52% 54% 46% / 40% 42% 58% 60%" },
  },
  {
    id: "inflated-puffy-3d",
    label: "12. Inflated Puffy 3D",
    category: "3d",
    previewBg: "linear-gradient(145deg, #60A5FA, #3B82F6)",
    glass: {
      enabled: true,
      blur: 6,
      transparency: 42,
      bevelShine: 100,
      glareAngle: 135,
      glareIntensity: 62,
      refraction: 0,
      prismEdge: 0,
      tintColor: "#93C5FD",
      causticShadow: 55,
    },
    wrapperCss: {
      borderRadius: 28,
      boxShadow:
        "inset 0 8px 14px rgba(255,255,255,0.75), inset 0 -10px 18px rgba(15,23,42,0.35), 0 18px 34px rgba(15,23,42,0.45)",
    },
  },
  {
    id: "extruded-3d-depth",
    label: "13. Extruded 3D Depth",
    category: "3d",
    previewBg: "linear-gradient(135deg, #3B82F6, #1D4ED8)",
    effects: {
      extrude: {
        enabled: true,
        depth: 14,
        darken: 55,
        angle: 45,
        color: "#1E3A8A",
        mode: "oblique",
        rx: 0,
        ry: 0,
        rz: 0,
      },
    },
  },
  {
    id: "claymorphism-3d",
    label: "14. Claymorphism 3D",
    category: "3d",
    previewBg: "linear-gradient(145deg, #A78BFA, #8B5CF6)",
    wrapperCss: {
      borderRadius: 28,
      boxShadow:
        "inset -8px -8px 18px rgba(15,23,42,0.28), inset 8px 8px 18px rgba(255,255,255,0.58), 0 18px 32px rgba(15,23,42,0.32)",
    },
  },
  {
    id: "soft-neumorphism",
    label: "15. Soft Neumorphism",
    category: "3d",
    previewBg: "linear-gradient(145deg, #E2E8F0, #CBD5E1)",
    wrapperCss: {
      borderRadius: 22,
      boxShadow:
        "-8px -8px 18px rgba(255,255,255,0.65), 10px 10px 22px rgba(15,23,42,0.35), inset 2px 2px 6px rgba(255,255,255,0.45)",
    },
  },
  {
    id: "deep-emboss",
    label: "16. Deep Emboss/Deboss",
    category: "3d",
    previewBg: "linear-gradient(145deg, #475569, #1E293B)",
    effects: {
      emboss: {
        enabled: true,
        angle: 45,
        intensity: 85,
        ambient: 40,
        specular: 70,
        bevel: 10,
      },
    },
  },
  {
    id: "liquid-chrome",
    label: "17. Liquid Chrome Metal",
    category: "metal",
    previewBg: "linear-gradient(135deg, #F8FAFC 0%, #94A3B8 38%, #E2E8F0 56%, #334155 100%)",
    glass: {
      enabled: true,
      blur: 4,
      transparency: 48,
      bevelShine: 100,
      glareAngle: 128,
      glareIntensity: 85,
      refraction: 6,
      prismEdge: 15,
      tintColor: "#CBD5E1",
      causticShadow: 50,
    },
    wrapperCss: {
      backgroundImage:
        "linear-gradient(135deg, rgba(255,255,255,0.65) 0%, rgba(148,163,184,0.38) 45%, rgba(255,255,255,0.72) 60%, rgba(30,41,59,0.48) 100%)",
    },
  },
  {
    id: "gold-foil-3d",
    label: "18. 3D Gold Foil",
    category: "metal",
    previewBg: "linear-gradient(135deg, #FEF08A 0%, #F59E0B 48%, #B45309 100%)",
    effects: {
      extrude: {
        enabled: true,
        depth: 8,
        darken: 48,
        angle: 45,
        color: "#92400E",
        mode: "oblique",
        rx: 0,
        ry: 0,
        rz: 0,
      },
    },
    wrapperCss: {
      backgroundImage:
        "linear-gradient(135deg, rgba(254,240,138,0.55) 0%, rgba(245,158,11,0.4) 50%, rgba(180,83,9,0.45) 100%)",
      boxShadow:
        "inset 0 2px 6px rgba(254,249,195,0.9), 0 12px 26px rgba(180,83,9,0.38)",
    },
  },
  {
    id: "holographic-iridescent",
    label: "19. Holographic Iridescent",
    category: "metal",
    previewBg: "linear-gradient(135deg, #22D3EE 0%, #E879F9 50%, #FDE047 100%)",
    glass: {
      enabled: true,
      blur: 14,
      transparency: 28,
      bevelShine: 92,
      glareAngle: 135,
      glareIntensity: 72,
      refraction: 10,
      prismEdge: 100,
      tintColor: "#E879F9",
      causticShadow: 75,
    },
    wrapperCss: {
      backgroundImage:
        "linear-gradient(135deg, rgba(34,211,238,0.28), rgba(232,121,249,0.28), rgba(253,224,71,0.24))",
    },
  },
  {
    id: "neon-glass-glow",
    label: "20. Neon Glass Glow",
    category: "glass",
    previewBg: "linear-gradient(135deg, rgba(59,130,246,0.42), rgba(236,72,153,0.36))",
    glass: {
      enabled: true,
      blur: 18,
      transparency: 24,
      bevelShine: 85,
      glareAngle: 135,
      glareIntensity: 55,
      refraction: 4,
      prismEdge: 65,
      tintColor: "#38BDF8",
      causticShadow: 90,
    },
    effects: {
      glow: {
        enabled: true,
        color: "#38BDF8",
        blur: 22,
        opacity: 85,
      },
    },
  },
];

export interface VisualEffectComputed {
  wrapperStyle: CSSProperties;
  glassStyle?: CSSProperties;
  filterChain: string[];
  overlays: { key: string; style: CSSProperties }[];
  glassOverlays: { key: string; style: CSSProperties }[];
  svgRefractionDef?: { kind: "refraction"; id: string; scale: number };
}

function tintRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "").trim();
  let r = 255;
  let g = 255;
  let b = 255;
  if (clean.length === 3) {
    r = parseInt(clean[0] + clean[0], 16);
    g = parseInt(clean[1] + clean[1], 16);
    b = parseInt(clean[2] + clean[2], 16);
  } else if (clean.length >= 6) {
    r = parseInt(clean.slice(0, 2), 16);
    g = parseInt(clean.slice(2, 4), 16);
    b = parseInt(clean.slice(4, 6), 16);
  }
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

export function buildVisualEffectOutput(element: SiteElement): VisualEffectComputed {
  const preset = element.fx?.preset3dId
    ? VISUAL_EFFECT_PRESETS.find((p) => p.id === element.fx?.preset3dId)
    : undefined;
  const glass: GlassEffectConfig | undefined =
    element.fx?.glass !== undefined
      ? element.fx.glass.enabled !== false
        ? element.fx.glass
        : undefined
      : preset?.glass;

  const wrapperStyle: CSSProperties = { ...(preset?.wrapperCss ?? {}) };
  let glassStyle: CSSProperties | undefined;
  const filterChain: string[] = [];
  const overlays: { key: string; style: CSSProperties }[] = [];
  const glassOverlays: { key: string; style: CSSProperties }[] = [];
  let svgRefractionDef: { kind: "refraction"; id: string; scale: number } | undefined;

  if (glass && glass.enabled !== false) {
    const rawBlur = Math.max(0, Math.min(48, glass.blur ?? 16));
    const isMobileViewport =
      typeof window !== "undefined" && window.innerWidth <= 768;
    const blur = isMobileViewport ? Math.min(12, rawBlur) : rawBlur;
    const transp = Math.max(0, Math.min(100, glass.transparency ?? 24));
    const bevel = Math.max(0, Math.min(100, glass.bevelShine ?? 70)) / 100;
    const glareAngle = glass.glareAngle ?? 135;
    const glareInt = Math.max(0, Math.min(100, glass.glareIntensity ?? 45)) / 100;
    const prism = Math.max(0, Math.min(100, glass.prismEdge ?? 25)) / 100;
    const caustic = Math.max(0, Math.min(100, glass.causticShadow ?? 35)) / 100;
    const tint = glass.tintColor || "#FFFFFF";
    const refraction = Math.max(0, Math.min(48, glass.refraction ?? 0));

    glassStyle = {
      overflow: "hidden",
      isolation: "isolate",
    };

    if (blur > 0) {
      const bf = `blur(${blur}px) saturate(145%)`;
      glassStyle.backdropFilter = bf;
      (glassStyle as Record<string, unknown>).WebkitBackdropFilter = bf;
    }

    glassStyle.backgroundColor = tintRgba(tint, (transp / 100) * 0.55);

    const insetShadows: string[] = [];
    if (bevel > 0) {
      insetShadows.push(
        `inset 0 1.5px 1px rgba(255,255,255,${(0.75 * bevel).toFixed(2)})`
      );
      insetShadows.push(
        `inset 1.5px 0 2px rgba(255,255,255,${(0.45 * bevel).toFixed(2)})`
      );
      insetShadows.push(
        `inset 0 -2px 6px rgba(15,23,42,${(0.24 * bevel).toFixed(2)})`
      );
    }
    if (insetShadows.length > 0) {
      glassStyle.boxShadow = insetShadows.join(", ");
    }

    glassStyle.border = `1px solid rgba(255,255,255,${(0.22 + 0.48 * bevel).toFixed(2)})`;

    const outerShadows: string[] = [];
    if (caustic > 0) {
      outerShadows.push(
        `0 14px 28px ${tintRgba(tint === "#FFFFFF" ? "#38BDF8" : tint, 0.35 * caustic)}`
      );
      outerShadows.push(
        `0 8px 18px rgba(15,23,42,${(0.26 * caustic).toFixed(2)})`
      );
    }
    if (prism > 0) {
      outerShadows.push(
        `-2px -1px 8px rgba(56,189,248,${(0.5 * prism).toFixed(2)})`
      );
      outerShadows.push(
        `2px 1px 8px rgba(244,114,182,${(0.5 * prism).toFixed(2)})`
      );
    }
    if (outerShadows.length > 0) {
      wrapperStyle.boxShadow = wrapperStyle.boxShadow
        ? `${wrapperStyle.boxShadow}, ${outerShadows.join(", ")}`
        : outerShadows.join(", ");
    }

    if (glareInt > 0) {
      glassOverlays.push({
        key: "glass-glare",
        style: {
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          borderRadius: "inherit",
          backgroundImage: `linear-gradient(${glareAngle}deg, rgba(255,255,255,${(
            0.55 * glareInt
          ).toFixed(2)}) 0%, rgba(255,255,255,${(0.12 * glareInt).toFixed(
            2
          )}) 32%, transparent 56%)`,
        },
      });
    }

    if (prism > 0.15) {
      glassOverlays.push({
        key: "glass-prism-edge",
        style: {
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          borderRadius: "inherit",
          boxShadow: `inset 1px 1px 0 rgba(56,189,248,${(0.55 * prism).toFixed(
            2
          )}), inset -1px -1px 0 rgba(244,114,182,${(0.55 * prism).toFixed(2)})`,
        },
      });
    }

    if (refraction > 0) {
      const fid = `fx-refract-${element.id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
      svgRefractionDef = { kind: "refraction", id: fid, scale: refraction };
      glassStyle.filter = `url(#${fid})`;
    }

    const noiseAmt = Math.max(0, Math.min(100, glass.frostedNoise ?? 0)) / 100;
    if (noiseAmt > 0) {
      const noiseSvg = `data:image/svg+xml;utf8,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch"/></filter><rect width="120" height="120" filter="url(%23n)" opacity="${(
          0.35 * noiseAmt
        ).toFixed(2)}"/></svg>`
      )}`;
      glassOverlays.push({
        key: "glass-frosted-noise",
        style: {
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          borderRadius: "inherit",
          backgroundImage: `url("${noiseSvg}")`,
          backgroundRepeat: "repeat",
          mixBlendMode: "overlay",
        },
      });
    }
  }

  return { wrapperStyle, glassStyle, filterChain, overlays, glassOverlays, svgRefractionDef };
}
