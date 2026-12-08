import type { HomeDataContextValue } from "@/components/home/HomeDataContext";
import { resolveChromeConfig } from "@/lib/siteEditor/chromeDefaults";
import { convertBuiltinSection } from "@/lib/siteEditor/convert";
import { makeDefaultProStyle } from "@/lib/siteEditor/elementIcons";
import type {
  Artboard,
  ChromeBarConfig,
  ChromeRegion,
  SiteDocument,
  SiteElement,
  SiteSection,
} from "@/lib/siteEditor/types";
import { sanitizeElementProps } from "@/lib/siteEditor/validate";

function withSyncedPct(
  el: SiteElement,
  artboardWidth: number,
  artboardHeight: number
): SiteElement {
  const aw = Math.max(1, artboardWidth);
  const ah = Math.max(1, artboardHeight);
  return {
    ...el,
    pct: {
      x: Math.round((el.x / aw) * 1000) / 10,
      y: Math.round((el.y / ah) * 1000) / 10,
      w: Math.round((el.w / aw) * 1000) / 10,
      h: Math.round((el.h / ah) * 1000) / 10,
    },
    aspectRatio:
      el.aspectRatio ?? Math.round((el.w / Math.max(1, el.h)) * 1000) / 1000,
  };
}

export const NAVBAR_GROUP_ID = "grp_navbar";
export const FOOTER_GROUP_ID = "grp_footer";

function makeButtonIconStyle(name: string, color: string, size: number) {
  return makeDefaultProStyle({
    icon: { name, position: "left", size, color },
  });
}

const BUILTIN_SUBPAGE_SLUGS = new Set([
  "home",
  "results",
  "programs",
  "candidate-search",
  "leaderboard",
  "schedule",
  "downloads",
  "gallery",
]);

const FALLBACK_HOME_DATA = {
  dateRangeLabel: "DEC 2026",
  venueLabel: "Manhaj Campus",
  liveStagesCount: 0,
} as unknown as HomeDataContextValue;

export interface GroupBounds {
  x: number;
  y: number;
  w: number;
  h: number;
  members: SiteElement[];
}

/** Computes the axis-aligned bounding box of all visible members in a canvas group. */
export function computeGroupBounds(
  elements: SiteElement[],
  groupId: string,
  includeHidden = false
): GroupBounds | null {
  const members = elements.filter(
    (el) => el.groupId === groupId && (includeHidden || !el.hidden)
  );
  if (members.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const m of members) {
    minX = Math.min(minX, m.x);
    minY = Math.min(minY, m.y);
    maxX = Math.max(maxX, m.x + m.w);
    maxY = Math.max(maxY, m.y + m.h);
  }
  return {
    x: minX,
    y: minY,
    w: Math.max(16, maxX - minX),
    h: Math.max(12, maxY - minY),
    members,
  };
}

/** Checks whether a SiteDocument already renders Navbar or Footer as canvas elements/groups. */
export function hasCanvasChromeGroup(
  doc: SiteDocument | undefined | null,
  region: ChromeRegion
): boolean {
  if (!doc || !Array.isArray(doc.sections)) return false;
  const targetGroupId = region === "navbar" ? NAVBAR_GROUP_ID : FOOTER_GROUP_ID;
  const idPrefix = region === "navbar" ? "nav_" : "ftr_";

  for (const sec of doc.sections) {
    if (!sec.visible || sec.kind !== "artboard" || !sec.artboards) continue;
    const abs = [sec.artboards.mobile, sec.artboards.desktop].filter(
      Boolean
    ) as Artboard[];
    for (const ab of abs) {
      if (ab.groups?.[targetGroupId]) {
        if (ab.elements.some((el) => el.groupId === targetGroupId && !el.hidden)) {
          return true;
        }
      }
      if (
        ab.elements.some(
          (el) =>
            !el.hidden &&
            (el.groupId === targetGroupId || el.id.startsWith(idPrefix))
        )
      ) {
        return true;
      }
    }
  }
  return false;
}

const DEFAULT_NAV_LINKS = [
  { id: "home", label: "Home", href: "/" },
  { id: "leaderboard", label: "Scoreboard", href: "/leaderboard" },
  { id: "programs", label: "Programs", href: "/programs" },
  { id: "schedule", label: "Schedule", href: "/schedule" },
  { id: "results", label: "Results", href: "/results" },
  { id: "downloads", label: "Downloads", href: "/downloads" },
  { id: "gallery", label: "Gallery", href: "/gallery" },
] as const;

/**
 * Builds standard canvas elements inside "Navbar Group" positioned cleanly at top of an artboard.
 */
