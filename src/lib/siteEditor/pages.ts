import { buildDefaultHomeDocument } from "@/lib/siteEditor/defaultDocument";
import { ensureDocumentChromeGroups } from "@/lib/siteEditor/chromeGroups";
import type { Artboard, SiteDocument, SiteElement } from "@/lib/siteEditor/types";
import { sanitizeElementProps } from "@/lib/siteEditor/validate";
import { makeDefaultProStyle } from "@/lib/siteEditor/elementIcons";

export interface BuiltinSitePageMeta {
  slug: string;
  title: string;
  route: string;
  builtin: true;
}

export const BUILTIN_SITE_PAGES: readonly BuiltinSitePageMeta[] = [
  { slug: "home", title: "Home", route: "/", builtin: true },
  { slug: "results", title: "Results", route: "/results", builtin: true },
  { slug: "programs", title: "Programs", route: "/programs", builtin: true },
  {
    slug: "candidate-search",
    title: "Find Me",
    route: "/candidate-search",
    builtin: true,
  },
  {
    slug: "leaderboard",
    title: "Scoreboard",
    route: "/leaderboard",
    builtin: true,
  },
  { slug: "schedule", title: "Schedule", route: "/schedule", builtin: true },
  { slug: "downloads", title: "Downloads", route: "/downloads", builtin: true },
  { slug: "gallery", title: "Gallery", route: "/gallery", builtin: true },
] as const;

const BUILTIN_SLUG_SET = new Set(BUILTIN_SITE_PAGES.map((p) => p.slug));

export function isBuiltinPageSlug(slug: string): boolean {
  return BUILTIN_SLUG_SET.has(slug);
}

export function getPageRoute(slug: string): string {
  const found = BUILTIN_SITE_PAGES.find((p) => p.slug === slug);
  return found ? found.route : `/p/${encodeURIComponent(slug)}`;
}

export function getPageDisplayTitle(slug: string, rowTitle?: string | null): string {
  const found = BUILTIN_SITE_PAGES.find((p) => p.slug === slug);
  if (found) return rowTitle?.trim() || found.title;
  return rowTitle?.trim() || slug;
}

function buildHeaderArtboard(
  slug: string,
  badge: string,
  title: string,
  subtitle: string,
  accent: string,
  iconName: string,
  width: number
): Artboard {
  const isDesktop = width >= 768;
  const cx = Math.round(width / 2);
  const contentW = isDesktop ? 820 : 350;
  const x = cx - Math.round(contentW / 2);

  const elements: SiteElement[] = [
    {
      id: `pg_${slug}_card_${width}`,
      kind: "shape",
      name: "Header Card",
      x,
      y: 20,
      w: contentW,
      h: isDesktop ? 210 : 230,
      rotation: 0,
      opacity: 1,
      z: 1,
      locked: false,
      hidden: false,
      props: sanitizeElementProps("shape", {
        shape: "rect",
        fill: "rgba(255, 255, 255, 0.90)",
        stroke: "rgba(255, 255, 255, 0.96)",
        strokeWidth: 1,
        radius: 26,
        shadow: "soft",
      }),
    },
    {
      id: `pg_${slug}_badge_bg_${width}`,
      kind: "shape",
      name: "Badge Pill",
      x: cx - 105,
      y: 42,
      w: 210,
      h: 28,
      rotation: 0,
      opacity: 1,
      z: 2,
      locked: false,
      hidden: false,
      props: sanitizeElementProps("shape", {
        shape: "rect",
        fill: accent,
        radius: 999,
      }),
    },
    {
      id: `pg_${slug}_badge_${width}`,
      kind: "text",
      name: "Page Badge",
      x: cx - 100,
      y: 47,
      w: 200,
      h: 18,
      rotation: 0,
      opacity: 1,
      z: 3,
      locked: false,
      hidden: false,
      proStyle: makeDefaultProStyle({
        icon: { name: iconName, position: "left", size: 12, color: "#FFFFFF" },
      }),
      props: sanitizeElementProps("text", {
        text: badge,
        fontSize: 11,
        fontWeight: "900",
        color: "#FFFFFF",
        align: "center",
        letterSpacing: 1.8,
        uppercase: true,
      }),
    },
    {
      id: `pg_${slug}_title_${width}`,
      kind: "text",
      name: "Page Title",
      x: x + 20,
      y: 86,
      w: contentW - 40,
      h: isDesktop ? 52 : 46,
      rotation: 0,
      opacity: 1,
      z: 4,
      locked: false,
      hidden: false,
      props: sanitizeElementProps("text", {
        text: title,
        fontSize: isDesktop ? 36 : 26,
        fontWeight: "900",
        color: "#0F172A",
        align: "center",
        tag: "h1",
      }),
    },
    {
      id: `pg_${slug}_sub_${width}`,
      kind: "text",
      name: "Page Subtitle",
      x: x + 24,
      y: isDesktop ? 146 : 140,
      w: contentW - 48,
      h: isDesktop ? 56 : 76,
      rotation: 0,
      opacity: 1,
      z: 5,
      locked: false,
      hidden: false,
      props: sanitizeElementProps("text", {
        text: subtitle,
        fontSize: isDesktop ? 15 : 13,
        fontWeight: "500",
        color: "#475569",
        align: "center",
        lineHeight: 1.5,
      }),
    },
  ];

  return {
    width,
    height: isDesktop ? 260 : 280,
    background: { color: "transparent" },
    elements,
  };
}

