import {
  FOOTER_GROUP_ID,
  NAVBAR_GROUP_ID,
} from "@/lib/siteEditor/chromeGroups";
import { makeDefaultProStyle } from "@/lib/siteEditor/elementIcons";
import type {
  Artboard,
  SiteDocument,
  SiteElement,
  SiteSection,
} from "@/lib/siteEditor/types";
import { sanitizeElementProps } from "@/lib/siteEditor/validate";

export type NavbarPresetId =
  | "raised-tab"
  | "curved-arch"
  | "metallic-search"
  | "minimal-pill"
  | "mega-sidebar"
  | "ribbon-arrow";

export type FooterPresetId =
  | "world-map-corporate"
  | "clean-minimal"
  | "royal-executive";

export interface NavbarPresetMeta {
  id: NavbarPresetId;
  title: string;
  subtitle: string;
  accent: string;
}

export interface FooterPresetMeta {
  id: FooterPresetId;
  title: string;
  subtitle: string;
  accent: string;
}

export interface NavbarCustomOptions {
  brandName?: string;
  accentColor?: string;
  activeTabIndex?: number; // 0..3
  showSubmenu?: boolean;
  tabs?: Array<{ label: string; href: string }>;
  submenus?: Array<{ label: string; href: string }>;
  searchPlaceholder?: string;
  featuredTitle?: string;
  featuredDesc?: string;
}

export interface FooterCustomOptions {
  brandLeft?: string;
  brandRight?: string;
  description?: string;
  hqAddress?: string;
  phone?: string;
  email?: string;
  copyrightText?: string;
  accentColor?: string;
  showWorldMap?: boolean;
  showBadges?: boolean;
  showCompliance?: boolean;
}

export const NAVBAR_PRESETS_META: NavbarPresetMeta[] = [
  {
    id: "raised-tab",
    title: "Raised Tab + Pill Submenu",
    subtitle: "Royal blue bar, raised white folder tab with blue dot & pill submenus",
    accent: "#1D4ED8",
  },
  {
    id: "curved-arch",
    title: "Curved Arch Tabs + Strip",
    subtitle: "Soft curved arch tabs inside blue header + dark-blue underlined submenus",
    accent: "#2563EB",
  },
  {
    id: "metallic-search",
    title: "Metallic Tabs + Search Bar",
    subtitle: "Silver glossy tabs with blue active pill, live search box & submenu strip",
    accent: "#1D4ED8",
  },
  {
    id: "minimal-pill",
    title: "Minimal White + Dark Pill",
    subtitle: "Clean white bar with blue accent line, navy links & floating submenu bar",
    accent: "#0F296B",
  },
  {
    id: "mega-sidebar",
    title: "Vertical Mega-Menu Card",
    subtitle: "Split blue navigation column with pointer arrow + featured event panel",
    accent: "#1D4ED8",
  },
  {
    id: "ribbon-arrow",
    title: "Segmented Ribbon + Pointer",
    subtitle: "Metallic segmented ribbon tabs with centered downward active notch",
    accent: "#1D4ED8",
  },
];

export const FOOTER_PRESETS_META: FooterPresetMeta[] = [
  {
    id: "world-map-corporate",
    title: "Corporate World-Map & Trust Badges",
    subtitle: "Dotted world map watermark, 3-column links/HQ grid, 6 socials, 7 badges & DMCA bar",
    accent: "#1D4ED8",
  },
  {
    id: "clean-minimal",
    title: "Clean Minimal Corporate",
    subtitle: "Lightweight off-white footer with wordmark, 4 quick links & legal strip",
    accent: "#0F172A",
  },
  {
    id: "royal-executive",
    title: "Royal Blue Executive Banner",
    subtitle: "Bold navy-blue gradient footer with white typography & campus CTA pill",
    accent: "#1D4ED8",
  },
];

function withPct(el: SiteElement, aw: number, ah: number): SiteElement {
  const safeW = Math.max(1, aw);
  const safeH = Math.max(1, ah);
  return {
    ...el,
    pct: {
      x: Math.round((el.x / safeW) * 1000) / 10,
      y: Math.round((el.y / safeH) * 1000) / 10,
      w: Math.round((el.w / safeW) * 1000) / 10,
      h: Math.round((el.h / safeH) * 1000) / 10,
    },
    aspectRatio:
      el.aspectRatio ?? Math.round((el.w / Math.max(1, el.h)) * 1000) / 1000,
  };
}

function mkShape(
  id: string,
  name: string,
  groupId: string,
  x: number,
  y: number,
  w: number,
  h: number,
  z: number,
  fill: string,
  radius = 12,
  stroke?: string,
  strokeWidth = 0
): SiteElement {
  return {
    id,
    kind: "shape",
    groupId,
    name,
    x,
    y,
    w,
    h,
    rotation: 0,
    opacity: 1,
    z,
    locked: false,
    hidden: false,
    props: sanitizeElementProps("shape", {
      shape: "rect",
      fill,
      radius,
      stroke: stroke ?? "transparent",
      strokeWidth,
    }),
  };
}

function mkText(
  id: string,
  name: string,
  groupId: string,
  x: number,
  y: number,
  w: number,
  h: number,
  z: number,
  text: string,
  fontSize: number,
  color: string,
  fontWeight = "700",
  align: "left" | "center" | "right" = "left",
  href?: string
): SiteElement {
  return {
    id,
    kind: "text",
    groupId,
    name,
    x,
    y,
    w,
    h,
    rotation: 0,
    opacity: 1,
    z,
    locked: false,
    hidden: false,
    props: sanitizeElementProps("text", {
      text,
      fontSize,
      fontWeight,
      color,
      align,
      lineHeight: 1.35,
      ...(href ? { link: { href } } : {}),
    }),
  };
}

