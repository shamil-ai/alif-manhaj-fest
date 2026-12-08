import type { HomeDataContextValue } from "@/components/home/HomeDataContext";
import type { Artboard, SiteElement } from "@/lib/siteEditor/types";
import { sanitizeElementProps } from "@/lib/siteEditor/validate";
import {
  getContextualIconAndColor,
  makeDefaultProStyle,
} from "@/lib/siteEditor/elementIcons";

function buildHeroArtboard(
  ctx: HomeDataContextValue,
  width: number
): Artboard {
  const isDesktop = width >= 768;
  const cx = Math.round(width / 2);
  const elements: SiteElement[] = [];

  // 1. Edition Badge
  elements.push({
    id: "el_hero_badge_bg",
    kind: "shape",
    name: "Edition Badge Background",
    x: cx - 140,
    y: 96,
    w: 280,
    h: 34,
    rotation: 0,
    opacity: 1,
    z: 1,
    locked: false,
    hidden: false,
    props: sanitizeElementProps("shape", {
      shape: "rect",
      fill: "#FFD100",
      radius: 999,
    }),
  });
  elements.push({
    id: "el_hero_badge_txt",
    kind: "text",
    name: "Edition Badge Text",
    x: cx - 135,
    y: 103,
    w: 270,
    h: 20,
    rotation: 0,
    opacity: 1,
    z: 2,
    locked: false,
    hidden: false,
    props: sanitizeElementProps("text", {
      text: "ARTS & LITERATURE FEST • 2026",
      fontSize: 12,
      fontWeight: "800",
      color: "#0038FF",
      align: "center",
      uppercase: true,
    }),
  });

  // 2. Hero Heading
  const titleW = isDesktop ? 760 : 356;
  elements.push({
    id: "el_hero_title",
    kind: "text",
    name: "Hero Title",
    x: cx - Math.round(titleW / 2),
    y: 142,
    w: titleW,
    h: isDesktop ? 86 : 112,
    rotation: 0,
    opacity: 1,
    z: 3,
    locked: false,
    hidden: false,
    props: sanitizeElementProps("text", {
      text: "ALIF 2K26 — Manhaj Art Fiesta",
      fontSize: isDesktop ? 52 : 32,
      fontWeight: "900",
      color: "#0038FF",
      align: "center",
      lineHeight: 1.15,
      tag: "h1",
    }),
  });

  // 3. Date & Venue Pill
  const pillW = isDesktop ? 620 : 356;
  elements.push({
    id: "el_hero_pill_bg",
    kind: "shape",
    name: "Date Venue Pill",
    x: cx - Math.round(pillW / 2),
    y: isDesktop ? 242 : 264,
    w: pillW,
    h: 72,
    rotation: 0,
    opacity: 1,
    z: 4,
    locked: false,
    hidden: false,
    props: sanitizeElementProps("shape", {
      shape: "rect",
      fill: "rgba(255, 255, 255, 0.86)",
      stroke: "#FFFFFF",
      strokeWidth: 1,
      radius: 20,
      shadow: "soft",
    }),
  });
  elements.push({
    id: "el_hero_date_txt",
    kind: "text",
    name: "Date & Venue Text",
    x: cx - Math.round(pillW / 2) + 16,
    y: isDesktop ? 252 : 274,
    w: pillW - 32,
    h: 24,
    rotation: 0,
    opacity: 1,
    z: 5,
    locked: false,
    hidden: false,
    props: sanitizeElementProps("text", {
      text: `${ctx.dateRangeLabel} • ${ctx.venueLabel}`,
      fontSize: isDesktop ? 16 : 13,
      fontWeight: "600",
      color: "#1E293B",
      align: "center",
    }),
  });
  elements.push({
    id: "el_hero_live_chip",
    kind: "smart",
    name: "Live Status Chip",
    x: cx - 90,
    y: isDesktop ? 282 : 304,
    w: 180,
    h: 24,
    rotation: 0,
    opacity: 1,
    z: 6,
    locked: false,
    hidden: false,
    props: sanitizeElementProps("smart", {
      type: "live-status",
      fontSize: 11,
      color: "#00A878",
    }),
  });

  // 4. Countdown Units (4 squircle boxes)
  const unitW = isDesktop ? 96 : 78;
  const unitGap = isDesktop ? 14 : 10;
  const totalUnitW = unitW * 4 + unitGap * 3;
  const unitStartX = cx - Math.round(totalUnitW / 2);
  const unitY = isDesktop ? 336 : 352;
  const fields = ["days", "hours", "minutes", "seconds"] as const;
  const colors = ["#0038FF", "#FFD100", "#E6007E", "#FF5500"] as const;

  fields.forEach((field, idx) => {
    elements.push({
      id: `el_hero_cd_${field}`,
      kind: "smart",
      name: `Countdown ${field}`,
      x: unitStartX + idx * (unitW + unitGap),
      y: unitY,
      w: unitW,
      h: isDesktop ? 96 : 82,
      rotation: 0,
      opacity: 1,
      z: 7 + idx,
      locked: false,
      hidden: false,
      props: sanitizeElementProps("smart", {
        type: "countdown-unit",
        field,
        style: "bubble",
        color: colors[idx],
        fontSize: isDesktop ? 32 : 26,
      }),
    });
  });

  // 5. CTA Buttons
  const ctaY = isDesktop ? 458 : 456;
  if (isDesktop) {
    elements.push(
      {
        id: "el_hero_cta_1",
        kind: "smart",
        name: "Check Live Results",
        x: cx - 290,
        y: ctaY,
        w: 200,
        h: 50,
        rotation: 0,
        opacity: 1,
        z: 11,
        locked: false,
        hidden: false,
        props: sanitizeElementProps("smart", {
          type: "cta-button",
          label: "Check Live Results",
          href: "/results",
          variant: "filled",
          fillColor: "#0038FF",
          textColor: "#FFFFFF",
          radius: 22,
          fontSize: 14,
        }),
        proStyle: makeDefaultProStyle({
          bgColor: "#0038FF",
          borderColor: "#0038FF",
          icon: { name: "medal", position: "left", size: 16, color: "#FFFFFF" },
        }),
      },
      {
        id: "el_hero_cta_2",
        kind: "smart",
        name: "Find Me",
        x: cx - 76,
        y: ctaY,
        w: 152,
        h: 50,
        rotation: 0,
        opacity: 1,
        z: 12,
        locked: false,
        hidden: false,
        proStyle: makeDefaultProStyle({
          borderColor: "#E6007E",
          icon: { name: "user-check", position: "left", size: 15, color: "#E6007E" },
        }),
        props: sanitizeElementProps("smart", {
          type: "cta-button",
          label: "Find Me",
          href: "/candidate-search",
          variant: "outline",
          borderColor: "#E6007E",
          radius: 22,
          fontSize: 14,
        }),
      },
      {
        id: "el_hero_cta_3",
        kind: "smart",
        name: "Portal Login",
        x: cx + 90,
        y: ctaY,
        w: 170,
        h: 50,
        rotation: 0,
        opacity: 1,
        z: 13,
        locked: false,
        hidden: false,
        proStyle: makeDefaultProStyle({
          borderColor: "#00A878",
          icon: {
            name: getContextualIconAndColor(
              ctx?.portalAction?.label ?? "Student Portal",
              ctx?.portalAction?.href ?? "/login"
            ).iconName,
            position: "left",
            size: 15,
            color: "#00A878",
          },
        }),
        props: sanitizeElementProps("smart", {
          type: "cta-button",
          label: ctx?.portalAction?.label ?? "Student Portal",
          href: ctx?.portalAction?.href ?? "/login",
          variant: "outline",
          borderColor: "#00A878",
          radius: 22,
          fontSize: 14,
        }),
      }
    );
  } else {
    elements.push(
      {
        id: "el_hero_cta_1",
        kind: "smart",
        name: "Check Live Results",
        x: 20,
        y: ctaY,
        w: 190,
        h: 48,
        rotation: 0,
        opacity: 1,
        z: 11,
        locked: false,
        hidden: false,
        proStyle: makeDefaultProStyle({
          bgColor: "#0038FF",
          borderColor: "#0038FF",
          icon: { name: "medal", position: "left", size: 15, color: "#FFFFFF" },
        }),
        props: sanitizeElementProps("smart", {
          type: "cta-button",
          label: "Check Live Results",
          href: "/results",
          variant: "filled",
          fillColor: "#0038FF",
          textColor: "#FFFFFF",
          radius: 22,
          fontSize: 13,
        }),
      },
      {
        id: "el_hero_cta_2",
        kind: "smart",
        name: "Find Me",
        x: 222,
        y: ctaY,
        w: 148,
        h: 48,
        rotation: 0,
        opacity: 1,
        z: 12,
        locked: false,
        hidden: false,
        proStyle: makeDefaultProStyle({
          borderColor: "#E6007E",
          icon: { name: "user-check", position: "left", size: 14, color: "#E6007E" },
        }),
        props: sanitizeElementProps("smart", {
          type: "cta-button",
          label: "Find Me",
          href: "/candidate-search",
          variant: "outline",
          borderColor: "#E6007E",
          radius: 22,
          fontSize: 13,
        }),
      }
    );
  }

  return {
    width,
    height: isDesktop ? 540 : 532,
    background: {},
    elements,
  };
}

export function convertHero(ctx: HomeDataContextValue): {
  mobile: Artboard;
  desktop: Artboard;
} {
  return {
    mobile: buildHeroArtboard(ctx, 390),
    desktop: buildHeroArtboard(ctx, 1280),
  };
}
