import { createBlankArtboardSection } from "@/components/editor/editorHelpers";
import type { SiteSection } from "@/lib/siteEditor/types";

export interface BuiltinTemplate {
  id: string;
  name: string;
  description: string;
  bg: string;
  height: number;
}

export const BUILTIN_TEMPLATES: BuiltinTemplate[] = [
  { id: "title", name: "Title Page", description: "Bold festival hero title", bg: "#0F172A", height: 640 },
  { id: "stats", name: "Stats Row", description: "Key festival numbers", bg: "#1E293B", height: 420 },
  { id: "schedule", name: "Schedule Teaser", description: "Upcoming stage times", bg: "#FAF8F5", height: 520 },
  { id: "results", name: "Results Teaser", description: "Live standings & winners", bg: "#0F1115", height: 520 },
  { id: "team", name: "Team Showcase", description: "Participating teams", bg: "#181B22", height: 560 },
  { id: "gallery", name: "Gallery Grid", description: "Photo highlights", bg: "#0B0D11", height: 640 },
  { id: "quote", name: "Quote", description: "Editorial pull-quote", bg: "#FAF8F5", height: 380 },
  { id: "contact", name: "Contact / Venue", description: "Location & timings", bg: "#0F172A", height: 480 },
  { id: "cta", name: "Call to Action", description: "Registration & tickets", bg: "#3B82F6", height: 400 },
  { id: "countdown", name: "Countdown", description: "Event countdown banner", bg: "#1E1B4B", height: 420 },
];

export function instantiateTemplate(tpl: BuiltinTemplate): SiteSection {
  const sec = createBlankArtboardSection(tpl.name);
  if (sec.artboards) {
    sec.artboards.mobile.height = tpl.height;
    sec.artboards.mobile.background = { color: tpl.bg };
    if (sec.artboards.desktop) {
      sec.artboards.desktop.height = tpl.height;
      sec.artboards.desktop.background = { color: tpl.bg };
    }
  }
  return sec;
}