function mkSmart(
  id: string,
  name: string,
  groupId: string,
  x: number,
  y: number,
  w: number,
  h: number,
  z: number,
  props: Record<string, unknown>,
  proStyle?: ReturnType<typeof makeDefaultProStyle>
): SiteElement {
  return {
    id,
    kind: "smart",
    groupId,
    name,
    x,
    y,
    w,
    h,
    rotation: 0,
    opacity: 1,
    z,
    locked: false,
    hidden: false,
    ...(proStyle ? { proStyle } : {}),
    props: sanitizeElementProps("smart", props),
  };
}

const DEFAULT_TABS = [
  { label: "Company", href: "/" },
  { label: "Menu 01", href: "/programs" },
  { label: "Menu 02", href: "/results" },
  { label: "Menu 03", href: "/schedule" },
];

const DEFAULT_SUBS = [
  { label: "submenu01", href: "/programs" },
  { label: "submenu02", href: "/results" },
  { label: "submenu03", href: "/leaderboard" },
  { label: "submenu04", href: "/schedule" },
  { label: "submenu05", href: "/gallery" },
];

export function buildNavbarPresetElements(
  presetId: NavbarPresetId,
  canvasWidth: number,
  artboardHeight: number,
  opts: NavbarCustomOptions = {}
): { elements: SiteElement[]; requiredBottomY: number } {
  const isD = canvasWidth >= 768;
  const sfx = isD ? "d" : "m";
  const accent = opts.accentColor || "#1D4ED8";
  const darkNavy = "#0F296B";
  const tabs = opts.tabs?.length
    ? opts.tabs
    : [
        { label: opts.brandName || "Company", href: "/" },
        ...DEFAULT_TABS.slice(1),
      ];
  const subs = opts.submenus?.length ? opts.submenus : DEFAULT_SUBS;
  const showSubmenu = opts.showSubmenu !== false;
  const padX = isD ? 40 : 12;
  const barW = canvasWidth - padX * 2;
  const activeIdx =
    typeof opts.activeTabIndex === "number"
      ? Math.max(0, Math.min(tabs.length - 1, opts.activeTabIndex))
      : presetId === "raised-tab" || presetId === "ribbon-arrow" || presetId === "mega-sidebar"
      ? 1
      : presetId === "metallic-search"
      ? 2
      : presetId === "minimal-pill"
      ? 3
      : 0;

  const mobileMenuPayload = tabs.map((t, idx) => ({
    label: t.label,
    href: t.href,
    sublabels: idx === activeIdx && showSubmenu ? subs.map((s) => s.label) : undefined,
  }));

  const els: SiteElement[] = [];

  if (presetId === "raised-tab") {
    const topY = 14;
    const barH = isD ? 54 : 50;
    const subY = topY + barH - 6;
    const subH = isD ? 40 : 38;
    els.push(
      mkShape(`nav_bg_${sfx}`, "Navbar Main Bar", NAVBAR_GROUP_ID, padX, topY, barW, barH, 10, `linear-gradient(180deg, #2563EB 0%, ${accent} 100%)`, 12)
    );
    const slotCount = isD ? tabs.length : 3;
    const availTabW = isD ? barW - 24 : barW - 62;
    const tabW = Math.floor(availTabW / slotCount);
    tabs.slice(0, slotCount).forEach((t, i) => {
      const isAct = i === Math.min(activeIdx, slotCount - 1);
      const tx = padX + 10 + i * tabW;
      if (!isAct && i > 0) {
        els.push(
          mkShape(`nav_sep_${i}_${sfx}`, "Separator", NAVBAR_GROUP_ID, tx - 1, topY + 13, 1, barH - 26, 11, "rgba(255,255,255,0.28)", 1)
        );
      }
      els.push(
        mkSmart(`nav_tab_${i}_${sfx}`, `Nav Tab ${t.label}`, NAVBAR_GROUP_ID, tx + 2, isAct ? topY - 4 : topY + 5, tabW - 4, isAct ? barH + 2 : barH - 10, isAct ? 14 : 12, {
          type: "nav-pointer-tab",
          navVariant: isAct ? "folder-raised" : "underline-tab",
          active: isAct,
          showDot: isAct,
          label: t.label,
          href: t.href,
          fillColor: isAct ? "#FFFFFF" : "transparent",
          textColor: isAct ? accent : "#FFFFFF",
          color: accent,
          fontSize: isD ? 13 : 11,
          radius: 11,
        })
      );
    });
    if (!isD) {
      els.push(
        mkSmart(`nav_mob_${sfx}`, "Mobile Drawer Toggle", NAVBAR_GROUP_ID, padX + barW - 44, topY + 9, 34, 32, 16, {
          type: "nav-mobile-toggle",
          fillColor: "#FFFFFF",
          textColor: accent,
          radius: 9,
          menuItems: mobileMenuPayload,
        })
      );
    }
    if (showSubmenu) {
      els.push(
        mkShape(`nav_sub_bg_${sfx}`, "Submenu Pill Bar", NAVBAR_GROUP_ID, padX + (isD ? 18 : 6), subY, barW - (isD ? 36 : 12), subH, 15, "#FFFFFF", 999, "#CBD5E1", 1)
      );
      const subCount = isD ? subs.length : 3;
      const subTotalW = barW - (isD ? 68 : 28);
      const subItemW = Math.floor(subTotalW / subCount);
      subs.slice(0, subCount).forEach((sb, idx) => {
        const sx = padX + (isD ? 34 : 14) + idx * subItemW;
        const isAct = idx === 0;
        els.push(
          mkSmart(`nav_sub_${idx}_${sfx}`, `Submenu ${sb.label}`, NAVBAR_GROUP_ID, sx + 2, subY + 5, subItemW - 4, subH - 10, 16, {
            type: "nav-pointer-tab",
            navVariant: "dark-pill",
            active: isAct,
            showDot: false,
            label: sb.label,
            href: sb.href,
            fillColor: isAct ? accent : "transparent",
            textColor: isAct ? "#FFFFFF" : "#334155",
            fontSize: isD ? 12 : 10,
            radius: 999,
          })
        );
      });
    }
    const bottom = showSubmenu ? subY + subH + 12 : topY + barH + 12;
    return { elements: els.map((e) => withPct(e, canvasWidth, artboardHeight)), requiredBottomY: bottom };
  }

  if (presetId === "curved-arch") {
    const topY = 10;
    const barH = isD ? 56 : 52;
    const subY = topY + barH - 4;
    const subH = isD ? 38 : 34;
    els.push(
      mkShape(`nav_bg_${sfx}`, "Curved Arch Header", NAVBAR_GROUP_ID, padX, topY, barW, barH, 10, `linear-gradient(90deg, ${accent} 0%, #3B82F6 100%)`, 12)
    );
    const slotCount = isD ? tabs.length : 3;
    const availW = isD ? barW - 36 : barW - 64;
    const tabW = Math.floor(availW / slotCount);
    tabs.slice(0, slotCount).forEach((t, i) => {
      const isAct = i === Math.min(activeIdx, slotCount - 1);
      els.push(
        mkSmart(`nav_tab_${i}_${sfx}`, `Arch Tab ${t.label}`, NAVBAR_GROUP_ID, padX + 12 + i * tabW, topY + 8, tabW - 6, barH - 8, isAct ? 14 : 12, {
          type: "nav-pointer-tab",
          navVariant: "curved-arch",
          active: isAct,
          showDot: isAct,
          label: t.label,
          href: t.href,
          fillColor: isAct ? "#FFFFFF" : "rgba(255,255,255,0.22)",
          textColor: isAct ? accent : "#FFFFFF",
          color: accent,
          fontSize: isD ? 13 : 11,
        })
      );
    });
    if (!isD) {
      els.push(
        mkSmart(`nav_mob_${sfx}`, "Mobile Menu Toggle", NAVBAR_GROUP_ID, padX + barW - 44, topY + 10, 34, 32, 16, {
          type: "nav-mobile-toggle",
          fillColor: "#FFFFFF",
          textColor: accent,
          radius: 10,
          menuItems: mobileMenuPayload,
        })
      );
    }
    if (showSubmenu) {
      els.push(
        mkShape(`nav_sub_bg_${sfx}`, "Dark Blue Submenu Pill", NAVBAR_GROUP_ID, padX + (isD ? 16 : 6), subY, barW - (isD ? 32 : 12), subH, 15, darkNavy, 999)
      );
      const subCount = isD ? subs.length : 3;
      const subW = Math.floor((barW - (isD ? 72 : 30)) / subCount);
      subs.slice(0, subCount).forEach((sb, idx) => {
        const isAct = idx === 0;
        els.push(
          mkSmart(`nav_sub_${idx}_${sfx}`, `Submenu ${sb.label}`, NAVBAR_GROUP_ID, padX + (isD ? 36 : 14) + idx * subW, subY + 4, subW - 4, subH - 8, 16, {
            type: "nav-pointer-tab",
            navVariant: "underline-tab",
            active: isAct,
            label: sb.label,
            href: sb.href,
            textColor: isAct ? "#FFFFFF" : "#CBD5E1",
            fontSize: isD ? 12 : 10,
          })
        );
      });
    }
    const bottom = showSubmenu ? subY + subH + 12 : topY + barH + 12;
    return { elements: els.map((e) => withPct(e, canvasWidth, artboardHeight)), requiredBottomY: bottom };
  }

  if (presetId === "metallic-search") {
    const topY = 12;
    const barH = isD ? 54 : 50;
    const subY = topY + barH + 4;
    const subH = isD ? 38 : 34;
    els.push(
      mkShape(`nav_bg_${sfx}`, "Metallic Bar Shell", NAVBAR_GROUP_ID, padX, topY, barW, barH, 10, "linear-gradient(180deg, #FFFFFF 0%, #E2E8F0 100%)", 12, "#CBD5E1", 1)
    );
    const searchW = isD ? 260 : 122;
    const tabsAreaW = barW - searchW - (isD ? 44 : 58);
    const slotCount = isD ? tabs.length : 2;
    const tabW = Math.floor(tabsAreaW / slotCount);
    tabs.slice(0, slotCount).forEach((t, i) => {
      const isAct = i === Math.min(activeIdx, slotCount - 1);
      els.push(
        mkSmart(`nav_tab_${i}_${sfx}`, `Metallic Tab ${t.label}`, NAVBAR_GROUP_ID, padX + 10 + i * tabW, topY + 8, tabW - 8, barH - 16, 12, {
          type: "nav-pointer-tab",
          navVariant: "metallic",
          active: isAct,
          label: t.label,
          href: t.href,
          fillColor: isAct ? accent : "#E2E8F0",
          textColor: isAct ? "#FFFFFF" : "#1E293B",
          fontSize: isD ? 13 : 11,
          radius: 10,
        })
      );
    });
    els.push(
      mkSmart(`nav_search_${sfx}`, "Search Bar", NAVBAR_GROUP_ID, padX + barW - searchW - (isD ? 12 : 48), topY + 9, searchW, barH - 18, 14, {
        type: "nav-search",
        label: opts.searchPlaceholder || "Search...",
        href: "/candidate-search",
        fillColor: "#FFFFFF",
        borderColor: "#CBD5E1",
        textColor: "#0F172A",
        color: accent,
        radius: 999,
      })
    );
    if (!isD) {
      els.push(
        mkSmart(`nav_mob_${sfx}`, "Mobile Menu", NAVBAR_GROUP_ID, padX + barW - 42, topY + 9, 32, 32, 16, {
          type: "nav-mobile-toggle",
          fillColor: accent,
          textColor: "#FFFFFF",
          radius: 9,
          menuItems: mobileMenuPayload,
        })
      );
    }
    if (showSubmenu) {
      els.push(
        mkShape(`nav_sub_bg_${sfx}`, "Royal Blue Submenu Strip", NAVBAR_GROUP_ID, padX + (isD ? 20 : 6), subY, barW - (isD ? 40 : 12), subH, 14, accent, 10)
      );
      const subCount = isD ? subs.length : 3;
      const subW = Math.floor((barW - (isD ? 72 : 28)) / subCount);
      subs.slice(0, subCount).forEach((sb, idx) => {
        const isAct = idx === 0;
        els.push(
          mkSmart(`nav_sub_${idx}_${sfx}`, `Submenu ${sb.label}`, NAVBAR_GROUP_ID, padX + (isD ? 34 : 14) + idx * subW, subY + 5, subW - 4, subH - 10, 15, {
            type: "nav-pointer-tab",
            navVariant: "dark-pill",
            active: isAct,
            label: sb.label,
            href: sb.href,
            fillColor: isAct ? "#FFFFFF" : "transparent",
            textColor: isAct ? accent : "#EFF6FF",
            fontSize: isD ? 12 : 10,
            radius: 999,
          })
        );
      });
    }
    const bottom = showSubmenu ? subY + subH + 12 : topY + barH + 12;
    return { elements: els.map((e) => withPct(e, canvasWidth, artboardHeight)), requiredBottomY: bottom };
  }

  if (presetId === "minimal-pill") {
    const topY = 12;
    const barH = isD ? 52 : 48;
    const subY = topY + barH + 6;
    const subH = isD ? 36 : 34;
    els.push(
      mkShape(`nav_bg_${sfx}`, "Clean White Bar", NAVBAR_GROUP_ID, padX, topY, barW, barH, 10, "#FFFFFF", 10, "#E2E8F0", 1),
      mkShape(`nav_accent_line_${sfx}`, "Bottom Blue Accent Border", NAVBAR_GROUP_ID, padX, topY + barH - 3, barW, 3, 11, accent, 2)
    );
    const slotCount = isD ? tabs.length : 3;
    const availW = isD ? barW - 32 : barW - 58;
    const tabW = Math.floor(availW / slotCount);
    tabs.slice(0, slotCount).forEach((t, i) => {
      const isAct = i === Math.min(activeIdx, slotCount - 1);
      els.push(
        mkSmart(`nav_tab_${i}_${sfx}`, `Nav Pill ${t.label}`, NAVBAR_GROUP_ID, padX + 12 + i * tabW, topY + 8, tabW - 8, barH - 18, 12, {
          type: "nav-pointer-tab",
          navVariant: "dark-pill",
          active: isAct,
          label: t.label,
          href: t.href,
          fillColor: isAct ? darkNavy : "transparent",
          textColor: isAct ? "#FFFFFF" : darkNavy,
          fontSize: isD ? 13 : 11,
          radius: 999,
        })
      );
    });
    if (!isD) {
      els.push(
        mkSmart(`nav_mob_${sfx}`, "Mobile Toggle", NAVBAR_GROUP_ID, padX + barW - 42, topY + 8, 32, 30, 15, {
          type: "nav-mobile-toggle",
          fillColor: darkNavy,
          textColor: "#FFFFFF",
          radius: 9,
          menuItems: mobileMenuPayload,
        })
      );
    }
    if (showSubmenu) {
      const floatW = isD ? Math.round(barW * 0.78) : barW - 16;
      const floatX = Math.round(canvasWidth / 2 - floatW / 2);
      els.push(
        mkShape(`nav_sub_bg_${sfx}`, "Floating Submenu Pill", NAVBAR_GROUP_ID, floatX, subY, floatW, subH, 13, accent, 999)
      );
      const subCount = isD ? subs.length : 3;
      const subW = Math.floor((floatW - 24) / subCount);
      subs.slice(0, subCount).forEach((sb, idx) => {
        const isAct = idx === 1;
        els.push(
          mkSmart(`nav_sub_${idx}_${sfx}`, `Submenu ${sb.label}`, NAVBAR_GROUP_ID, floatX + 12 + idx * subW, subY + 4, subW - 4, subH - 8, 14, {
            type: "nav-pointer-tab",
            navVariant: "dark-pill",
            active: isAct,
            label: sb.label,
            href: sb.href,
            fillColor: isAct ? darkNavy : "transparent",
            textColor: "#FFFFFF",
            fontSize: isD ? 11.5 : 10,
            radius: 999,
          })
        );
      });
    }
    const bottom = showSubmenu ? subY + subH + 12 : topY + barH + 12;
    return { elements: els.map((e) => withPct(e, canvasWidth, artboardHeight)), requiredBottomY: bottom };
  }

  if (presetId === "mega-sidebar") {
    const topY = 12;
    const cardW = isD ? Math.min(760, barW) : barW;
    const cardX = Math.round(canvasWidth / 2 - cardW / 2);
    const cardH = isD ? 228 : 318;
    els.push(
      mkShape(`nav_mega_card_${sfx}`, "Mega-Menu Card", NAVBAR_GROUP_ID, cardX, topY, cardW, cardH, 10, "#FFFFFF", 16, "#CBD5E1", 1)
    );
    const leftW = isD ? 236 : cardW - 24;
    const megaRows = tabs.slice(0, 4);
    megaRows.forEach((t, idx) => {
      const isAct = idx === Math.min(activeIdx, megaRows.length - 1);
      els.push(
        mkSmart(`nav_tab_${idx}_${sfx}`, `Sidebar Link ${t.label}`, NAVBAR_GROUP_ID, cardX + 12, topY + 12 + idx * 38, leftW, 34, 12, {
          type: "nav-pointer-tab",
          navVariant: "sidebar-row",
          active: isAct,
          pointer: isAct ? "right" : "none",
          label: t.label,
          href: t.href,
          fillColor: isAct ? darkNavy : accent,
          textColor: "#FFFFFF",
          fontSize: 12.5,
          radius: 8,
        })
      );
    });
    els.push(
      mkSmart(`nav_about_btn_${sfx}`, "About Company Button", NAVBAR_GROUP_ID, cardX + 12, topY + 12 + megaRows.length * 38 + 4, leftW, 36, 13, {
        type: "cta-button",
        label: opts.brandName ? `About ${opts.brandName}` : "About Company",
        href: "/about",
        variant: "outline",
        borderColor: accent,
        fillColor: "#FFFFFF",
        textColor: accent,
        fontSize: 12,
        fontWeight: "800",
        radius: 10,
      })
    );
    const rightX = isD ? cardX + leftW + 30 : cardX + 14;
    const rightY = isD ? topY + 20 : topY + 210;
    const rightW = isD ? cardW - leftW - 48 : cardW - 28;
    els.push(
      mkShape(`nav_mega_panel_${sfx}`, "Featured Content Panel", NAVBAR_GROUP_ID, rightX - 6, rightY - 6, rightW + 6, isD ? cardH - 28 : 96, 11, "#F8FAFC", 12, "#E2E8F0", 1),
      mkText(`nav_mega_title_${sfx}`, "Featured Heading", NAVBAR_GROUP_ID, rightX + 8, rightY + 6, rightW - 14, 28, 12, opts.featuredTitle || "Special event", isD ? 18 : 15, darkNavy, "900", "left"),
      mkText(`nav_mega_desc_${sfx}`, "Featured Description", NAVBAR_GROUP_ID, rightX + 8, rightY + 36, rightW - 14, 58, 12, opts.featuredDesc || "Highlights, live stages, awards & featured festival showcases updated in real time.", isD ? 12.5 : 11, "#475569", "500", "left")
    );
    return { elements: els.map((e) => withPct(e, canvasWidth, artboardHeight)), requiredBottomY: topY + cardH + 14 };
  }

  // Preset 6: Segmented Ribbon Tab Bar with Pointer Arrow
  const topY = 14;
  const barH = isD ? 48 : 44;
  const ribbonW = isD ? Math.min(840, barW) : barW;
  const ribbonX = Math.round(canvasWidth / 2 - ribbonW / 2);
  els.push(
    mkShape(`nav_ribbon_bg_${sfx}`, "Ribbon Bar Frame", NAVBAR_GROUP_ID, ribbonX, topY, ribbonW, barH, 10, "#E2E8F0", 10, "#CBD5E1", 1)
  );
  const segCount = isD ? tabs.length : 3;
  const segW = Math.floor(ribbonW / segCount);
  tabs.slice(0, segCount).forEach((t, idx) => {
    const isAct = idx === Math.min(activeIdx, segCount - 1);
    els.push(
      mkSmart(`nav_tab_${idx}_${sfx}`, `Ribbon Segment ${t.label}`, NAVBAR_GROUP_ID, ribbonX + idx * segW, topY, idx === segCount - 1 ? ribbonW - idx * segW : segW, barH, isAct ? 14 : 12, {
        type: "nav-pointer-tab",
        navVariant: "ribbon-notch",
        active: isAct,
        pointer: isAct ? "down" : "none",
        label: t.label,
        href: t.href,
        fillColor: isAct ? accent : "#E2E8F0",
        textColor: isAct ? "#FFFFFF" : "#1E293B",
        fontSize: isD ? 13 : 11,
        radius: 0,
      })
    );
  });
  return { elements: els.map((e) => withPct(e, canvasWidth, artboardHeight)), requiredBottomY: topY + barH + 18 };
}

