import { FESTIVAL_CONFIG } from "@/config/festival";
import type {
  ChromeBarConfig,
  ChromeItemKind,
  ChromeLayerItem,
  SiteChromeConfig,
  SiteDocument,
} from "@/lib/siteEditor/types";

export const DEFAULT_NAVBAR_CONFIG: ChromeBarConfig = {
  visible: true,
  backgroundColor: "#FFFFFF",
  frosted: true,
  blurPx: 18,
  opacity: 0.88,
  accentColor: "#0038FF",
  items: [
    { id: "nav_logo", kind: "logo", label: "Brand Emblem", visible: true, order: 1 },
    {
      id: "nav_title",
      kind: "title",
      label: "ALIF 2K26",
      href: "/",
      color: "#0038FF",
      fontSize: 16,
      fontWeight: "900",
      visible: true,
      order: 2,
    },
    {
      id: "nav_subtitle",
      kind: "subtitle",
      label: "Manhaj Art Fiesta",
      color: "#E6007E",
      fontSize: 9,
      fontWeight: "800",
      visible: true,
      order: 3,
    },
    {
      id: "nav_link_home",
      kind: "link",
      label: "Home",
      href: "/",
      sectionId: "hero-section",
      color: "#1E293B",
      fontSize: 14.5,
      visible: true,
      order: 4,
    },
    {
      id: "nav_link_leaderboard",
      kind: "link",
      label: "Scoreboard",
      href: "/leaderboard",
      sectionId: "scoreboard-section",
      moduleKey: "leaderboard",
      color: "#1E293B",
      fontSize: 14.5,
      visible: true,
      order: 5,
    },
    {
      id: "nav_link_programs",
      kind: "link",
      label: "Programs",
      href: "/programs",
      sectionId: "programs-section",
      moduleKey: "programs",
      color: "#1E293B",
      fontSize: 14.5,
      visible: true,
      order: 6,
    },
    {
      id: "nav_link_schedule",
      kind: "link",
      label: "Schedule",
      href: "/schedule",
      sectionId: "programs-section",
      moduleKey: "schedule",
      color: "#1E293B",
      fontSize: 14.5,
      visible: true,
      order: 7,
    },
    {
      id: "nav_link_results",
      kind: "link",
      label: "Results",
      href: "/results",
      sectionId: "results-section",
      moduleKey: "results",
      color: "#1E293B",
      fontSize: 14.5,
      visible: true,
      order: 8,
    },
    {
      id: "nav_link_downloads",
      kind: "link",
      label: "Downloads",
      href: "/downloads",
      sectionId: "downloads-section",
      moduleKey: "downloads",
      color: "#1E293B",
      fontSize: 14.5,
      visible: true,
      order: 9,
    },
    {
      id: "nav_link_gallery",
      kind: "link",
      label: "Gallery",
      href: "/gallery",
      sectionId: "gallery-section",
      moduleKey: "gallery",
      color: "#1E293B",
      fontSize: 14.5,
      visible: true,
      order: 10,
    },
    {
      id: "nav_findme",
      kind: "find-me",
      label: "Find Me",
      href: "/candidate-search",
      sectionId: "find-me-section",
      moduleKey: "candidate_search",
      color: "#0F172A",
      bgColor: "#FFFFFF",
      fontSize: 12,
      visible: true,
      order: 11,
    },
    {
      id: "nav_portal",
      kind: "portal-cta",
      label: "Portal Login",
      color: "#FFFFFF",
      bgColor: "#0038FF",
      fontSize: 12,
      visible: true,
      order: 12,
    },
  ],
};

