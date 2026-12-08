import type { HomeDataContextValue } from "@/components/home/HomeDataContext";
import type { Artboard, SiteElement } from "@/lib/siteEditor/types";
import { sanitizeElementProps } from "@/lib/siteEditor/validate";
import { makeDefaultProStyle } from "@/lib/siteEditor/elementIcons";

const STORY_TEAMS: Record<string, string> = {
  "DER ZENIX":
    "Soaring in vision, disciplined in intellect, steadfast in expression.",
  "LO GLIFIX":
    "Carving luminous words where eloquence meets timeless craft.",
  "AL COGNIX":
    "Illuminating inquiry through reason, wisdom, and reflective grace.",
  "EL CLARIX":
    "Clarity of thought, purity of voice, brilliance upon every stage.",
  "LA COSMIX":
    "Harmonizing diverse talents into a constellation of creative spirit.",
  "ASHABU SUFFA":
    "Rooted in sacred fellowship, knowledge, and humble pursuit.",
  LIBERTAS:
    "Unfettered imagination guided by principle and noble purpose.",
};

const STORY_FALLBACK_TAGLINES = [
  "Bound by scholarship, creative discipline, and shared campus heritage.",
  "Where luminous calligraphy, rhetoric, and spirit converge.",
  "Cultivating fearless inquiry and graceful artistic expression.",
  "Voices of tradition and renewal echoing across the fiesta.",
];

function storyTagline(name: string, idx: number): string {
  return (
    STORY_TEAMS[name.trim().toUpperCase()] ??
    STORY_FALLBACK_TAGLINES[idx % STORY_FALLBACK_TAGLINES.length]
  );
}

const PORTAL_CARDS = [
  {
    title: "Admin ERP & JSON Terminal",
    desc: "Manage teams, schedules, QR chest cards, 13 print reports & bulk JSON.",
    href: "/admin",
    color: "#0038FF",
    icon: "shield",
  },
  {
    title: "Judge Scoring Tablet",
    desc: "Token-authenticated blind scoring by code letter & criteria rubrics.",
    href: "/judge",
    color: "#E6007E",
    icon: "gavel",
  },
  {
    title: "Team Leader Portal",
    desc: "House roster management, candidate registration & live team tally.",
    href: "/team",
    color: "#00A878",
    icon: "users",
  },
  {
    title: "Candidate Self-Portal",
    desc: "Auto-linked personal chest card, registered slots & medal awards.",
    href: "/candidate",
    color: "#FF5500",
    icon: "award",
  },
] as const;

