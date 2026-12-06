import type { HomeDataContextValue } from "@/components/home/HomeDataContext";
import type { Artboard, SiteElement } from "@/lib/siteEditor/types";
import { sanitizeElementProps } from "@/lib/siteEditor/validate";
import { makeDefaultProStyle } from "@/lib/siteEditor/elementIcons";

function buildThemeArtboard(width: number): Artboard {
  const isDesktop = width >= 768;
  const cx = Math.round(width / 2);
  const cardW = isDesktop ? 680 : 350;
  const cardH = isDesktop ? 260 : 330;
  const cardX = cx - Math.round(cardW / 2);
  const cardY = 20;
  const elements: SiteElement[] = [];

  elements.push({
    id: "el_theme_card_bg",
    kind: "shape",
    name: "Theme Card Background",
    x: cardX,
    y: cardY,
    w: cardW,
    h: cardH,
    rotation: 0,
    opacity: 1,
    z: 1,
    locked: false,
    hidden: false,
    props: sanitizeElementProps("shape", {
      shape: "rect",
      fill: "rgba(255, 255, 255, 0.88)",
      stroke: "rgba(255, 255, 255, 0.9)",
      strokeWidth: 1,
      radius: 28,
      shadow: "soft",
    }),
  });

  const badgeW = 164;
  elements.push({
    id: "el_theme_badge_bg",
    kind: "shape",
    name: "Theme Badge Pill",
    x: cx - Math.round(badgeW / 2),
    y: cardY + 22,
    w: badgeW,
    h: 26,
    rotation: 0,
    opacity: 1,
    z: 2,
    locked: false,
    hidden: false,
    props: sanitizeElementProps("shape", {
      shape: "rect",
      fill: "rgba(230, 0, 126, 0.12)",
      radius: 999,
    }),
  });

  elements.push({
    id: "el_theme_badge_txt",
    kind: "text",
    name: "Theme Badge",
    x: cx - Math.round(badgeW / 2),
    y: cardY + 26,
    w: badgeW,
    h: 18,
    rotation: 0,
    opacity: 1,
    z: 3,
    locked: false,
    hidden: false,
    proStyle: makeDefaultProStyle({
      icon: { name: "sparkles", position: "left", size: 12, color: "#E6007E" },
    }),
    props: sanitizeElementProps("text", {
      text: "ALIF 2K26 THEME",
      fontSize: 11,
      fontWeight: "900",
      color: "#E6007E",
      align: "center",
      letterSpacing: 2,
      uppercase: true,
    }),
  });

  const titleW = cardW - 44;
  elements.push({
    id: "el_theme_title",
    kind: "text",
    name: "Theme Title",
    x: cx - Math.round(titleW / 2),
    y: cardY + 58,
    w: titleW,
    h: isDesktop ? 42 : 40,
    rotation: 0,
    opacity: 1,
    z: 4,
    locked: false,
    hidden: false,
    props: sanitizeElementProps("text", {
      text: "Rooted in Expression",
      fontSize: isDesktop ? 30 : 24,
      fontWeight: "900",
      color: "#0038FF",
      align: "center",
      lineHeight: 1.2,
      tag: "h2",
    }),
  });

  const bodyW = Math.min(560, cardW - 44);
  elements.push({
    id: "el_theme_body",
    kind: "text",
    name: "Theme Description",
    x: cx - Math.round(bodyW / 2),
    y: cardY + (isDesktop ? 108 : 106),
    w: bodyW,
    h: isDesktop ? 130 : 196,
    rotation: 0,
    opacity: 1,
    z: 5,
    locked: false,
    hidden: false,
    props: sanitizeElementProps("text", {
      text: "Rising like an evergreen stem from shared heritage, Alif 2K26 celebrates voices of rhyme, calligraphy, debate, and melody. Across three sunlit days along Manhaj's campus stream, young creators gather as bridges of thought, turning tradition into living art, courage into craft, and every stage into shared wonder.",
      fontSize: isDesktop ? 15 : 14,
      fontWeight: "500",
      color: "#1E293B",
      align: "center",
      lineHeight: 1.6,
    }),
  });

  return {
    width,
    height: cardH + 40,
    background: {},
    elements,
  };
}

export function convertTheme(_ctx: HomeDataContextValue): {
  mobile: Artboard;
  desktop: Artboard;
} {
  return {
    mobile: buildThemeArtboard(390),
    desktop: buildThemeArtboard(1280),
  };
}