export const DEFAULT_FOOTER_CONFIG: ChromeBarConfig = {
  visible: true,
  backgroundColor: "#FFFFFF",
  frosted: true,
  blurPx: 20,
  opacity: 0.9,
  accentColor: "#0038FF",
  items: [
    { id: "ftr_logo", kind: "logo", label: "Footer Crest Emblem", visible: true, order: 1 },
    {
      id: "ftr_title",
      kind: "title",
      label: "Alif 2k26 — Manhaj Art Fiesta",
      color: "#0038FF",
      fontSize: 20,
      fontWeight: "900",
      visible: true,
      order: 2,
    },
    {
      id: "ftr_badge",
      kind: "badge",
      label: "20 – 22 Dec 2026 • Official Edition",
      color: "#0038FF",
      bgColor: "#FFD100",
      fontSize: 10,
      visible: true,
      order: 3,
    },
    {
      id: "ftr_desc",
      kind: "description",
      label: FESTIVAL_CONFIG.festival.description,
      color: "#475569",
      fontSize: 14,
      visible: true,
      order: 4,
    },
    {
      id: "ftr_organizer",
      kind: "organizer",
      label: FESTIVAL_CONFIG.institution.name,
      sublabel: "Organized By",
      color: "#0F172A",
      bgColor: "#ECFDF5",
      fontSize: 12,
      visible: true,
      order: 5,
    },
    { id: "ftr_link_home", kind: "link", label: "Home", href: "/", visible: true, order: 6 },
    {
      id: "ftr_link_leaderboard",
      kind: "link",
      label: "Scoreboard",
      href: "/leaderboard",
      visible: true,
      order: 7,
    },
    {
      id: "ftr_link_programs",
      kind: "link",
      label: "Programs",
      href: "/programs",
      visible: true,
      order: 8,
    },
    {
      id: "ftr_link_schedule",
      kind: "link",
      label: "Schedule",
      href: "/schedule",
      visible: true,
      order: 9,
    },
    {
      id: "ftr_link_results",
      kind: "link",
      label: "Results",
      href: "/results",
      visible: true,
      order: 10,
    },
    {
      id: "ftr_link_findme",
      kind: "link",
      label: "Find Me",
      href: "/candidate-search",
      visible: true,
      order: 11,
    },
    {
      id: "ftr_link_downloads",
      kind: "link",
      label: "Downloads",
      href: "/downloads",
      visible: true,
      order: 12,
    },
    {
      id: "ftr_link_gallery",
      kind: "link",
      label: "Gallery",
      href: "/gallery",
      visible: true,
      order: 13,
    },
    {
      id: "ftr_link_login",
      kind: "link",
      label: "Staff & Portals",
      href: "/login",
      visible: true,
      order: 14,
    },
    {
      id: "ftr_address",
      kind: "address",
      label: FESTIVAL_CONFIG.contact.address,
      color: "#334155",
      fontSize: 12,
      visible: true,
      order: 15,
    },
    {
      id: "ftr_phone",
      kind: "contact-phone",
      label: FESTIVAL_CONFIG.contact.phone,
      color: "#0F172A",
      fontSize: 12,
      visible: true,
      order: 16,
    },
    {
      id: "ftr_email",
      kind: "contact-email",
      label: FESTIVAL_CONFIG.contact.email,
      color: "#475569",
      fontSize: 12,
      visible: true,
      order: 17,
    },
    {
      id: "ftr_social_whatsapp",
      kind: "social",
      socialKey: "whatsapp",
      label: "WhatsApp",
      href: FESTIVAL_CONFIG.contact.socials.whatsapp,
      bgColor: "#00A878",
      color: "#FFFFFF",
      visible: Boolean(FESTIVAL_CONFIG.contact.socials.whatsapp),
      order: 18,
    },
    {
      id: "ftr_social_mail",
      kind: "social",
      socialKey: "mail",
      label: "Email",
      href: `mailto:${FESTIVAL_CONFIG.contact.email}`,
      bgColor: "#0038FF",
      color: "#FFFFFF",
      visible: true,
      order: 19,
    },
    {
      id: "ftr_social_phone",
      kind: "social",
      socialKey: "phone",
      label: "Phone",
      href: `tel:${FESTIVAL_CONFIG.contact.phone}`,
      bgColor: "#FF5500",
      color: "#FFFFFF",
      visible: true,
      order: 20,
    },
    {
      id: "ftr_social_maps",
      kind: "social",
      socialKey: "maps",
      label: "Campus Location",
      href: FESTIVAL_CONFIG.contact.mapsUrl,
      bgColor: "#E6007E",
      color: "#FFFFFF",
      visible: Boolean(FESTIVAL_CONFIG.contact.mapsUrl),
      order: 21,
    },
    {
      id: "ftr_copyright",
      kind: "copyright",
      label: `© 2026 Alif 2k26 • ${FESTIVAL_CONFIG.institution.name}`,
      color: "#475569",
      fontSize: 12,
      visible: true,
      order: 22,
    },
    {
      id: "ftr_backtop",
      kind: "back-to-top",
      label: "Back to top",
      color: "#0038FF",
      bgColor: "#FFFFFF",
      fontSize: 12,
      visible: true,
      order: 23,
    },
  ],
};