export function buildFooterPresetElements(
  presetId: FooterPresetId,
  canvasWidth: number,
  startY: number,
  opts: FooterCustomOptions = {}
): { elements: SiteElement[]; height: number } {
  const isD = canvasWidth >= 768;
  const sfx = isD ? "d" : "m";
  const accent = opts.accentColor || "#1D4ED8";
  const brandLeft = opts.brandLeft || "FEST";
  const brandRight = opts.brandRight || "PLATFORM";
  const desc =
    opts.description ||
    "Official cultural festival, arts & live scoreboard hub connecting campuses, stages, creators & verified achievements worldwide.";
  const hqAddress =
    opts.hqAddress || "Campus Cultural Center, Main Block\nKozhikode, Kerala 673001";
  const phone = opts.phone || "+91 98765 43210";
  const email = opts.email || "hello@myfest.org";
  const copyrightText =
    opts.copyrightText || "© Copyright 2026 Fest Platform. All Rights Reserved.";

  if (presetId === "world-map-corporate") {
    const h = isD ? 450 : 940;
    const artH = startY + h;
    const padX = isD ? 56 : 16;
    const innerW = canvasWidth - padX * 2;
    const els: SiteElement[] = [];

    els.push(
      mkShape(`ftr_bg_${sfx}`, "Footer Surface", FOOTER_GROUP_ID, 0, startY, canvasWidth, h, 1, "#F7F8FA", 0, "#E2E8F0", 1)
    );
    if (opts.showWorldMap !== false) {
      els.push(
        mkSmart(`ftr_worldmap_${sfx}`, "World Map Watermark", FOOTER_GROUP_ID, isD ? Math.round(canvasWidth * 0.14) : 12, startY + 14, isD ? Math.round(canvasWidth * 0.72) : canvasWidth - 24, isD ? 250 : 180, 2, {
          type: "world-map-svg",
          color: "#CBD5E1",
        })
      );
    }

    // Column 1: Brand, description, socials
    const c1W = isD ? Math.round(innerW * 0.36) : innerW;
    const c1X = padX;
    const c1Y = startY + 26;
    els.push(
      mkShape(`ftr_logo_mark_${sfx}`, "Brand Emblem Box", FOOTER_GROUP_ID, c1X, c1Y, 28, 28, 10, accent, 8),
      mkText(`ftr_brand_l_${sfx}`, "Brand Wordmark Part 1", FOOTER_GROUP_ID, c1X + 36, c1Y + 2, 82, 26, 10, brandLeft, 18, accent, "900", "left"),
      mkText(`ftr_brand_r_${sfx}`, "Brand Wordmark Part 2", FOOTER_GROUP_ID, c1X + 102, c1Y + 2, 160, 26, 10, brandRight, 18, "#0F172A", "900", "left"),
      mkText(`ftr_desc_${sfx}`, "Organization Description", FOOTER_GROUP_ID, c1X, c1Y + 38, c1W, 64, 10, desc, 12.5, "#475569", "500", "left"),
      mkText(`ftr_follow_${sfx}`, "Follow Us Heading", FOOTER_GROUP_ID, c1X, c1Y + 112, 140, 20, 10, "Follow Us:", 12, "#0F172A", "800", "left")
    );

    const socials = [
      { id: "fb", lbl: "f", col: "#1877F2", href: "https://facebook.com" },
      { id: "x", lbl: "X", col: "#0F172A", href: "https://x.com" },
      { id: "ig", lbl: "IG", col: "#E1306C", href: "https://instagram.com" },
      { id: "in", lbl: "in", col: "#0A66C2", href: "https://linkedin.com" },
      { id: "be", lbl: "Bē", col: "#1769FF", href: "https://behance.net" },
      { id: "web", lbl: "www", col: "#059669", href: "/" },
    ];
    socials.forEach((sc, idx) => {
      els.push(
        mkSmart(`ftr_soc_${sc.id}_${sfx}`, `Social ${sc.id}`, FOOTER_GROUP_ID, c1X + idx * 36, c1Y + 138, 30, 30, 12, {
          type: "cta-button",
          label: sc.lbl,
          href: sc.href,
          variant: "filled",
          fillColor: sc.col,
          textColor: "#FFFFFF",
          fontSize: 10.5,
          fontWeight: "900",
          radius: 999,
        })
      );
    });

    // Column 2: Useful Links & Privacy & Policy
    const c2X = isD ? c1X + c1W + 32 : padX;
    const c2Y = isD ? c1Y : c1Y + 190;
    const c2W = isD ? Math.round(innerW * 0.3) : innerW;
    const useful = [
      { label: "Home", href: "/" },
      { label: "About Us", href: "/programs" },
      { label: "Our Programs", href: "/programs" },
      { label: "Live Results", href: "/results" },
      { label: "Gallery Showcase", href: "/gallery" },
    ];
    els.push(
      mkText(`ftr_useful_h_${sfx}`, "Useful Links Heading", FOOTER_GROUP_ID, c2X, c2Y, c2W, 22, 10, "Useful Links", 13.5, "#0F172A", "900", "left")
    );
    useful.forEach((lk, i) => {
      els.push(
        mkText(`ftr_ul_${i}_${sfx}`, `Link: ${lk.label}`, FOOTER_GROUP_ID, c2X, c2Y + 24 + i * 20, 160, 18, 11, lk.label, 12, "#475569", "600", "left", lk.href)
      );
    });
    const privY = c2Y + 132;
    els.push(
      mkText(`ftr_priv_h_${sfx}`, "Privacy & Policy Heading", FOOTER_GROUP_ID, c2X, privY, c2W, 22, 10, "Privacy & Policy", 13.5, "#0F172A", "900", "left")
    );
    ["Terms of Use", "Privacy Policy", "Sitemap"].forEach((lbl, i) => {
      els.push(
        mkText(`ftr_pr_${i}_${sfx}`, `Policy: ${lbl}`, FOOTER_GROUP_ID, c2X + (isD ? 0 : i * 112), isD ? privY + 24 + i * 19 : privY + 24, 115, 18, 11, lbl, 11.5, "#475569", "600", "left", "/")
      );
    });

    // Column 3: HQ & Get in Touch
    const c3X = isD ? c2X + c2W + 24 : padX;
    const c3Y = isD ? c1Y : c2Y + 196;
    const c3W = isD ? innerW - c1W - c2W - 56 : innerW;
    els.push(
      mkText(`ftr_hq_h_${sfx}`, "Headquarters Heading", FOOTER_GROUP_ID, c3X, c3Y, c3W, 22, 10, "Campus HQ", 13.5, "#0F172A", "900", "left"),
      mkText(`ftr_hq_txt_${sfx}`, "HQ Address", FOOTER_GROUP_ID, c3X, c3Y + 26, c3W, 48, 10, hqAddress, 12, "#475569", "500", "left"),
      mkText(`ftr_touch_h_${sfx}`, "Get in Touch Heading", FOOTER_GROUP_ID, c3X, c3Y + 86, c3W, 22, 10, "Get in Touch", 13.5, "#0F172A", "900", "left"),
      mkText(`ftr_phone_${sfx}`, "Phone Number", FOOTER_GROUP_ID, c3X, c3Y + 112, c3W, 20, 11, phone, 12.5, accent, "800", "left", `tel:${phone.replace(/\s+/g, "")}`),
      mkText(`ftr_email_${sfx}`, "Email Address", FOOTER_GROUP_ID, c3X, c3Y + 136, c3W, 20, 11, email, 12, "#475569", "600", "left", `mailto:${email}`)
    );

    // Middle Awards & Trust Badges Strip
    const stripY = isD ? startY + 264 : startY + 590;
    els.push(
      mkShape(`ftr_div_top_${sfx}`, "Badges Top Divider", FOOTER_GROUP_ID, padX, stripY, innerW, 1, 8, "#E2E8F0", 0)
    );
    if (opts.showBadges !== false) {
      const badges = [
        { style: "seal", label: "VERIFIED", sub: "ORG", col: "#1D4ED8" },
        { style: "hex", label: "ISO 9001", sub: "QUALITY", col: "#0284C7" },
        { style: "crest", label: "TRUSTED", sub: "SHIELD", col: "#059669" },
        { style: "stars", label: "5.0 RATED", sub: "AWARD", col: "#D97706" },
        { style: "ribbon", label: "TOP 10", sub: "FESTIVAL", col: "#7C3AED" },
        { style: "hex", label: "EXCELLENCE", sub: "2026", col: "#E11D48" },
        { style: "seal", label: "CAMPUS", sub: "CHOICE", col: "#0F172A" },
      ];
      if (isD) {
        const bw = Math.floor(innerW / badges.length);
        badges.forEach((b, i) => {
          els.push(
            mkSmart(`ftr_badge_${i}_${sfx}`, `Trust Badge ${i + 1}`, FOOTER_GROUP_ID, padX + i * bw + Math.round((bw - 84) / 2), stripY + 14, 84, 66, 12, {
              type: "trust-badge",
              badgeStyle: b.style,
              label: b.label,
              subtitle: b.sub,
              color: b.col,
              fillColor: "#FFFFFF",
              borderColor: b.col,
              textColor: "#0F172A",
            })
          );
        });
      } else {
        const cols = 4;
        const bw = Math.floor(innerW / cols);
        badges.forEach((b, i) => {
          const row = Math.floor(i / cols);
          const col = i % cols;
          els.push(
            mkSmart(`ftr_badge_${i}_${sfx}`, `Trust Badge ${i + 1}`, FOOTER_GROUP_ID, padX + col * bw + 4, stripY + 12 + row * 72, bw - 8, 62, 12, {
              type: "trust-badge",
              badgeStyle: b.style,
              label: b.label,
              subtitle: b.sub,
              color: b.col,
              fillColor: "#FFFFFF",
              borderColor: b.col,
              textColor: "#0F172A",
            })
          );
        });
      }
    }

    const botDivY = isD ? stripY + 94 : stripY + 162;
    els.push(
      mkShape(`ftr_div_bot_${sfx}`, "Badges Bottom Divider", FOOTER_GROUP_ID, padX, botDivY, innerW, 1, 8, "#E2E8F0", 0)
    );

    // Bottom Legal & Compliance Bar
    const botY = botDivY + 18;
    els.push(
      mkText(`ftr_copy_${sfx}`, "Copyright Notice", FOOTER_GROUP_ID, padX, botY + 4, isD ? 440 : innerW, 24, 10, copyrightText, 11.5, "#334155", "700", isD ? "left" : "center")
    );
    if (opts.showCompliance !== false) {
      els.push(
        mkSmart(`ftr_dmca_${sfx}`, "DMCA Compliance Pill", FOOTER_GROUP_ID, isD ? padX + innerW - 290 : Math.round(canvasWidth / 2 - 142), isD ? botY : botY + 34, 136, 26, 12, {
          type: "trust-badge",
          badgeStyle: "dmca",
          label: "PROTECTED",
        }),
        mkSmart(`ftr_verified_${sfx}`, "Verified Protection Pill", FOOTER_GROUP_ID, isD ? padX + innerW - 144 : Math.round(canvasWidth / 2 + 6), isD ? botY : botY + 34, 140, 26, 12, {
          type: "trust-badge",
          badgeStyle: "verified",
          label: "PROTECTED",
          fillColor: accent,
        })
      );
    }

    return { elements: els.map((e) => withPct(e, canvasWidth, artH)), height: h };
  }

  // Variants 2 & 3: Clean Minimal & Royal Executive
  const isRoyal = presetId === "royal-executive";
  const h = isD ? 210 : 320;
  const artH = startY + h;
  const padX = isD ? 56 : 16;
  const innerW = canvasWidth - padX * 2;
  const bg = isRoyal ? `linear-gradient(135deg, #0F296B 0%, ${accent} 100%)` : "#F8FAFC";
  const fgMain = isRoyal ? "#FFFFFF" : "#0F172A";
  const fgSub = isRoyal ? "#DBEAFE" : "#475569";

  const els: SiteElement[] = [
    mkShape(`ftr_bg_${sfx}`, "Footer Background", FOOTER_GROUP_ID, 0, startY, canvasWidth, h, 1, bg, 0, isRoyal ? "transparent" : "#E2E8F0", isRoyal ? 0 : 1),
    mkText(`ftr_brand_${sfx}`, "Footer Brand", FOOTER_GROUP_ID, padX, startY + 28, innerW, 28, 10, `${brandLeft} ${brandRight}`, 18, fgMain, "900", "left"),
    mkText(`ftr_desc_${sfx}`, "Footer Tagline", FOOTER_GROUP_ID, padX, startY + 62, isD ? 420 : innerW, 44, 10, desc, 12, fgSub, "500", "left"),
    mkSmart(`ftr_cta_${sfx}`, "Footer Action", FOOTER_GROUP_ID, isD ? padX + innerW - 170 : padX, isD ? startY + 34 : startY + 124, 170, 40, 12, {
      type: "cta-button",
      label: "Explore Results",
      href: "/results",
      variant: "filled",
      fillColor: isRoyal ? "#FFFFFF" : accent,
      textColor: isRoyal ? accent : "#FFFFFF",
      fontSize: 12.5,
      fontWeight: "800",
      radius: 12,
    }),
    mkText(`ftr_contact_${sfx}`, "Contact Row", FOOTER_GROUP_ID, padX, isD ? startY + 122 : startY + 180, innerW, 22, 10, `${phone}  ·  ${email}`, 12, fgMain, "700", "left"),
    mkShape(`ftr_div_${sfx}`, "Divider", FOOTER_GROUP_ID, padX, startY + h - 54, innerW, 1, 8, isRoyal ? "rgba(255,255,255,0.22)" : "#E2E8F0", 0),
    mkText(`ftr_copy_${sfx}`, "Copyright", FOOTER_GROUP_ID, padX, startY + h - 38, innerW, 22, 10, copyrightText, 11, fgSub, "600", isD ? "left" : "center"),
  ];

  return { elements: els.map((e) => withPct(e, canvasWidth, artH)), height: h };
}