export function buildNavbarGroupElements(
  width: number,
  navbarCfg?: ChromeBarConfig,
  artboardHeight = 600
): SiteElement[] {
  const isDesktop = width >= 768;
  const items = navbarCfg?.items ?? [];
  const barHidden = navbarCfg?.visible === false;
  const suffix = isDesktop ? "d" : "m";
  const elList: SiteElement[] = [];

  const titleItem = items.find((i) => i.kind === "title");
  const subItem = items.find((i) => i.kind === "subtitle");
  const findMeItem = items.find((i) => i.kind === "find-me");
  const linkItems = DEFAULT_NAV_LINKS.map((def) => {
    const match = items.find(
      (i) => i.kind === "link" && (i.href === def.href || i.id === `nav_link_${def.id}`)
    );
    return {
      id: def.id,
      label: match?.label || def.label,
      href: def.href,
      color: match?.color || "#1E293B",
      visible: match ? match.visible : true,
    };
  });

  if (isDesktop) {
    const barW = Math.min(1160, width - 40);
    const barX = Math.round((width - barW) / 2);
    const barY = 14;
    const barH = 64;

    elList.push({
      id: `nav_bg_${suffix}`,
      kind: "shape",
      name: "Navbar Container",
      groupId: NAVBAR_GROUP_ID,
      x: barX,
      y: barY,
      w: barW,
      h: barH,
      rotation: 0,
      opacity: navbarCfg?.opacity ?? 0.94,
      z: 20,
      locked: false,
      hidden: barHidden,
      props: sanitizeElementProps("shape", {
        shape: "rect",
        fill: navbarCfg?.backgroundColor || "rgba(255, 255, 255, 0.92)",
        stroke: "rgba(0, 56, 255, 0.14)",
        strokeWidth: 1,
        radius: 24,
        shadow: "soft",
      }),
    });

    elList.push({
      id: `nav_logo_${suffix}`,
      kind: "smart",
      name: "Brand Logo",
      groupId: NAVBAR_GROUP_ID,
      x: barX + 18,
      y: barY + 14,
      w: 36,
      h: 36,
      rotation: 0,
      opacity: 1,
      z: 21,
      locked: false,
      hidden: barHidden,
      props: sanitizeElementProps("smart", {
        type: "festival-badge",
        team: "crest",
        link: { href: "/" },
      }),
    });

    elList.push({
      id: `nav_title_${suffix}`,
      kind: "text",
      name: "Brand Title",
      groupId: NAVBAR_GROUP_ID,
      x: barX + 62,
      y: barY + 14,
      w: 118,
      h: 22,
      rotation: 0,
      opacity: 1,
      z: 22,
      locked: false,
      hidden: barHidden,
      props: sanitizeElementProps("text", {
        text: titleItem?.label || "ALIF 2K26",
        fontSize: titleItem?.fontSize ?? 16,
        fontWeight: "900",
        color: titleItem?.color || "#0038FF",
        align: "left",
        link: { href: "/" },
      }),
    });

    elList.push({
      id: `nav_subtitle_${suffix}`,
      kind: "text",
      name: "Brand Subtitle",
      groupId: NAVBAR_GROUP_ID,
      x: barX + 62,
      y: barY + 36,
      w: 132,
      h: 14,
      rotation: 0,
      opacity: 1,
      z: 23,
      locked: false,
      hidden: barHidden,
      props: sanitizeElementProps("text", {
        text: subItem?.label || "MANHAJ ART FIESTA",
        fontSize: subItem?.fontSize ?? 9,
        fontWeight: "800",
        color: subItem?.color || "#E6007E",
        align: "left",
        uppercase: true,
        letterSpacing: 1,
        link: { href: "/" },
      }),
    });

    const visibleLinks = linkItems.filter((l) => l.visible);
    const linksStartX = barX + 206;
    const linksEndX = barX + barW - 266;
    const linkStep = Math.floor(
      Math.max(70, (linksEndX - linksStartX) / Math.max(1, visibleLinks.length))
    );

    visibleLinks.forEach((lnk, idx) => {
      elList.push({
        id: `nav_link_${lnk.id}_${suffix}`,
        kind: "text",
        name: `${lnk.label} Link`,
        groupId: NAVBAR_GROUP_ID,
        x: linksStartX + idx * linkStep,
        y: barY + 21,
        w: Math.max(66, linkStep - 4),
        h: 24,
        rotation: 0,
        opacity: 1,
        z: 24 + idx,
        locked: false,
        hidden: barHidden,
        props: sanitizeElementProps("text", {
          text: lnk.label,
          fontSize: 13.5,
          fontWeight: "700",
          color: lnk.color,
          align: "center",
          link: { href: lnk.href },
        }),
      });
    });

    if (!findMeItem || findMeItem.visible) {
      elList.push({
        id: `nav_findme_${suffix}`,
        kind: "smart",
        name: "Find Me Button",
        groupId: NAVBAR_GROUP_ID,
        x: barX + barW - 252,
        y: barY + 13,
        w: 102,
        h: 38,
        rotation: 0,
        opacity: 1,
        z: 32,
        locked: false,
        hidden: barHidden,
        proStyle: makeButtonIconStyle("user-check", "#0F172A", 14),
        props: sanitizeElementProps("smart", {
          type: "cta-button",
          label: findMeItem?.label || "Find Me",
          href: "/candidate-search",
          variant: "outline",
          borderColor: "#0038FF",
          fillColor: "#FFFFFF",
          textColor: "#0F172A",
          fontSize: 12,
          fontWeight: "800",
          radius: 16,
        }),
      });
    }

    elList.push({
      id: `nav_results_${suffix}`,
      kind: "smart",
      name: "Check Results Button",
      groupId: NAVBAR_GROUP_ID,
      x: barX + barW - 142,
      y: barY + 13,
      w: 126,
      h: 38,
      rotation: 0,
      opacity: 1,
      z: 33,
      locked: false,
      hidden: barHidden,
      proStyle: makeButtonIconStyle("medal", "#FFFFFF", 13),
      props: sanitizeElementProps("smart", {
        type: "cta-button",
        label: "Check Results",
        href: "/results",
        variant: "filled",
        fillColor: "#0038FF",
        borderColor: "#0038FF",
        textColor: "#FFFFFF",
        fontSize: 12,
        fontWeight: "800",
        radius: 16,
      }),
    });
  } else {
    const barW = Math.min(370, width - 20);
    const barX = Math.round((width - barW) / 2);
    const barY = 10;
    const barH = 90;

    elList.push({
      id: `nav_bg_${suffix}`,
      kind: "shape",
      name: "Navbar Container",
      groupId: NAVBAR_GROUP_ID,
      x: barX,
      y: barY,
      w: barW,
      h: barH,
      rotation: 0,
      opacity: navbarCfg?.opacity ?? 0.94,
      z: 20,
      locked: false,
      hidden: barHidden,
      props: sanitizeElementProps("shape", {
        shape: "rect",
        fill: navbarCfg?.backgroundColor || "rgba(255, 255, 255, 0.94)",
        stroke: "rgba(0, 56, 255, 0.14)",
        strokeWidth: 1,
        radius: 20,
        shadow: "soft",
      }),
    });

    elList.push({
      id: `nav_logo_${suffix}`,
      kind: "smart",
      name: "Brand Logo",
      groupId: NAVBAR_GROUP_ID,
      x: barX + 10,
      y: barY + 10,
      w: 32,
      h: 32,
      rotation: 0,
      opacity: 1,
      z: 21,
      locked: false,
      hidden: barHidden,
      props: sanitizeElementProps("smart", {
        type: "festival-badge",
        team: "crest",
        link: { href: "/" },
      }),
    });

    elList.push({
      id: `nav_title_${suffix}`,
      kind: "text",
      name: "Brand Title",
      groupId: NAVBAR_GROUP_ID,
      x: barX + 48,
      y: barY + 10,
      w: 98,
      h: 18,
      rotation: 0,
      opacity: 1,
      z: 22,
      locked: false,
      hidden: barHidden,
      props: sanitizeElementProps("text", {
        text: titleItem?.label || "ALIF 2K26",
        fontSize: 13.5,
        fontWeight: "900",
        color: titleItem?.color || "#0038FF",
        align: "left",
        link: { href: "/" },
      }),
    });

    elList.push({
      id: `nav_subtitle_${suffix}`,
      kind: "text",
      name: "Brand Subtitle",
      groupId: NAVBAR_GROUP_ID,
      x: barX + 48,
      y: barY + 28,
      w: 110,
      h: 12,
      rotation: 0,
      opacity: 1,
      z: 23,
      locked: false,
      hidden: barHidden,
      props: sanitizeElementProps("text", {
        text: subItem?.label || "MANHAJ ART FIESTA",
        fontSize: 7.5,
        fontWeight: "800",
        color: subItem?.color || "#E6007E",
        align: "left",
        uppercase: true,
        link: { href: "/" },
      }),
    });

    if (!findMeItem || findMeItem.visible) {
      elList.push({
        id: `nav_findme_${suffix}`,
        kind: "smart",
        name: "Find Me Button",
        groupId: NAVBAR_GROUP_ID,
        x: barX + barW - 196,
        y: barY + 10,
        w: 84,
        h: 32,
        rotation: 0,
        opacity: 1,
        z: 32,
        locked: false,
        hidden: barHidden,
        proStyle: makeButtonIconStyle("user-check", "#0F172A", 12),
        props: sanitizeElementProps("smart", {
          type: "cta-button",
          label: findMeItem?.label || "Find Me",
          href: "/candidate-search",
          variant: "outline",
          borderColor: "#0038FF",
          fillColor: "#FFFFFF",
          textColor: "#0F172A",
          fontSize: 10.5,
          fontWeight: "800",
          radius: 14,
        }),
      });
    }

    elList.push({
      id: `nav_results_${suffix}`,
      kind: "smart",
      name: "Check Results Button",
      groupId: NAVBAR_GROUP_ID,
      x: barX + barW - 108,
      y: barY + 10,
      w: 98,
      h: 32,
      rotation: 0,
      opacity: 1,
      z: 33,
      locked: false,
      hidden: barHidden,
      proStyle: makeButtonIconStyle("medal", "#FFFFFF", 11),
      props: sanitizeElementProps("smart", {
        type: "cta-button",
        label: "Check Results",
        href: "/results",
        variant: "filled",
        fillColor: "#0038FF",
        borderColor: "#0038FF",
        textColor: "#FFFFFF",
        fontSize: 10.5,
        fontWeight: "800",
        radius: 14,
      }),
    });

    const visibleLinks = linkItems.filter((l) => l.visible);
    const row1 = visibleLinks.slice(0, 4);
    const row2 = visibleLinks.slice(4);
    const r1Step = Math.floor((barW - 16) / Math.max(1, row1.length));
    row1.forEach((lnk, idx) => {
      elList.push({
        id: `nav_link_${lnk.id}_${suffix}`,
        kind: "text",
        name: `${lnk.label} Link`,
        groupId: NAVBAR_GROUP_ID,
        x: barX + 8 + idx * r1Step,
        y: barY + 49,
        w: r1Step - 2,
        h: 18,
        rotation: 0,
        opacity: 1,
        z: 24 + idx,
        locked: false,
        hidden: barHidden,
        props: sanitizeElementProps("text", {
          text: lnk.label,
          fontSize: 10.5,
          fontWeight: "700",
          color: lnk.color,
          align: "center",
          link: { href: lnk.href },
        }),
      });
    });

    const r2Step = Math.floor((barW - 60) / Math.max(1, row2.length));
    row2.forEach((lnk, idx) => {
      elList.push({
        id: `nav_link_${lnk.id}_${suffix}`,
        kind: "text",
        name: `${lnk.label} Link`,
        groupId: NAVBAR_GROUP_ID,
        x: barX + 30 + idx * r2Step,
        y: barY + 69,
        w: r2Step - 2,
        h: 18,
        rotation: 0,
        opacity: 1,
        z: 28 + idx,
        locked: false,
        hidden: barHidden,
        props: sanitizeElementProps("text", {
          text: lnk.label,
          fontSize: 10.5,
          fontWeight: "700",
          color: lnk.color,
          align: "center",
          link: { href: lnk.href },
        }),
      });
    });
  }

  return elList.map((el) => withSyncedPct(el, width, artboardHeight));
}

