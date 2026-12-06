import type { HomeDataContextValue } from "@/components/home/HomeDataContext";
import type { HomeSectionType } from "@/components/home/sections/registry";
import { convertHero } from "@/lib/siteEditor/convert/hero";
import { convertStats } from "@/lib/siteEditor/convert/stats";
import { convertStory } from "@/lib/siteEditor/convert/story";
import { convertTheme } from "@/lib/siteEditor/convert/theme";
import type { Artboard, SiteSection } from "@/lib/siteEditor/types";
import { sanitizeElementProps } from "@/lib/siteEditor/validate";

export const CONVERTIBLE_BUILTIN_TYPES = new Set<HomeSectionType>([
  "hero",
  "stats",
  "theme",
  "scoreboard",
  "schedule",
  "results",
  "downloads-gallery",
  "story-portals",
]);

export function isConvertibleBuiltin(
  type: HomeSectionType | undefined
): boolean {
  return Boolean(type && CONVERTIBLE_BUILTIN_TYPES.has(type));
}

function buildGenericSectionArtboards(
  section: SiteSection,
  title: string,
  subtitle: string,
  ctaLabel: string,
  ctaHref: string,
  accentColor: string
): { mobile: Artboard; desktop: Artboard } {
  const build = (width: number): Artboard => {
    const isDesktop = width >= 768;
    const cardW = isDesktop ? 920 : 350;
    const x = Math.round((width - cardW) / 2);
    return {
      width,
      height: 280,
      background: {},
      elements: [
        {
          id: `${section.id}_card`,
          kind: "shape",
          name: `${title} Card`,
          x,
          y: 20,
          w: cardW,
          h: 240,
          rotation: 0,
          opacity: 1,
          z: 1,
          locked: false,
          hidden: false,
          props: sanitizeElementProps("shape", {
            shape: "rect",
            fill: "rgba(255, 255, 255, 0.90)",
            stroke: "rgba(255, 255, 255, 0.95)",
            strokeWidth: 1,
            radius: 26,
            shadow: "soft",
          }),
        },
        {
          id: `${section.id}_title`,
          kind: "text",
          name: `${title} Heading`,
          x: x + 24,
          y: 44,
          w: cardW - 48,
          h: 40,
          rotation: 0,
          opacity: 1,
          z: 2,
          locked: false,
          hidden: false,
          props: sanitizeElementProps("text", {
            text: title,
            fontSize: isDesktop ? 28 : 22,
            fontWeight: "900",
            color: "#0F172A",
            align: "center",
            tag: "h2",
          }),
        },
        {
          id: `${section.id}_sub`,
          kind: "text",
          name: `${title} Subtitle`,
          x: x + 24,
          y: 94,
          w: cardW - 48,
          h: 56,
          rotation: 0,
          opacity: 1,
          z: 3,
          locked: false,
          hidden: false,
          props: sanitizeElementProps("text", {
            text: subtitle,
            fontSize: 14,
            fontWeight: "500",
            color: "#475569",
            align: "center",
            lineHeight: 1.5,
          }),
        },
        {
          id: `${section.id}_cta`,
          kind: "smart",
          name: ctaLabel,
          x: Math.round(width / 2 - 110),
          y: 172,
          w: 220,
          h: 48,
          rotation: 0,
          opacity: 1,
          z: 4,
          locked: false,
          hidden: false,
          props: sanitizeElementProps("smart", {
            type: "cta-button",
            label: ctaLabel,
            href: ctaHref,
            variant: "filled",
            fillColor: accentColor,
            textColor: "#FFFFFF",
            radius: 18,
            fontSize: 14,
          }),
        },
      ],
    };
  };
  return { mobile: build(390), desktop: build(1280) };
}

/**
 * Converts a built-in section into an editable artboard section,
 * preserving id, name, visibility, and storing origin for Reset to built-in.
 */
export function convertBuiltinSection(
  section: SiteSection,
  ctx: HomeDataContextValue
): SiteSection {
  if (section.kind !== "builtin" || !section.builtinType) return section;

  let artboards: { mobile: Artboard; desktop?: Artboard } | null = null;
  switch (section.builtinType) {
    case "hero":
      artboards = convertHero(ctx);
      break;
    case "stats":
      artboards = convertStats(ctx);
      break;
    case "theme":
      artboards = convertTheme(ctx);
      break;
    case "story-portals":
      artboards = convertStory(ctx);
      break;
    case "scoreboard":
      artboards = buildGenericSectionArtboards(
        section,
        "Live Scoreboard",
        "Real-time house standings, category toppers, and medal tally.",
        "Open Scoreboard",
        "/leaderboard",
        "#0038FF"
      );
      break;
    case "schedule":
      artboards = buildGenericSectionArtboards(
        section,
        "Programs & Stage Schedule",
        "Explore all stage & off-stage competitions and live stage timings.",
        "Open Schedule",
        "/schedule",
        "#E6007E"
      );
      break;
    case "results":
      artboards = buildGenericSectionArtboards(
        section,
        "Verified Results Portal",
        "Browse official competition winners and download result posters.",
        "View All Results",
        "/results",
        "#00A878"
      );
      break;
    case "downloads-gallery":
      artboards = buildGenericSectionArtboards(
        section,
        "Downloads & Media Gallery",
        "Festival brochures, rulebooks, and campus photo highlights.",
        "Open Gallery",
        "/gallery",
        "#FF5500"
      );
      break;
  }

  if (!artboards) return section;

  return {
    id: section.id,
    name: section.name,
    visible: section.visible,
    kind: "artboard",
    origin: { builtinType: section.builtinType },
    artboards,
  };
}