function replaceNavInArtboard(
  ab: Artboard,
  presetId: NavbarPresetId,
  opts: NavbarCustomOptions
): Artboard {
  const remaining = ab.elements.filter(
    (el) => el.groupId !== NAVBAR_GROUP_ID && !el.id.startsWith("nav_")
  );
  const res = buildNavbarPresetElements(presetId, ab.width, ab.height, opts);
  const minOtherY =
    remaining.length > 0 ? Math.min(...remaining.map((e) => e.y)) : res.requiredBottomY;
  const shiftY = minOtherY < res.requiredBottomY ? res.requiredBottomY - minOtherY : 0;
  const nextH = Math.max(ab.height, ab.height + shiftY, res.requiredBottomY + 40);

  const shifted = remaining.map((el) => {
    const moved = shiftY > 0 ? { ...el, y: Math.round(el.y + shiftY) } : el;
    return withPct(moved, ab.width, nextH);
  });
  const rebuilt = buildNavbarPresetElements(presetId, ab.width, nextH, opts).elements;

  return {
    ...ab,
    height: nextH,
    groups: {
      ...(ab.groups ?? {}),
      [NAVBAR_GROUP_ID]: { name: "Navbar Group", collapsed: true },
    },
    elements: [...shifted, ...rebuilt],
  };
}