/**
 * Builds standard canvas elements inside "Footer Group" starting at startY.
 */
export function buildFooterGroupElements(
  width: number,
  startY: number,
  footerCfg?: ChromeBarConfig,
  artboardHeight = 600
): { elements: SiteElement[]; height: number } {
  const isDesktop = width >= 768;
  const suffix = isDesktop ? "d" : "m";
  const items = footerCfg?.items ?? [];
  const ftrHidden = footerCfg?.visible === false;
  const elList: SiteElement[] = [];

  const titleItem = items.find((i) => i.id === "ftr_title" || i.kind === "title");
  const badgeItem = items.find((i) => i.kind === "badge");
  const descItem = items.find((i) => i.kind === "description");
  const orgItem = items.find((i) => i.kind === "organizer");
  const addrItem = items.find((i) => i.kind === "address");
  const phoneItem = items.find((i) => i.kind === "contact-phone");
  const emailItem = items.find((i) => i.kind === "contact-email");
  const copyItem = items.find((i) => i.kind === "copyright");
  const linkItems = DEFAULT_NAV_LINKS.map((def) => {
    const match = items.find((i) => i.kind === "link" && i.href === def.href);
    return {
      id: def.id,
      label: match?.label || def.label,
      href: def.href,
    };
  });

  if (isDesktop) {
    const cardW = Math.min(1160, width - 40);
    const cardX = Math.round((width - cardW) / 2);
    const cardY = startY;
    const cardH = 340;

    elList.push({
      id: `ftr_bg_${suffix}`,
      kind: "shape",
      name: "Footer Card",
      groupId: FOOTER_GROUP_ID,
      x: cardX,
      y: cardY,
      w: cardW,
      h: cardH,
      rotation: 0,
      opacity: footerCfg?.opacity ?? 0.94,
      z: 1,
      locked: false,
      hidden: ftrHidden,
      props: sanitizeElementProps("shape", {
        shape: "rect",
        fill: footerCfg?.backgroundColor || "rgba(255, 255, 255, 0.94)",
        stroke: "rgba(0, 56, 255, 0.15)",
        strokeWidth: 1,
        radius: 26,
        shadow: "soft",
      }),
    });

    // Col 1: Brand, badge, description, organizer
    elList.push({
      id: `ftr_logo_${suffix}`,
      kind: "smart",
      name: "Footer Crest Logo",
      groupId: FOOTER_GROUP_ID,
      x: cardX + 32,
      y: cardY + 30,
      w: 38,
      h: 38,
      rotation: 0,
      opacity: 1,
      z: 2,
      locked: false,
      hidden: ftrHidden,
      props: sanitizeElementProps("smart", {
        type: "festival-badge",
        team: "crest",
        link: { href: "/" },
      }),
    });

    elList.push({
      id: `ftr_title_${suffix}`,
      kind: "text",
      name: "Footer Brand Title",
      groupId: FOOTER_GROUP_ID,
      x: cardX + 80,
      y: cardY + 28,
      w: 220,
      h: 24,
      rotation: 0,
      opacity: 1,
      z: 3,
      locked: false,
      hidden: ftrHidden,
      props: sanitizeElementProps("text", {
        text: titleItem?.label || "ALIF 2K26",
        fontSize: 18,
        fontWeight: "900",
        color: titleItem?.color || "#0038FF",
        align: "left",
        link: { href: "/" },
      }),
    });

    elList.push({
      id: `ftr_badge_${suffix}`,
      kind: "text",
      name: "Footer Subtitle",
      groupId: FOOTER_GROUP_ID,
      x: cardX + 80,
      y: cardY + 52,
      w: 240,
      h: 16,
      rotation: 0,
      opacity: 1,
      z: 4,
      locked: false,
      hidden: ftrHidden,
      props: sanitizeElementProps("text", {
        text: badgeItem?.label || "OFFICIAL FESTIVAL PORTAL",
        fontSize: 10,
        fontWeight: "800",
        color: badgeItem?.color || "#E6007E",
        align: "left",
        uppercase: true,
        letterSpacing: 1,
      }),
    });

    elList.push({
      id: `ftr_desc_${suffix}`,
      kind: "text",
      name: "Footer Description",
      groupId: FOOTER_GROUP_ID,
      x: cardX + 32,
      y: cardY + 84,
      w: 360,
      h: 64,
      rotation: 0,
      opacity: 1,
      z: 5,
      locked: false,
      hidden: ftrHidden,
      props: sanitizeElementProps("text", {
        text:
          descItem?.label ||
          "Celebrating creativity, literature, and artistic brilliance across live campus stages.",
        fontSize: 13.5,
        fontWeight: "500",
        color: "#475569",
        align: "left",
        lineHeight: 1.5,
      }),
    });

    elList.push({
      id: `ftr_org_${suffix}`,
      kind: "text",
      name: "Organizer Text",
      groupId: FOOTER_GROUP_ID,
      x: cardX + 32,
      y: cardY + 162,
      w: 360,
      h: 24,
      rotation: 0,
      opacity: 1,
      z: 6,
      locked: false,
      hidden: ftrHidden,
      props: sanitizeElementProps("text", {
        text: orgItem?.label || "Students Union • Manhaj Eduthopia",
        fontSize: 12.5,
        fontWeight: "800",
        color: "#0F172A",
        align: "left",
      }),
    });

    // Col 2: Explore Platform
    const col2X = cardX + Math.round(cardW * 0.42);
    elList.push({
      id: `ftr_explore_hdr_${suffix}`,
      kind: "text",
      name: "Explore Platform Header",
      groupId: FOOTER_GROUP_ID,
      x: col2X,
      y: cardY + 30,
      w: 240,
      h: 20,
      rotation: 0,
      opacity: 1,
      z: 7,
      locked: false,
      hidden: ftrHidden,
      props: sanitizeElementProps("text", {
        text: "EXPLORE PLATFORM",
        fontSize: 11,
        fontWeight: "900",
        color: "#0038FF",
        align: "left",
        uppercase: true,
        letterSpacing: 1.2,
      }),
    });

    linkItems.forEach((lnk, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      elList.push({
        id: `ftr_lnk_${lnk.id}_${suffix}`,
        kind: "text",
        name: `Footer ${lnk?.label ?? "Link"}`,
        groupId: FOOTER_GROUP_ID,
        x: col2X + col * 130,
        y: cardY + 60 + row * 32,
        w: 120,
        h: 24,
        rotation: 0,
        opacity: 1,
        z: 8 + idx,
        locked: false,
        hidden: ftrHidden,
        props: sanitizeElementProps("text", {
          text: lnk?.label ?? "Link",
          fontSize: 13.5,
          fontWeight: "700",
          color: "#1E293B",
          align: "left",
          link: { href: lnk.href },
        }),
      });
    });

    // Col 3: Campus & Contact
    const col3X = cardX + Math.round(cardW * 0.69);
    elList.push({
      id: `ftr_contact_hdr_${suffix}`,
      kind: "text",
      name: "Contact Header",
      groupId: FOOTER_GROUP_ID,
      x: col3X,
      y: cardY + 30,
      w: 280,
      h: 20,
      rotation: 0,
      opacity: 1,
      z: 16,
      locked: false,
      hidden: ftrHidden,
      props: sanitizeElementProps("text", {
        text: "CAMPUS & CONTACT",
        fontSize: 11,
        fontWeight: "900",
        color: "#E6007E",
        align: "left",
        uppercase: true,
        letterSpacing: 1.2,
      }),
    });

    elList.push({
      id: `ftr_addr_${suffix}`,
      kind: "text",
      name: "Campus Address",
      groupId: FOOTER_GROUP_ID,
      x: col3X,
      y: cardY + 58,
      w: 310,
      h: 40,
      rotation: 0,
      opacity: 1,
      z: 17,
      locked: false,
      hidden: ftrHidden,
      props: sanitizeElementProps("text", {
        text: addrItem?.label || "Manhaj Eduthopia Campus, Main Grounds",
        fontSize: 13,
        fontWeight: "600",
        color: "#334155",
        align: "left",
        link: { href: addrItem?.href || "https://maps.google.com/?q=Manhaj+Campus", newTab: true },
      }),
    });

    elList.push({
      id: `ftr_call_btn_${suffix}`,
      kind: "smart",
      name: "Call Contact Button",
      groupId: FOOTER_GROUP_ID,
      x: col3X,
      y: cardY + 108,
      w: 98,
      h: 36,
      rotation: 0,
      opacity: 1,
      z: 18,
      locked: false,
      hidden: ftrHidden,
      proStyle: makeButtonIconStyle("phone", "#0038FF", 13),
      props: sanitizeElementProps("smart", {
        type: "cta-button",
        label: "Call",
        href: phoneItem?.href || "tel:+910000000000",
        variant: "outline",
        borderColor: "#0038FF",
        fillColor: "#FFFFFF",
        textColor: "#0038FF",
        fontSize: 12,
        fontWeight: "800",
        radius: 12,
      }),
    });

    elList.push({
      id: `ftr_email_btn_${suffix}`,
      kind: "smart",
      name: "Email Contact Button",
      groupId: FOOTER_GROUP_ID,
      x: col3X + 106,
      y: cardY + 108,
      w: 102,
      h: 36,
      rotation: 0,
      opacity: 1,
      z: 19,
      locked: false,
      hidden: ftrHidden,
      proStyle: makeButtonIconStyle("mail", "#E6007E", 13),
      props: sanitizeElementProps("smart", {
        type: "cta-button",
        label: "Email",
        href: emailItem?.href || "mailto:fest@manhaj.edu",
        variant: "outline",
        borderColor: "#E6007E",
        fillColor: "#FFFFFF",
        textColor: "#E6007E",
        fontSize: 12,
        fontWeight: "800",
        radius: 12,
      }),
    });

    elList.push({
      id: `ftr_wa_btn_${suffix}`,
      kind: "smart",
      name: "WhatsApp Contact Button",
      groupId: FOOTER_GROUP_ID,
      x: col3X + 216,
      y: cardY + 108,
      w: 108,
      h: 36,
      rotation: 0,
      opacity: 1,
      z: 20,
      locked: false,
      hidden: ftrHidden,
      proStyle: makeButtonIconStyle("message-circle", "#00A878", 13),
      props: sanitizeElementProps("smart", {
        type: "cta-button",
        label: "Chat",
        href: "https://wa.me/910000000000",
        variant: "outline",
        borderColor: "#00A878",
        fillColor: "#FFFFFF",
        textColor: "#00A878",
        fontSize: 12,
        fontWeight: "800",
        radius: 12,
      }),
    });

    elList.push({
      id: `ftr_div_${suffix}`,
      kind: "shape",
      name: "Footer Divider",
      groupId: FOOTER_GROUP_ID,
      x: cardX + 32,
      y: cardY + 258,
      w: cardW - 64,
      h: 2,
      rotation: 0,
      opacity: 0.7,
      z: 21,
      locked: false,
      hidden: ftrHidden,
      props: sanitizeElementProps("shape", {
        shape: "rect",
        fill: "#CBD5E1",
        radius: 2,
      }),
    });

    elList.push({
      id: `ftr_copy_${suffix}`,
      kind: "text",
      name: "Copyright Text",
      groupId: FOOTER_GROUP_ID,
      x: cardX + 32,
      y: cardY + 282,
      w: 540,
      h: 24,
      rotation: 0,
      opacity: 1,
      z: 22,
      locked: false,
      hidden: ftrHidden,
      props: sanitizeElementProps("text", {
        text: copyItem?.label || "© 2026 ALIF 2K26 — Manhaj Art Fiesta. All rights reserved.",
        fontSize: 12.5,
        fontWeight: "600",
        color: "#64748B",
        align: "left",
      }),
    });

    elList.push({
      id: `ftr_top_btn_${suffix}`,
      kind: "smart",
      name: "Back to Top Button",
      groupId: FOOTER_GROUP_ID,
      x: cardX + cardW - 172,
      y: cardY + 274,
      w: 140,
      h: 38,
      rotation: 0,
      opacity: 1,
      z: 23,
      locked: false,
      hidden: ftrHidden,
      proStyle: makeButtonIconStyle("arrow-up", "#0038FF", 14),
      props: sanitizeElementProps("smart", {
        type: "cta-button",
        label: "Back to Top",
        href: "#top",
        variant: "outline",
        borderColor: "#0038FF",
        fillColor: "#FFFFFF",
        textColor: "#0038FF",
        fontSize: 12.5,
        fontWeight: "800",
        radius: 14,
      }),
    });

    return {
      elements: elList.map((el) => withSyncedPct(el, width, artboardHeight)),
      height: cardH,
    };
  }

  // Mobile footer layout (width ~ 390)
  const cardW = Math.min(366, width - 24);
  const cardX = Math.round((width - cardW) / 2);
  const cardY = startY;
  const cardH = 490;

  elList.push({
    id: `ftr_bg_${suffix}`,
    kind: "shape",
    name: "Footer Card",
    groupId: FOOTER_GROUP_ID,
    x: cardX,
    y: cardY,
    w: cardW,
    h: cardH,
    rotation: 0,
    opacity: footerCfg?.opacity ?? 0.94,
    z: 1,
    locked: false,
    hidden: ftrHidden,
    props: sanitizeElementProps("shape", {
      shape: "rect",
      fill: footerCfg?.backgroundColor || "rgba(255, 255, 255, 0.94)",
      stroke: "rgba(0, 56, 255, 0.15)",
      strokeWidth: 1,
      radius: 24,
      shadow: "soft",
    }),
  });

  elList.push({
    id: `ftr_logo_${suffix}`,
    kind: "smart",
    name: "Footer Crest Logo",
    groupId: FOOTER_GROUP_ID,
    x: cardX + 18,
    y: cardY + 20,
    w: 34,
    h: 34,
    rotation: 0,
    opacity: 1,
    z: 2,
    locked: false,
    hidden: ftrHidden,
    props: sanitizeElementProps("smart", {
      type: "festival-badge",
      team: "crest",
      link: { href: "/" },
    }),
  });

  elList.push({
    id: `ftr_title_${suffix}`,
    kind: "text",
    name: "Footer Brand Title",
    groupId: FOOTER_GROUP_ID,
    x: cardX + 60,
    y: cardY + 18,
    w: 220,
    h: 22,
    rotation: 0,
    opacity: 1,
    z: 3,
    locked: false,
    hidden: ftrHidden,
    props: sanitizeElementProps("text", {
      text: titleItem?.label || "ALIF 2K26",
      fontSize: 16,
      fontWeight: "900",
      color: titleItem?.color || "#0038FF",
      align: "left",
      link: { href: "/" },
    }),
  });

  elList.push({
    id: `ftr_badge_${suffix}`,
    kind: "text",
    name: "Footer Subtitle",
    groupId: FOOTER_GROUP_ID,
    x: cardX + 60,
    y: cardY + 39,
    w: 240,
    h: 14,
    rotation: 0,
    opacity: 1,
    z: 4,
    locked: false,
    hidden: ftrHidden,
    props: sanitizeElementProps("text", {
      text: badgeItem?.label || "OFFICIAL FESTIVAL PORTAL",
      fontSize: 9,
      fontWeight: "800",
      color: badgeItem?.color || "#E6007E",
      align: "left",
      uppercase: true,
    }),
  });

  elList.push({
    id: `ftr_desc_${suffix}`,
    kind: "text",
    name: "Footer Description",
    groupId: FOOTER_GROUP_ID,
    x: cardX + 18,
    y: cardY + 64,
    w: cardW - 36,
    h: 44,
    rotation: 0,
    opacity: 1,
    z: 5,
    locked: false,
    hidden: ftrHidden,
    props: sanitizeElementProps("text", {
      text:
        descItem?.label ||
        "Celebrating creativity, literature, and artistic brilliance across campus stages.",
      fontSize: 12,
      fontWeight: "500",
      color: "#475569",
      align: "left",
      lineHeight: 1.4,
    }),
  });

  elList.push({
    id: `ftr_explore_hdr_${suffix}`,
    kind: "text",
    name: "Explore Platform Header",
    groupId: FOOTER_GROUP_ID,
    x: cardX + 18,
    y: cardY + 120,
    w: 200,
    h: 18,
    rotation: 0,
    opacity: 1,
    z: 6,
    locked: false,
    hidden: ftrHidden,
    props: sanitizeElementProps("text", {
      text: "EXPLORE PLATFORM",
      fontSize: 10.5,
      fontWeight: "900",
      color: "#0038FF",
      align: "left",
      uppercase: true,
    }),
  });

  linkItems.forEach((lnk, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    elList.push({
      id: `ftr_lnk_${lnk.id}_${suffix}`,
      kind: "text",
      name: `Footer ${lnk.label}`,
      groupId: FOOTER_GROUP_ID,
      x: cardX + 18 + col * 165,
      y: cardY + 144 + row * 28,
      w: 150,
      h: 22,
      rotation: 0,
      opacity: 1,
      z: 7 + idx,
      locked: false,
      hidden: ftrHidden,
      props: sanitizeElementProps("text", {
        text: lnk.label,
        fontSize: 12.5,
        fontWeight: "700",
        color: "#1E293B",
        align: "left",
        link: { href: lnk.href },
      }),
    });
  });

  elList.push({
    id: `ftr_contact_hdr_${suffix}`,
    kind: "text",
    name: "Contact Header",
    groupId: FOOTER_GROUP_ID,
    x: cardX + 18,
    y: cardY + 266,
    w: 200,
    h: 18,
    rotation: 0,
    opacity: 1,
    z: 15,
    locked: false,
    hidden: ftrHidden,
    props: sanitizeElementProps("text", {
      text: "CAMPUS & CONTACT",
      fontSize: 10.5,
      fontWeight: "900",
      color: "#E6007E",
      align: "left",
      uppercase: true,
    }),
  });

  elList.push({
    id: `ftr_addr_${suffix}`,
    kind: "text",
    name: "Campus Address",
    groupId: FOOTER_GROUP_ID,
    x: cardX + 18,
    y: cardY + 288,
    w: cardW - 36,
    h: 22,
    rotation: 0,
    opacity: 1,
    z: 16,
    locked: false,
    hidden: ftrHidden,
    props: sanitizeElementProps("text", {
      text: addrItem?.label || "Manhaj Eduthopia Campus, Main Grounds",
      fontSize: 12,
      fontWeight: "600",
      color: "#334155",
      align: "left",
      link: { href: addrItem?.href || "https://maps.google.com/?q=Manhaj+Campus", newTab: true },
    }),
  });

  elList.push({
    id: `ftr_call_btn_${suffix}`,
    kind: "smart",
    name: "Call Contact Button",
    groupId: FOOTER_GROUP_ID,
    x: cardX + 18,
    y: cardY + 320,
    w: 98,
    h: 36,
    rotation: 0,
    opacity: 1,
    z: 17,
    locked: false,
    hidden: ftrHidden,
    proStyle: makeButtonIconStyle("phone", "#0038FF", 12),
    props: sanitizeElementProps("smart", {
      type: "cta-button",
      label: "Call",
      href: phoneItem?.href || "tel:+910000000000",
      variant: "outline",
      borderColor: "#0038FF",
      fillColor: "#FFFFFF",
      textColor: "#0038FF",
      fontSize: 11.5,
      fontWeight: "800",
      radius: 12,
    }),
  });

  elList.push({
    id: `ftr_email_btn_${suffix}`,
    kind: "smart",
    name: "Email Contact Button",
    groupId: FOOTER_GROUP_ID,
    x: cardX + 124,
    y: cardY + 320,
    w: 102,
    h: 36,
    rotation: 0,
    opacity: 1,
    z: 18,
    locked: false,
    hidden: ftrHidden,
    proStyle: makeButtonIconStyle("mail", "#E6007E", 12),
    props: sanitizeElementProps("smart", {
      type: "cta-button",
      label: "Email",
      href: emailItem?.href || "mailto:fest@manhaj.edu",
      variant: "outline",
      borderColor: "#E6007E",
      fillColor: "#FFFFFF",
      textColor: "#E6007E",
      fontSize: 11.5,
      fontWeight: "800",
      radius: 12,
    }),
  });

  elList.push({
    id: `ftr_wa_btn_${suffix}`,
    kind: "smart",
    name: "WhatsApp Contact Button",
    groupId: FOOTER_GROUP_ID,
    x: cardX + 234,
    y: cardY + 320,
    w: 112,
    h: 36,
    rotation: 0,
    opacity: 1,
    z: 19,
    locked: false,
    hidden: ftrHidden,
    proStyle: makeButtonIconStyle("message-circle", "#00A878", 12),
    props: sanitizeElementProps("smart", {
      type: "cta-button",
      label: "Chat",
      href: "https://wa.me/910000000000",
      variant: "outline",
      borderColor: "#00A878",
      fillColor: "#FFFFFF",
      textColor: "#00A878",
      fontSize: 11.5,
      fontWeight: "800",
      radius: 12,
    }),
  });

  elList.push({
    id: `ftr_div_${suffix}`,
    kind: "shape",
    name: "Footer Divider",
    groupId: FOOTER_GROUP_ID,
    x: cardX + 18,
    y: cardY + 374,
    w: cardW - 36,
    h: 2,
    rotation: 0,
    opacity: 0.7,
    z: 20,
    locked: false,
    hidden: ftrHidden,
    props: sanitizeElementProps("shape", {
      shape: "rect",
      fill: "#CBD5E1",
      radius: 2,
    }),
  });

  elList.push({
    id: `ftr_copy_${suffix}`,
    kind: "text",
    name: "Copyright Text",
    groupId: FOOTER_GROUP_ID,
    x: cardX + 18,
    y: cardY + 390,
    w: cardW - 36,
    h: 30,
    rotation: 0,
    opacity: 1,
    z: 21,
    locked: false,
    hidden: ftrHidden,
    props: sanitizeElementProps("text", {
      text: copyItem?.label || "© 2026 ALIF 2K26 — Manhaj Art Fiesta",
      fontSize: 11.5,
      fontWeight: "600",
      color: "#64748B",
      align: "center",
    }),
  });

  elList.push({
    id: `ftr_top_btn_${suffix}`,
    kind: "smart",
    name: "Back to Top Button",
    groupId: FOOTER_GROUP_ID,
    x: Math.round(width / 2 - 75),
    y: cardY + 430,
    w: 150,
    h: 38,
    rotation: 0,
    opacity: 1,
    z: 22,
    locked: false,
    hidden: ftrHidden,
    proStyle: makeButtonIconStyle("arrow-up", "#0038FF", 13),
    props: sanitizeElementProps("smart", {
      type: "cta-button",
      label: "Back to Top",
      href: "#top",
      variant: "outline",
      borderColor: "#0038FF",
      fillColor: "#FFFFFF",
      textColor: "#0038FF",
      fontSize: 12,
      fontWeight: "800",
      radius: 14,
    }),
  });

  return {
    elements: elList.map((el) => withSyncedPct(el, width, artboardHeight)),
    height: cardH,
  };
}