function buildStoryArtboard(
  ctx: HomeDataContextValue,
  width: number
): Artboard {
  const isDesktop = width >= 768;
  const pad = isDesktop ? 34 : 20;
  const innerW = width - pad * 2;
  const elements: SiteElement[] = [];
  let z = 1;

  const safeTeams = Array.isArray(ctx?.activeTeams) ? ctx.activeTeams : [];
  const teamNames = safeTeams.map((t) => (t?.name ?? "Team").toUpperCase());

  // 1. Tilted Dual-Ribbon Marquee
  elements.push({
    id: "el_st_marq_1",
    kind: "smart",
    name: "Blue Marquee Ribbon",
    x: 0,
    y: pad,
    w: width,
    h: 36,
    rotation: -1.4,
    opacity: 1,
    z: z++,
    locked: false,
    hidden: false,
    props: sanitizeElementProps("smart", {
      type: "marquee",
      items: ["ALIF 2K26", "MANHAJ ART FIESTA", ...teamNames],
      direction: "left",
      speed: 28,
      backgroundColor: "#0038FF",
      textColor: "#FFFFFF",
      fontSize: 12,
      letterSpacing: 2,
      icons: "teams",
    }),
  });

  elements.push({
    id: "el_st_marq_2",
    kind: "smart",
    name: "Sun Marquee Ribbon",
    x: 0,
    y: pad + 32,
    w: width,
    h: 36,
    rotation: 1.2,
    opacity: 1,
    z: z++,
    locked: false,
    hidden: false,
    props: sanitizeElementProps("smart", {
      type: "marquee",
      items: ["ELOQUENCE & ART", "NEDIYIRUPPU CAMPUS", ...teamNames],
      direction: "right",
      speed: 32,
      backgroundColor: "#FFD100",
      textColor: "#0F172A",
      fontSize: 12,
      letterSpacing: 2,
      icons: "teams",
    }),
  });

  let y = pad + 92;

  // 2. Our Story Header
  elements.push({
    id: "el_st_kicker",
    kind: "text",
    name: "Story Kicker",
    x: pad,
    y,
    w: innerW,
    h: 18,
    rotation: 0,
    opacity: 1,
    z: z++,
    locked: false,
    hidden: false,
    props: sanitizeElementProps("text", {
      text: "OUR STORY • 2026 EDITION",
      fontSize: 10,
      fontWeight: "800",
      color: "#E6007E",
      letterSpacing: 2.2,
      uppercase: true,
    }),
  });
  y += 22;

  elements.push({
    id: "el_st_title",
    kind: "text",
    name: "Story Heading",
    x: pad,
    y,
    w: innerW,
    h: isDesktop ? 36 : 52,
    rotation: 0,
    opacity: 1,
    z: z++,
    locked: false,
    hidden: false,
    props: sanitizeElementProps("text", {
      text: "A legacy of intellect, reflection & creative expression",
      fontSize: isDesktop ? 24 : 18,
      fontWeight: "900",
      color: "#0F172A",
      tag: "h2",
    }),
  });
  y += isDesktop ? 44 : 60;

  elements.push({
    id: "el_st_body",
    kind: "text",
    name: "Story Description",
    x: pad,
    y,
    w: innerW,
    h: isDesktop ? 44 : 72,
    rotation: 0,
    opacity: 1,
    z: z++,
    locked: false,
    hidden: false,
    props: sanitizeElementProps("text", {
      text: "Rooted in the scholarly heritage of Al Manhajul Hidaya Da'wa Campus, Alif 2k26 unites competing houses across days of oratory, calligraphy, literary composition, and stage artistry.",
      fontSize: isDesktop ? 14 : 12,
      fontWeight: "400",
      color: "#475569",
      lineHeight: 1.5,
    }),
  });
  y += isDesktop ? 56 : 84;

  // 3. Participating Houses (as editable text cards)
  const cols = isDesktop ? 3 : 1;
  const colGap = 12;
  const cardW = Math.floor((innerW - colGap * (cols - 1)) / cols);
  const cardH = 98;

  safeTeams.forEach((team, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cx = pad + col * (cardW + colGap);
    const cy = y + row * (cardH + colGap);

    elements.push({
      id: `el_st_team_bg_${idx}`,
      kind: "shape",
      name: `${team.name} Card`,
      x: cx,
      y: cy,
      w: cardW,
      h: cardH,
      rotation: 0,
      opacity: 1,
      z: z++,
      locked: false,
      hidden: false,
      props: sanitizeElementProps("shape", {
        shape: "rect",
        fill: "#F8FAFC",
        stroke: team.color,
        strokeWidth: 2,
        radius: 16,
      }),
    });

    elements.push({
      id: `el_st_team_code_${idx}`,
      kind: "text",
      name: `${team.name} Code`,
      x: cx + 14,
      y: cy + 12,
      w: cardW - 28,
      h: 16,
      rotation: 0,
      opacity: 1,
      z: z++,
      locked: false,
      hidden: false,
      props: sanitizeElementProps("text", {
        text: team.code || `TEAM ${idx + 1}`,
        fontSize: 10,
        fontWeight: "900",
        color: team.color,
        letterSpacing: 2,
        uppercase: true,
      }),
    });

    elements.push({
      id: `el_st_team_name_${idx}`,
      kind: "text",
      name: `${team.name} Title`,
      x: cx + 14,
      y: cy + 30,
      w: cardW - 28,
      h: 22,
      rotation: 0,
      opacity: 1,
      z: z++,
      locked: false,
      hidden: false,
      props: sanitizeElementProps("text", {
        text: team.name,
        fontSize: 16,
        fontWeight: "800",
        color: "#0F172A",
        uppercase: true,
      }),
    });

    elements.push({
      id: `el_st_team_tag_${idx}`,
      kind: "text",
      name: `${team.name} Tagline`,
      x: cx + 14,
      y: cy + 54,
      w: cardW - 28,
      h: 36,
      rotation: 0,
      opacity: 1,
      z: z++,
      locked: false,
      hidden: false,
      props: sanitizeElementProps("text", {
        text: storyTagline(team.name, idx),
        fontSize: 11,
        fontWeight: "400",
        color: "#475569",
        lineHeight: 1.35,
      }),
    });
  });

  const teamRows = Math.ceil(safeTeams.length / cols);
  y += teamRows * (cardH + colGap) + 20;

  // 4. Role Portals
  elements.push({
    id: "el_st_portals_hdr",
    kind: "text",
    name: "Portals Heading",
    x: pad,
    y,
    w: innerW,
    h: 28,
    rotation: 0,
    opacity: 1,
    z: z++,
    locked: false,
    hidden: false,
    props: sanitizeElementProps("text", {
      text: "Festival Operations & Role Portals",
      fontSize: isDesktop ? 20 : 18,
      fontWeight: "900",
      color: "#0F172A",
    }),
  });
  y += 38;

  const pCols = isDesktop ? 4 : 1;
  const pW = Math.floor((innerW - colGap * (pCols - 1)) / pCols);
  const pH = 74;

  PORTAL_CARDS.forEach((p, idx) => {
    const col = idx % pCols;
    const row = Math.floor(idx / pCols);
    elements.push({
      id: `el_st_portal_${idx}`,
      kind: "smart",
      name: p.title,
      x: pad + col * (pW + colGap),
      y: y + row * (pH + colGap),
      w: pW,
      h: pH,
      rotation: 0,
      opacity: 1,
      z: z++,
      locked: false,
      hidden: false,
      proStyle: makeDefaultProStyle({
        bgColor: p.color,
        borderColor: p.color,
        icon: {
          name: p.icon,
          position: "left",
          size: 16,
          color: "#FFFFFF",
          badgeBg: "rgba(255, 255, 255, 0.18)",
        },
      }),
      props: sanitizeElementProps("smart", {
        type: "cta-button",
        label: p.title,
        href: p.href,
        variant: "filled",
        fillColor: p.color,
        textColor: "#FFFFFF",
        radius: 20,
        fontSize: 13,
      }),
    });
  });

  const pRows = Math.ceil(PORTAL_CARDS.length / pCols);
  const totalH = y + pRows * (pH + colGap) + pad;

  return {
    width,
    height: totalH,
    background: { color: "rgba(255, 255, 255, 0.86)" },
    elements,
  };
}

export function convertStory(ctx: HomeDataContextValue): {
  mobile: Artboard;
  desktop: Artboard;
} {
  return {
    mobile: buildStoryArtboard(ctx, 390),
    desktop: buildStoryArtboard(ctx, 1280),
  };
}