export function applyNavbarPresetToDoc(
  doc: SiteDocument,
  preferredSectionId: string | null,
  presetId: NavbarPresetId,
  opts: NavbarCustomOptions = {}
): { doc: SiteDocument; sectionId: string } {
  const artboardSections = doc.sections.filter((s) => s.kind === "artboard" && s.artboards);
  const targetSec =
    artboardSections.find((s) =>
      s.artboards?.mobile.elements.some((e) => e.groupId === NAVBAR_GROUP_ID)
    ) ??
    artboardSections.find((s) => s.id === preferredSectionId) ??
    artboardSections[0];

  if (!targetSec || !targetSec.artboards) {
    return { doc, sectionId: doc.sections[0]?.id ?? "sec_nav" };
  }

  const nextSections = doc.sections.map((sec) => {
    if (sec.id !== targetSec.id || !sec.artboards) return sec;
    return {
      ...sec,
      artboards: {
        mobile: replaceNavInArtboard(sec.artboards.mobile, presetId, opts),
        ...(sec.artboards.desktop
          ? { desktop: replaceNavInArtboard(sec.artboards.desktop, presetId, opts) }
          : {}),
      },
    };
  });

  return {
    doc: { ...doc, sections: nextSections },
    sectionId: targetSec.id,
  };
}