/** Builds a dedicated bottom Footer artboard section containing "Footer Group". */
export function buildFooterSection(footerCfg?: ChromeBarConfig): SiteSection {
  const mobH = 540;
  const deskH = 390;
  const mob = buildFooterGroupElements(390, 20, footerCfg, mobH);
  const desk = buildFooterGroupElements(1280, 20, footerCfg, deskH);
  return {
    id: "footer",
    name: "Footer",
    visible: true,
    kind: "artboard",
    artboards: {
      mobile: {
        width: 390,
        height: mobH,
        background: { color: "transparent" },
        groups: { [FOOTER_GROUP_ID]: { name: "Footer Group", collapsed: true } },
        elements: mob.elements,
      },
      desktop: {
        width: 1280,
        height: deskH,
        background: { color: "transparent" },
        groups: { [FOOTER_GROUP_ID]: { name: "Footer Group", collapsed: true } },
        elements: desk.elements,
      },
    },
  };
}

function injectNavbarIntoArtboard(
  ab: Artboard,
  navbarCfg?: ChromeBarConfig
): Artboard {
  if (
    ab.groups?.[NAVBAR_GROUP_ID] ||
    ab.elements.some((e) => e.groupId === NAVBAR_GROUP_ID || e.id.startsWith("nav_"))
  ) {
    return ab;
  }

  const minTopY = ab.width >= 768 ? 96 : 114;
  const currentMinY =
    ab.elements.length > 0 ? Math.min(...ab.elements.map((e) => e.y)) : minTopY;
  const shiftY = currentMinY < minTopY ? minTopY - currentMinY : 0;
  const nextH = Math.max(ab.height, ab.height + shiftY);

  const shiftedElements = ab.elements.map((el) => {
    const moved = shiftY > 0 ? { ...el, y: Math.round(el.y + shiftY) } : el;
    return withSyncedPct(moved, ab.width, nextH);
  });

  const navEls = buildNavbarGroupElements(ab.width, navbarCfg, nextH);

  return {
    ...ab,
    height: nextH,
    groups: {
      ...(ab.groups ?? {}),
      [NAVBAR_GROUP_ID]: { name: "Navbar Group", collapsed: true },
    },
    elements: [...shiftedElements, ...navEls],
  };
}

