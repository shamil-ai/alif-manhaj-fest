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
  is3dGlass?: boolean;
  metallicGradient?: string;
}

export const VISUAL_EFFECT_PRESETS: VisualPresetDef[] = [
  {
    id: "crystal-glass",
    label: "1. Real Crystal Glass",
    category: "glass",
    previewBg: "linear-gradient(135deg, rgba(255,255,255,0.45), rgba(147,197,253,0.22))",
    is3dGlass: true,
    glass: {
      enabled: true,
      blur: 18,
      transparency: 26,
      bevelShine: 82,
      depth3d: 68,
      glareAngle: 135,
      glareIntensity: 58,
      refraction: 4,
      prismEdge: 25,
      tintColor: "#E0F2FE",
      causticShadow: 42,
    },
  },
  {
    id: "liquid-glass",
    label: "2. Liquid Glass",
    category: "glass",
    previewBg: "linear-gradient(135deg, rgba(186,230,253,0.42), rgba(196,181,253,0.28))",
    is3dGlass: true,
    glass: {
      enabled: true,
      blur: 16,
      transparency: 28,
      bevelShine: 78,
      depth3d: 72,
      glareAngle: 120,
      glareIntensity: 54,
      refraction: 16,
      prismEdge: 35,
      tintColor: "#BAE6FD",
      causticShadow: 46,
    },
  },
  {
    id: "frosted-acrylic",
    label: "3. Frosted Acrylic",
    category: "glass",
    previewBg: "linear-gradient(135deg, rgba(248,250,252,0.48), rgba(226,232,240,0.28))",
    is3dGlass: false,
    glass: {
      enabled: true,
      blur: 28,
      transparency: 38,
      bevelShine: 48,
      depth3d: 18,
      glareAngle: 150,
      glareIntensity: 28,
      refraction: 0,
      prismEdge: 0,
      tintColor: "#F8FAFC",
      causticShadow: 22,
    },
  },
  {
    id: "prismatic-rainbow",
    label: "4. Prismatic Rainbow Edge",
    category: "glass",
    previewBg: "linear-gradient(135deg, rgba(96,165,250,0.35), rgba(244,114,182,0.35), rgba(251,191,36,0.3))",
    is3dGlass: true,
    glass: {
      enabled: true,
      blur: 14,
      transparency: 24,
      bevelShine: 86,
      depth3d: 65,
      glareAngle: 130,
      glareIntensity: 62,
      refraction: 8,
      prismEdge: 95,
      tintColor: "#FFFFFF",
      causticShadow: 55,
    },
  },
  {
    id: "glass-bevel",
    label: "5. 3D Glass Bevel",
    category: "glass",
    previewBg: "linear-gradient(145deg, rgba(255,255,255,0.4), rgba(148,163,184,0.2))",
    is3dGlass: true,
    glass: {
      enabled: true,
      blur: 20,
      transparency: 28,
      bevelShine: 96,
      depth3d: 85,
      glareAngle: 140,
      glareIntensity: 55,
      refraction: 2,
      prismEdge: 15,
      tintColor: "#FFFFFF",
      causticShadow: 38,
    },
  },
  {
    id: "caustic-prism",
    label: "6. Caustic Prism Shadow",
    category: "glass",
    previewBg: "linear-gradient(135deg, rgba(56,189,248,0.38), rgba(167,139,250,0.3))",
    is3dGlass: true,
    glass: {
      enabled: true,
      blur: 12,
      transparency: 22,
      bevelShine: 74,
      depth3d: 60,
      glareAngle: 115,
      glareIntensity: 56,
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
    is3dGlass: true,
    glass: {
      enabled: true,
      blur: 4,
      transparency: 16,
      bevelShine: 95,
      depth3d: 78,
      glareAngle: 125,
      glareIntensity: 78,
      refraction: 12,
      prismEdge: 50,
      tintColor: "#E0F2FE",
      causticShadow: 32,
    },
  },
  {
    id: "iridescent-bubble",
    label: "8. Iridescent Rainbow Bubble",
    category: "bubble",
    previewBg: "radial-gradient(circle at 28% 28%, rgba(255,255,255,0.8), rgba(244,114,182,0.32), rgba(56,189,248,0.32))",
    is3dGlass: true,
    glass: {
      enabled: true,
      blur: 6,
      transparency: 20,
      bevelShine: 100,
      depth3d: 82,
      glareAngle: 135,
      glareIntensity: 80,
      refraction: 14,
      prismEdge: 100,
      tintColor: "#F5D0FE",
      causticShadow: 65,
    },
  },
  {
    id: "pink-liquid-bubble",
    label: "9. Pink-Tint Liquid Bubble",
    category: "bubble",
    previewBg: "radial-gradient(circle at 32% 30%, rgba(255,255,255,0.68), rgba(244,114,182,0.42))",
    is3dGlass: true,
    glass: {
      enabled: true,
      blur: 10,
      transparency: 28,
      bevelShine: 90,
      depth3d: 75,
      glareAngle: 130,
      glareIntensity: 68,
      refraction: 10,
      prismEdge: 45,
      tintColor: "#F472B6",
      causticShadow: 60,
    },
  },
  {
    id: "liquid-blob",
    label: "10. Organic Liquid Blob",
    category: "bubble",
    previewBg: "linear-gradient(135deg, rgba(52,211,153,0.38), rgba(56,189,248,0.38))",
    is3dGlass: true,
    glass: {
      enabled: true,
      blur: 12,
      transparency: 30,
      bevelShine: 82,
      depth3d: 70,
      glareAngle: 145,
      glareIntensity: 55,
      refraction: 20,
      prismEdge: 35,
      tintColor: "#6EE7B7",
      causticShadow: 50,
    },
  },
  {
    id: "water-droplet",
    label: "11. Water Droplet Lens",
    category: "bubble",
    previewBg: "radial-gradient(circle at 35% 28%, rgba(255,255,255,0.85), rgba(14,165,233,0.22))",
    is3dGlass: true,
    glass: {
      enabled: true,
      blur: 2,
      transparency: 18,
      bevelShine: 98,
      depth3d: 88,
      glareAngle: 120,
      glareIntensity: 85,
      refraction: 24,
      prismEdge: 20,
      tintColor: "#BAE6FD",
      causticShadow: 75,
    },
  },
  {
    id: "inflated-puffy-3d",
    label: "12. Inflated Puffy 3D",
    category: "3d",
    previewBg: "linear-gradient(145deg, #60A5FA, #3B82F6)",
    is3dGlass: true,
    glass: {
      enabled: true,
      blur: 6,
      transparency: 45,
      bevelShine: 100,
      depth3d: 92,
      glareAngle: 135,
      glareIntensity: 68,
      refraction: 0,
      prismEdge: 0,
      tintColor: "#93C5FD",
      causticShadow: 55,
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
    is3dGlass: true,
    glass: {
      enabled: true,
      blur: 8,
      transparency: 55,
      bevelShine: 92,
      depth3d: 88,
      glareAngle: 135,
      glareIntensity: 50,
      refraction: 0,
      prismEdge: 0,
      tintColor: "#A78BFA",
      causticShadow: 48,
    },
  },
  {
    id: "soft-neumorphism",
    label: "15. Soft Neumorphism",
    category: "3d",
    previewBg: "linear-gradient(145deg, #E2E8F0, #CBD5E1)",
    is3dGlass: true,
    glass: {
      enabled: true,
      blur: 10,
      transparency: 52,
      bevelShine: 85,
      depth3d: 72,
      glareAngle: 135,
      glareIntensity: 45,
      refraction: 0,
      prismEdge: 0,
      tintColor: "#E2E8F0",
      causticShadow: 42,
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
    is3dGlass: true,
    metallicGradient:
      "linear-gradient(135deg, rgba(255,255,255,0.92) 0%, rgba(148,163,184,0.68) 42%, rgba(255,255,255,0.96) 58%, rgba(30,41,59,0.72) 100%)",
    glass: {
      enabled: true,
      blur: 4,
      transparency: 52,
      bevelShine: 100,
      depth3d: 88,
      glareAngle: 128,
      glareIntensity: 85,
      refraction: 4,
      prismEdge: 15,
      tintColor: "#CBD5E1",
      causticShadow: 50,
    },
  },
  {
    id: "gold-foil-3d",
    label: "18. 3D Gold Foil",
    category: "metal",
    previewBg: "linear-gradient(135deg, #FEF08A 0%, #F59E0B 48%, #B45309 100%)",
    metallicGradient:
      "linear-gradient(135deg, rgba(254,240,138,0.92) 0%, rgba(245,158,11,0.82) 50%, rgba(180,83,9,0.88) 100%)",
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
  },
  {
    id: "holographic-iridescent",
    label: "19. Holographic Iridescent",
    category: "metal",
    previewBg: "linear-gradient(135deg, #22D3EE 0%, #E879F9 50%, #FDE047 100%)",
    is3dGlass: true,
    metallicGradient:
      "linear-gradient(135deg, rgba(34,211,238,0.78), rgba(232,121,249,0.78), rgba(253,224,71,0.72))",
    glass: {
      enabled: true,
      blur: 14,
      transparency: 30,
      bevelShine: 92,
      depth3d: 75,
      glareAngle: 135,
      glareIntensity: 72,
      refraction: 8,
      prismEdge: 100,
      tintColor: "#E879F9",
      causticShadow: 75,
    },
  },
  {
    id: "neon-glass-glow",
    label: "20. Neon Glass Glow",
    category: "glass",
    previewBg: "linear-gradient(135deg, rgba(59,130,246,0.42), rgba(236,72,153,0.36))",
    is3dGlass: true,
    glass: {
      enabled: true,
      blur: 18,
      transparency: 26,
      bevelShine: 85,
      depth3d: 68,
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

export interface ObjectGlassComputed {
  enabled: boolean;
  is3d: boolean;
  blur: number;
  transparency: number;
  tintColor: string;
  tintFillRgba: string;
  surfaceGradient: string;
  bevel: number;
  depth3d: number;
  glareAngle: number;
  glareInt: number;
  prism: number;
  caustic: number;
  refraction: number;
  frostedNoise: number;
  backdropCard: boolean;
  textGradientCss: string;
  textRimStrokeCss: string;
  textDropShadowCss: string;
  glass3dFilterId?: string;
}

export interface Glass3dSvgDef {
  kind: "glass3d";
  id: string;
  bevelBlur: number;
  surfaceScale: number;
  specularConst: number;
  specularExp: number;
  lightX: number;
  lightY: number;
  lightZ: number;
  refractionScale: number;
  rimOpacity: number;
  causticOpacity: number;
  causticBlur: number;
  causticColor: string;
}

export interface VisualEffectComputed {
  wrapperStyle: CSSProperties;
  glassStyle?: CSSProperties;
  objectGlass?: ObjectGlassComputed;
  filterChain: string[];
  objectFilterChain: string[];
  overlays: { key: string; style: CSSProperties }[];
  glassOverlays: { key: string; style: CSSProperties }[];
  svgRefractionDef?: { kind: "refraction"; id: string; scale: number };
  svgGlass3dDef?: Glass3dSvgDef;
}

export function tintRgba(hex: string, alpha: number): string {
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

  const wrapperStyle: CSSProperties = {};
  let glassStyle: CSSProperties | undefined;
  let objectGlass: ObjectGlassComputed | undefined;
  const filterChain: string[] = [];
  const objectFilterChain: string[] = [];
  const overlays: { key: string; style: CSSProperties }[] = [];
  const glassOverlays: { key: string; style: CSSProperties }[] = [];
  let svgRefractionDef: { kind: "refraction"; id: string; scale: number } | undefined;
  let svgGlass3dDef: Glass3dSvgDef | undefined;

  const safeId = element.id.replace(/[^a-zA-Z0-9_-]/g, "");

  if (glass && glass.enabled !== false) {
    const rawBlur = Math.max(0, Math.min(48, glass.blur ?? 16));
    const isMobileViewport =
      typeof window !== "undefined" && window.innerWidth <= 768;
    const blur = isMobileViewport ? Math.min(14, rawBlur) : rawBlur;
    const transp = Math.max(0, Math.min(100, glass.transparency ?? 24));
    const bevel = Math.max(0, Math.min(100, glass.bevelShine ?? 70)) / 100;
    const depth3d = Math.max(
      0,
      Math.min(100, glass.depth3d ?? (preset?.is3dGlass ? 65 : Math.round(bevel * 60)))
    ) / 100;
    const glareAngle = glass.glareAngle ?? 135;
    const glareInt = Math.max(0, Math.min(100, glass.glareIntensity ?? 45)) / 100;
    const prism = Math.max(0, Math.min(100, glass.prismEdge ?? 25)) / 100;
    const caustic = Math.max(0, Math.min(100, glass.causticShadow ?? 35)) / 100;
    const tint = glass.tintColor || "#FFFFFF";
    const refraction = Math.max(0, Math.min(48, glass.refraction ?? 0));
    const frostedNoise = Math.max(0, Math.min(100, glass.frostedNoise ?? 0)) / 100;
    const backdropCard = Boolean(glass.backdropCard);
    const isSmartContainer = element.kind === "smart";
    const is3d = Boolean(
      preset?.is3dGlass || depth3d > 0.25 || bevel > 0.55 || refraction > 0
    );

    // 1. Build element-aware 3D Glass SVG filter (unique per element ID)
    const glass3dId = `glass3d-${safeId}`;
    const angleRad = ((glareAngle - 90) * Math.PI) / 180;
    const elW = Math.max(40, element.w);
    const elH = Math.max(40, element.h);
    const lightRadius = Math.max(elW, elH) * 0.85;
    const lightX = Math.round(elW * 0.5 + Math.cos(angleRad) * lightRadius);
    const lightY = Math.round(elH * 0.5 + Math.sin(angleRad) * lightRadius);
    const lightZ = Math.round(110 + depth3d * 140);

    if (is3d || element.kind !== "smart") {
      svgGlass3dDef = {
        kind: "glass3d",
        id: glass3dId,
        bevelBlur: Number((1.2 + depth3d * 3.4).toFixed(2)),
        surfaceScale: Number((2 + depth3d * 6.5).toFixed(2)),
        specularConst: Number((0.35 + glareInt * 1.45 + bevel * 0.5).toFixed(2)),
        specularExp: Math.round(14 + bevel * 26),
        lightX,
        lightY,
        lightZ,
        refractionScale: refraction,
        rimOpacity: Number((0.18 + bevel * 0.58).toFixed(2)),
        causticOpacity: Number((caustic * 0.42).toFixed(2)),
        causticBlur: Number((4 + caustic * 10).toFixed(2)),
        causticColor: tint === "#FFFFFF" ? "#0F172A" : tint,
      };
      if (!isSmartContainer) {
        objectFilterChain.push(`url(#${glass3dId})`);
      }
    } else if (refraction > 0) {
      const fid = `fx-refract-${safeId}`;
      svgRefractionDef = { kind: "refraction", id: fid, scale: refraction };
    }

    // 2. Build frosted gradient + rim + shadow for object-level rendering
    const fillAlpha = Math.max(0.12, Math.min(0.88, 0.16 + (transp / 100) * 0.62));
    const tintFillRgba = tintRgba(tint, fillAlpha);
    const highlightAlpha = Math.max(0.35, Math.min(0.95, 0.35 + glareInt * 0.55));
    const midAlpha = Math.max(0.08, Math.min(0.65, (transp / 100) * 0.38));

    const surfaceGradient = preset?.metallicGradient
      ? preset.metallicGradient
      : `linear-gradient(${glareAngle}deg, rgba(255,255,255,${highlightAlpha.toFixed(
          2
        )}) 0%, ${tintRgba(tint, midAlpha)} 44%, ${tintFillRgba} 72%, rgba(255,255,255,${(
          0.22 +
          bevel * 0.42
        ).toFixed(2)}) 100%)`;

    const textGradientCss = preset?.metallicGradient
      ? preset.metallicGradient
      : `linear-gradient(${glareAngle}deg, rgba(255,255,255,${Math.min(
          0.98,
          highlightAlpha + 0.15
        ).toFixed(2)}) 0%, ${tintRgba(
          tint,
          Math.max(0.28, (transp / 100) * 0.72)
        )} 45%, ${tintRgba(tint, Math.max(0.18, (transp / 100) * 0.48))} 78%, rgba(255,255,255,${(
          0.42 +
          bevel * 0.45
        ).toFixed(2)}) 100%)`;

    const textStrokeWidth = Math.max(0.5, Number((0.6 + bevel * 1.1).toFixed(2)));
    const textRimStrokeCss =
      bevel > 0.08
        ? `${textStrokeWidth}px rgba(255,255,255,${(0.28 + bevel * 0.56).toFixed(2)})`
        : "";

    const textDropParts: string[] = [];
    if (caustic > 0) {
      textDropParts.push(
        `drop-shadow(0px 4px ${Math.round(6 + caustic * 12)}px ${tintRgba(
          tint === "#FFFFFF" ? "#38BDF8" : tint,
          0.4 * caustic
        )})`
      );
    }
    if (prism > 0.15) {
      textDropParts.push(
        `drop-shadow(-1px -1px 4px rgba(56,189,248,${(0.55 * prism).toFixed(2)}))`
      );
      textDropParts.push(
        `drop-shadow(1px 1px 4px rgba(244,114,182,${(0.55 * prism).toFixed(2)}))`
      );
    }

    objectGlass = {
      enabled: true,
      is3d,
      blur,
      transparency: transp,
      tintColor: tint,
      tintFillRgba,
      surfaceGradient,
      bevel,
      depth3d,
      glareAngle,
      glareInt,
      prism,
      caustic,
      refraction,
      frostedNoise,
      backdropCard,
      textGradientCss,
      textRimStrokeCss,
      textDropShadowCss: textDropParts.join(" "),
      glass3dFilterId: svgGlass3dDef?.id,
    };

    // 3. Prismatic / Caustic silhouette drop-shadows (NEVER rectangular box-shadow on non-card objects!)
    if (!backdropCard && !isSmartContainer) {
      if (prism > 0.15) {
        objectFilterChain.push(
          `drop-shadow(-1.5px -1px 5px rgba(56,189,248,${(0.52 * prism).toFixed(2)}))`
        );
        objectFilterChain.push(
          `drop-shadow(1.5px 1px 5px rgba(244,114,182,${(0.52 * prism).toFixed(2)}))`
        );
      }
      if (caustic > 0 && !svgGlass3dDef) {
        objectFilterChain.push(
          `drop-shadow(0px 10px 18px ${tintRgba(
            tint === "#FFFFFF" ? "#38BDF8" : tint,
            0.35 * caustic
          )})`
        );
      }
    }

    // 4. Optional Rectangular / Pill "Glass Card Behind (Box)" — ONLY when explicitly enabled (backdropCard: true) OR smart container
    if (backdropCard || isSmartContainer) {
      glassStyle = {
        overflow: "hidden",
        isolation: "isolate",
      };

      if (blur > 0) {
        const bf = `blur(${blur}px) saturate(155%)`;
        glassStyle.backdropFilter = bf;
        (glassStyle as Record<string, unknown>).WebkitBackdropFilter = bf;
      }

      glassStyle.backgroundColor = tintRgba(tint, (transp / 100) * 0.52);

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

      if (isSmartContainer || backdropCard) {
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
          wrapperStyle.boxShadow = outerShadows.join(", ");
        }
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

      if (refraction > 0 && isSmartContainer) {
        const fid = `fx-refract-${safeId}`;
        svgRefractionDef = { kind: "refraction", id: fid, scale: refraction };
        glassStyle.filter = `url(#${fid})`;
      }

      if (frostedNoise > 0) {
        const noiseSvg = `data:image/svg+xml;utf8,${encodeURIComponent(
          `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch"/></filter><rect width="120" height="120" filter="url(%23n)" opacity="${(
            0.35 * frostedNoise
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
  } else if (preset?.metallicGradient && element.kind !== "smart") {
    // Metal-only presets like gold-foil-3d without glass config
    objectGlass = {
      enabled: false,
      is3d: true,
      blur: 0,
      transparency: 80,
      tintColor: "#F59E0B",
      tintFillRgba: "rgba(245,158,11,0.8)",
      surfaceGradient: preset.metallicGradient,
      bevel: 0.9,
      depth3d: 0.7,
      glareAngle: 135,
      glareInt: 0.75,
      prism: 0,
      caustic: 0.4,
      refraction: 0,
      frostedNoise: 0,
      backdropCard: false,
      textGradientCss: preset.metallicGradient,
      textRimStrokeCss: "0.75px rgba(254,249,195,0.75)",
      textDropShadowCss: "",
    };
  }

  return {
    wrapperStyle,
    glassStyle,
    objectGlass,
    filterChain,
    objectFilterChain,
    overlays,
    glassOverlays,
    svgRefractionDef,
    svgGlass3dDef,
  };
}