export function applyFooterPresetToDoc(
  doc: SiteDocument,
  presetId: FooterPresetId,
  opts: FooterCustomOptions = {}
): { doc: SiteDocument; sectionId: string } {
  const mob = buildFooterPresetElements(presetId, 390, 12, opts);
  const desk = buildFooterPresetElements(presetId, 1280, 12, opts);
  const mobH = mob.height + 24;
  const deskH = desk.height + 24;

  const existingIdx = doc.sections.findIndex(
    (s) =>
      s.id === "footer" ||
      (s.kind === "artboard" &&
        s.artboards?.mobile.elements.some((e) => e.groupId === FOOTER_GROUP_ID))
  );

  const footerSec: SiteSection = {
    id: existingIdx >= 0 ? doc.sections[existingIdx].id : "footer",
    name: "Footer",
    visible: true,
    kind: "artboard",
    artboards: {
      mobile: {
        width: 390,
        height: mobH,
        background: { color: "transparent", locked: true },
        groups: { [FOOTER_GROUP_ID]: { name: "Footer Group", collapsed: true } },
        elements: mob.elements.map((e) => withPct(e, 390, mobH)),
      },
      desktop: {
        width: 1280,
        height: deskH,
        background: { color: "transparent", locked: true },
        groups: { [FOOTER_GROUP_ID]: { name: "Footer Group", collapsed: true } },
        elements: desk.elements.map((e) => withPct(e, 1280, deskH)),
      },
    },
  };

  const nextSections =
    existingIdx >= 0
      ? doc.sections.map((s, idx) => (idx === existingIdx ? footerSec : s))
      : [...doc.sections, footerSec];

  return {
    doc: { ...doc, sections: nextSections },
    sectionId: footerSec.id,
  };
}