function injectFooterIntoArtboard(
  ab: Artboard,
  footerCfg?: ChromeBarConfig
): Artboard {
  if (
    ab.groups?.[FOOTER_GROUP_ID] ||
    ab.elements.some((e) => e.groupId === FOOTER_GROUP_ID || e.id.startsWith("ftr_"))
  ) {
    return ab;
  }

  const currentMaxBottom =
    ab.elements.length > 0
      ? Math.max(...ab.elements.map((e) => e.y + e.h))
      : 0;
  const startY = Math.max(currentMaxBottom + 24, ab.height);
  const ftr = buildFooterGroupElements(ab.width, startY, footerCfg, startY + 540);
  const nextH = Math.max(ab.height, startY + ftr.height + 28);

  return {
    ...ab,
    height: nextH,
    groups: {
      ...(ab.groups ?? {}),
      [FOOTER_GROUP_ID]: { name: "Footer Group", collapsed: true },
    },
    elements: [
      ...ab.elements.map((el) => withSyncedPct(el, ab.width, nextH)),
      ...ftr.elements.map((el) => withSyncedPct(el, ab.width, nextH)),
    ],
  };
}

/**
 * Ensures any legacy or freshly created SiteDocument integrates Navbar Group (at top)
 * and Footer Group (at bottom) directly inside the page canvas rather than external chrome bars.
 */