const PAGE_COPY: Record<
  string,
  { badge: string; title: string; subtitle: string; accent: string; icon: string }
> = {
  results: {
    badge: "ALIF 2K26 • RESULTS",
    title: "Official Competition Results",
    subtitle:
      "Search verified winners across every category and download official result posters.",
    accent: "#00A878",
    icon: "medal",
  },
  programs: {
    badge: "ALIF 2K26 • PROGRAMS",
    title: "Stage & Off-Stage Programs",
    subtitle:
      "Browse all arts, literary, and stage competitions across every festival category.",
    accent: "#0038FF",
    icon: "list-checks",
  },
  "candidate-search": {
    badge: "FIND ME • PARTICIPANTS",
    title: "Candidate & Chest Lookup",
    subtitle:
      "Search by chest number or participant name to view registered programs and awards.",
    accent: "#E6007E",
    icon: "user-check",
  },
  leaderboard: {
    badge: "LIVE STANDINGS",
    title: "House Championship Scoreboard",
    subtitle:
      "Real-time house rankings, category toppers, and overall festival point tally.",
    accent: "#0038FF",
    icon: "trophy",
  },
  schedule: {
    badge: "FESTIVAL TIMETABLE",
    title: "Stage & Session Schedule",
    subtitle:
      "Check live stage timings, venues, and upcoming sessions across all festival days.",
    accent: "#FF5500",
    icon: "calendar",
  },
  downloads: {
    badge: "RESOURCES & MEDIA",
    title: "Downloads & Circulars",
    subtitle:
      "Access official festival handbooks, rules, timetables, and printable directories.",
    accent: "#0D9488",
    icon: "folder-down",
  },
  gallery: {
    badge: "CAMPUS HIGHLIGHTS",
    title: "Alif 2K26 Photo Gallery",
    subtitle:
      "Explore captured moments, stage performances, and creative showcases.",
    accent: "#E6007E",
    icon: "images",
  },
};

export function buildDefaultDocumentForSlug(
  slug: string,
  title?: string | null
): SiteDocument {
  if (slug === "home") {
    return buildDefaultHomeDocument();
  }

  const copy = PAGE_COPY[slug] ?? {
    badge: "CUSTOM PAGE",
    title: title?.trim() || "New Custom Page",
    subtitle: "Tap any element to customize text, images, shapes, or backgrounds.",
    accent: "#0038FF",
    icon: "sparkles",
  };

  return ensureDocumentChromeGroups(
    {
      schema: 1,
      pageBackground:
        slug in PAGE_COPY
          ? { color: "#FFFDF7" }
          : { builtinId: "alif-botanical-bg", fit: "cover" },
      sections: [
        {
          id: `sec_${slug.replace(/[^a-zA-Z0-9_-]/g, "_")}_main`,
          name: copy.title,
          visible: true,
          kind: "artboard",
          artboards: {
            mobile: buildHeaderArtboard(
              slug,
              copy.badge,
              copy.title,
              copy.subtitle,
              copy.accent,
              copy.icon,
              390
            ),
            desktop: buildHeaderArtboard(
              slug,
              copy.badge,
              copy.title,
              copy.subtitle,
              copy.accent,
              copy.icon,
              1280
            ),
          },
        },
      ],
    },
    slug
  );
}
