import {
  DEFAULT_HOME_SECTIONS,
  type HomeSectionType,
} from "@/components/home/sections/registry";
import type { SiteDocument, SiteSection } from "@/lib/siteEditor/types";

const SECTION_LABELS: Record<HomeSectionType, string> = {
  hero: "Hero & Countdown",
  stats: "Botanical Stats",
  theme: "Festive Theme",
  scoreboard: "Live Scoreboard",
  schedule: "Programs & Schedule",
  results: "Results Portal",
  "downloads-gallery": "Downloads & Gallery",
  "story-portals": "Marquee, Find Me & Story",
};

/**
 * Builds the default home SiteDocument mirroring DEFAULT_HOME_SECTIONS.
 */
export function buildDefaultHomeDocument(): SiteDocument {
  const sections: SiteSection[] = DEFAULT_HOME_SECTIONS.map((sec) => ({
    id: sec.id,
    name: SECTION_LABELS[sec.type] ?? sec.id,
    visible: sec.visible,
    kind: "builtin",
    builtinType: sec.type,
  }));

  return {
    schema: 1,
    sections,
  };
}