export function ensureDocumentChromeGroups(
  doc: SiteDocument,
  slug: string,
  homeData?: HomeDataContextValue
): SiteDocument {
  if (doc.chromeMigrated === true) return doc;

  const chrome = resolveChromeConfig(doc);
  let sections = [...doc.sections];
  const hasNav = hasCanvasChromeGroup(doc, "navbar");
  const hasFtr = hasCanvasChromeGroup(doc, "footer");

  // 1) Ensure top section is an artboard containing Navbar Group
  if (!hasNav && sections.length > 0) {
    let firstSec = sections[0];
    if (firstSec.kind === "builtin") {
      firstSec = convertBuiltinSection(firstSec, homeData ?? FALLBACK_HOME_DATA);
    }
    if (firstSec.kind === "artboard" && firstSec.artboards) {
      sections[0] = {
        ...firstSec,
        artboards: {
          mobile: injectNavbarIntoArtboard(firstSec.artboards.mobile, chrome.navbar),
          ...(firstSec.artboards.desktop
            ? {
                desktop: injectNavbarIntoArtboard(
                  firstSec.artboards.desktop,
                  chrome.navbar
                ),
              }
            : {}),
        },
      };
    }
  }

  // 2) Ensure Footer Group is at the bottom of the main canvas
  if (!hasFtr) {
    const isSingleCustomPage =
      sections.length === 1 &&
      sections[0].kind === "artboard" &&
      Boolean(sections[0].artboards) &&
      !BUILTIN_SUBPAGE_SLUGS.has(slug);

    if (isSingleCustomPage && sections[0].artboards) {
      const onlySec = sections[0];
      const abs = onlySec.artboards!;
      sections[0] = {
        ...onlySec,
        artboards: {
          mobile: injectFooterIntoArtboard(abs.mobile, chrome.footer),
          ...(abs.desktop
            ? { desktop: injectFooterIntoArtboard(abs.desktop, chrome.footer) }
            : {}),
        },
      };
    } else {
      sections = [...sections, buildFooterSection(chrome.footer)];
    }
  }

  return {
    ...doc,
    chromeMigrated: true,
    sections,
  };
}
