import { buildDefaultHomeDocument } from "@/lib/siteEditor/defaultDocument";
import { ensureDocumentChromeGroups } from "@/lib/siteEditor/chromeGroups";
import type { Artboard, SiteDocument, SiteElement } from "@/lib/siteEditor/types";
import { sanitizeElementProps } from "@/lib/siteEditor/validate";
import { makeDefaultProStyle } from "@/lib/siteEditor/elementIcons";

export interface BuiltinSitePageMeta {
  slug: string;
  title: string;
  route: string;
  htmlFile: string;
  builtin: true;
}

export const BUILTIN_SITE_PAGES: readonly BuiltinSitePageMeta[] = [
  { slug: "home", title: "Home", route: "/index.html", htmlFile: "index.html", builtin: true },
  { slug: "results", title: "Results", route: "/results.html", htmlFile: "results.html", builtin: true },
  { slug: "programs", title: "Programs", route: "/programs.html", htmlFile: "programs.html", builtin: true },
  {
    slug: "leaderboard",
    title: "Scoreboard",
    route: "/leaderboard.html",
    htmlFile: "leaderboard.html",
    builtin: true,
  },
  { slug: "downloads", title: "Downloads", route: "/downloads.html", htmlFile: "downloads.html", builtin: true },
  { slug: "team", title: "Team", route: "/team.html", htmlFile: "team.html", builtin: true },
  { slug: "schedule", title: "Schedule", route: "/schedule.html", htmlFile: "schedule.html", builtin: true },
  { slug: "gallery", title: "Gallery", route: "/gallery.html", htmlFile: "gallery.html", builtin: true },
  {
    slug: "candidate-search",
    title: "Find Me",
    route: "/candidate-search.html",
    htmlFile: "candidate-search.html",
    builtin: true,
  },
] as const;

const BUILTIN_SLUG_SET = new Set(BUILTIN_SITE_PAGES.map((p) => p.slug));

export function isBuiltinPageSlug(slug: string): boolean {
  return BUILTIN_SLUG_SET.has(slug);
}

export function getPublicHtmlFilename(slug: string): string {
  const clean = String(slug || "home").trim().toLowerCase().replace(/\.html$/i, "");
  if (!clean || clean === "home" || clean === "index") return "index.html";
  const found = BUILTIN_SITE_PAGES.find((p) => p.slug === clean);
  if (found) return found.htmlFile;
  return `${clean}.html`;
}

export function slugToPublicHtmlPath(slug: string): string {
  return `public/${getPublicHtmlFilename(slug)}`;
}

export function publicHtmlNameToSlug(filename: string): string {
  const base = String(filename || "")
    .trim()
    .split("/")
    .pop()
    ?.replace(/\.html$/i, "")
    .toLowerCase();
  if (!base || base === "index") return "home";
  return base;
}

export function getPageRoute(slug: string): string {
  const found = BUILTIN_SITE_PAGES.find((p) => p.slug === slug);
  if (found) return found.route;
  if (/^[a-z0-9-]+$/i.test(slug)) return `/${getPublicHtmlFilename(slug)}`;
  return `/p/${encodeURIComponent(slug)}`;
}

export function getPageDisplayTitle(slug: string, rowTitle?: string | null): string {
  const found = BUILTIN_SITE_PAGES.find((p) => p.slug === slug);
  if (found) return rowTitle?.trim() || found.title;
  if (rowTitle?.trim()) return rowTitle.trim();
  const pretty = slug
    .replace(/\.html$/i, "")
    .split("-")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
    .join(" ");
  return pretty || slug;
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
  team: {
    badge: "TEAM PORTAL",
    title: "Team Leader Workspace",
    subtitle:
      "Manage house participants, program entries, and team schedules.",
    accent: "#0038FF",
    icon: "users",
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
