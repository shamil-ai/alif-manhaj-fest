import React from "react";
import { HeroSection } from "@/components/home/sections/HeroSection";
import { StatsSection } from "@/components/home/sections/StatsSection";
import { ThemeSection } from "@/components/home/sections/ThemeSection";
import { ScoreboardSection } from "@/components/home/sections/ScoreboardSection";
import { ScheduleSection } from "@/components/home/sections/ScheduleSection";
import { ResultsSection } from "@/components/home/sections/ResultsSection";
import { DownloadsGallerySection } from "@/components/home/sections/DownloadsGallerySection";
import { StoryPortalsSection } from "@/components/home/sections/StoryPortalsSection";

export type HomeSectionType =
  | "hero"
  | "stats"
  | "theme"
  | "scoreboard"
  | "schedule"
  | "results"
  | "downloads-gallery"
  | "story-portals";

export interface HomeSectionConfig {
  id: string;
  type: HomeSectionType;
  visible: boolean;
  props?: Record<string, unknown>;
}

export const HOME_SECTION_REGISTRY: Record<
  HomeSectionType,
  React.ComponentType<any>
> = {
  hero: HeroSection,
  stats: StatsSection,
  theme: ThemeSection,
  scoreboard: ScoreboardSection,
  schedule: ScheduleSection,
  results: ResultsSection,
  "downloads-gallery": DownloadsGallerySection,
  "story-portals": StoryPortalsSection,
};

export const DEFAULT_HOME_SECTIONS: HomeSectionConfig[] = [
  { id: "hero", type: "hero", visible: true },
  { id: "stats", type: "stats", visible: true },
  { id: "theme", type: "theme", visible: true },
];