export function buildDefaultChromeConfig(): SiteChromeConfig {
  return {
    navbar: {
      ...DEFAULT_NAVBAR_CONFIG,
      items: DEFAULT_NAVBAR_CONFIG.items.map((item) => ({ ...item })),
    },
    footer: {
      ...DEFAULT_FOOTER_CONFIG,
      items: DEFAULT_FOOTER_CONFIG.items.map((item) => ({ ...item })),
    },
  };
}

function mergeBar(
  defaults: ChromeBarConfig,
  saved?: Partial<ChromeBarConfig>
): ChromeBarConfig {
  if (!saved) {
    return {
      ...defaults,
      items: defaults.items.map((item) => ({ ...item })),
    };
  }
  const items = Array.isArray(saved.items)
    ? saved.items.map((item, idx) => ({
        ...item,
        order: typeof item.order === "number" ? item.order : idx + 1,
      }))
    : defaults.items.map((item) => ({ ...item }));

  return {
    visible: saved.visible !== false,
    backgroundColor: saved.backgroundColor ?? defaults.backgroundColor,
    frosted: saved.frosted ?? defaults.frosted,
    blurPx: typeof saved.blurPx === "number" ? saved.blurPx : defaults.blurPx,
    opacity: typeof saved.opacity === "number" ? saved.opacity : defaults.opacity,
    accentColor: saved.accentColor ?? defaults.accentColor,
    items: items.sort((a, b) => a.order - b.order),
  };
}

export function resolveChromeConfig(doc?: SiteDocument | null): SiteChromeConfig {
  return {
    navbar: mergeBar(DEFAULT_NAVBAR_CONFIG, doc?.chrome?.navbar),
    footer: mergeBar(DEFAULT_FOOTER_CONFIG, doc?.chrome?.footer),
  };
}

/**
 * Splits a multi-part / multi-line chrome text layer (e.g. copyright or title with " • ", " — ", "|", newlines, or spaces)
 * into independent editable ChromeLayerItem entries in-place.
 */
export function splitChromeLayerItem(
  items: ChromeLayerItem[],
  itemId: string
): ChromeLayerItem[] {
  const idx = items.findIndex((i) => i.id === itemId);
  if (idx < 0) return items;
  const target = items[idx];
  const rawLabel = typeof target?.label === "string" ? target.label : "";

  const delimiterMatch = rawLabel.includes("\n")
    ? rawLabel.split(/\r?\n+/)
    : /[•—|]/.test(rawLabel)
    ? rawLabel.split(/\s*[•—|]\s*/)
    : rawLabel.trim().split(/\s+/);

  const parts = delimiterMatch.map((p) => p.trim()).filter(Boolean);
  if (parts.length <= 1) {
    if (target.sublabel && target.sublabel.trim()) {
      const nextKind: ChromeItemKind =
        target.kind === "organizer" ? "custom-text" : target.kind;
      const splitPair: ChromeLayerItem[] = [
        {
          ...target,
          id: `${target.id}_p1`,
          kind: nextKind,
          label: target.sublabel.trim(),
          sublabel: undefined,
        },
        {
          ...target,
          id: `${target.id}_p2`,
          kind: nextKind,
          sublabel: undefined,
        },
      ];
      const next = [...items];
      next.splice(idx, 1, ...splitPair);
      return next.map((item, i) => ({ ...item, order: i + 1 }));
    }
    return items;
  }

  const nextKind: ChromeItemKind =
    target.kind === "link" ? "link" : "custom-text";
  const generated: ChromeLayerItem[] = parts.map((part, i) => ({
    ...target,
    id: `${target.id}_part_${Date.now().toString(36)}_${i}`,
    kind: i === 0 && target.kind === "title" ? "title" : nextKind,
    label: part,
    sublabel: i === 0 ? target.sublabel : undefined,
  }));

  const next = [...items];
  next.splice(idx, 1, ...generated);
  return next.map((item, i) => ({ ...item, order: i + 1 }));
}
