import React, { createContext, useContext } from "react";
import { FESTIVAL_CONFIG } from "@/config/festival";
import type {
  PublicHomeStats,
  PublicSnapshotPayload,
} from "@/lib/api/publicApi";
import { isStageOpsRole } from "@/stores/useAuthStore";
import type {
  Category,
  CompetitionItem,
  Festival,
  GalleryItem,
  NotificationItem,
  PublicCandidateSearchRow,
  PublicLeaderboardRow,
  PublicResultRow,
  PublicScheduleRow,
  RoleKey,
  Stage,
  Team,
} from "@/types/database";

export interface ActiveTeamDisplay {
  id: string;
  name: string;
  code: string;
  color: string;
  totalPoints: number;
  firstCount: number;
  secondCount: number;
  thirdCount: number;
}

export interface LiveCounts {
  teams: number;
  candidates: number;
  categories: number;
  programs: number;
  stages: number;
  days: number;
}

export interface PortalAction {
  href: string;
  label: string;
}

export interface HomeDataContextValue {
  snapshot: PublicSnapshotPayload | null | undefined;
  festival: Festival | undefined;
  homeStats: PublicHomeStats | undefined;
  activeTeams: ActiveTeamDisplay[];
  results: PublicResultRow[];
  categories: Category[];
  schedules: PublicScheduleRow[];
  stages: Stage[];
  items: CompetitionItem[];
  leaderboard: PublicLeaderboardRow[];
  gallery: GalleryItem[];
  participants: PublicCandidateSearchRow[];
  notifications: NotificationItem[];
  liveCounts: LiveCounts;
  liveStagesCount: number;
  targetStartIso: string;
  targetEndIso: string;
  venueLabel: string;
  dateRangeLabel: string;
  calendarUrl: string;
  portalAction: PortalAction;
  features: Record<string, boolean> | undefined;
  showScoreboard: boolean;
  showPrograms: boolean;
  showSchedule: boolean;
  showResults: boolean;
  showDownloads: boolean;
  showGallery: boolean;
  showCandidateSearch: boolean;
  isRefreshing: boolean;
  onRefreshAll: () => void;
  scrollToSection: (
    sectionId: string,
    fallbackHref: string,
    label: string
  ) => void;
}

export const SIGNATURE_TEAM_COLORS = [
  "#0038FF",
  "#E6007E",
  "#00A878",
  "#FF5500",
  "#FFD100",
  "#0D9488",
  "#0055FF",
];

export const DEFAULT_FALLBACK_TEAMS: ActiveTeamDisplay[] = [
  {
    id: "fallback-1",
    name: "DER ZENIX",
    code: "DZX",
    color: SIGNATURE_TEAM_COLORS[0],
    totalPoints: 0,
    firstCount: 0,
    secondCount: 0,
    thirdCount: 0,
  },
  {
    id: "fallback-2",
    name: "LO GLIFIX",
    code: "LGX",
    color: SIGNATURE_TEAM_COLORS[1],
    totalPoints: 0,
    firstCount: 0,
    secondCount: 0,
    thirdCount: 0,
  },
  {
    id: "fallback-3",
    name: "AL COGNIX",
    code: "ACX",
    color: SIGNATURE_TEAM_COLORS[2],
    totalPoints: 0,
    firstCount: 0,
    secondCount: 0,
    thirdCount: 0,
  },
  {
    id: "fallback-4",
    name: "EL CLARIX",
    code: "ECX",
    color: SIGNATURE_TEAM_COLORS[3],
    totalPoints: 0,
    firstCount: 0,
    secondCount: 0,
    thirdCount: 0,
  },
  {
    id: "fallback-5",
    name: "LA COSMIX",
    code: "LCX",
    color: SIGNATURE_TEAM_COLORS[4],
    totalPoints: 0,
    firstCount: 0,
    secondCount: 0,
    thirdCount: 0,
  },
];

export function formatDateRange(
  startIso?: string | null,
  endIso?: string | null
): string {
  if (!startIso) return "20 – 22 Dec 2026";
  const start = new Date(startIso);
  const end = endIso ? new Date(endIso) : null;
  if (Number.isNaN(start.getTime())) return "20 – 22 Dec 2026";
  const sDay = start.getDate();
  const sMonth = start.toLocaleDateString("en-US", { month: "short" });
  const sYear = start.getFullYear();
  if (!end || Number.isNaN(end.getTime())) return `${sDay} ${sMonth} ${sYear}`;
  const eDay = end.getDate();
  const eMonth = end.toLocaleDateString("en-US", { month: "short" });
  return sMonth === eMonth
    ? `${sDay} – ${eDay} ${sMonth} ${sYear}`
    : `${sDay} ${sMonth} – ${eDay} ${eMonth} ${sYear}`;
}

export function buildCalendarUrl(
  title: string,
  startIso: string,
  endIso: string,
  location: string,
  details: string
): string {
  const toCalUtc = (iso: string, fallback: string) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
      ? fallback
      : d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  };
  const dates = `${toCalUtc(startIso, "20261220T033000Z")}/${toCalUtc(
    endIso,
    "20261222T153000Z"
  )}`;
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates,
    location,
    details,
  }).toString()}`;
}

export function getPortalAction(roleKey?: RoleKey | null): PortalAction {
  if (!roleKey) return { href: "/login", label: "Portal Login" };
  if (isStageOpsRole(roleKey)) return { href: "/admin", label: "Admin Portal" };
  if (roleKey === "team_leader") return { href: "/team", label: "Team Portal" };
  if (roleKey === "judge") return { href: "/judge", label: "Judge Portal" };
  return { href: "/candidate", label: "My Portal" };
}

function isValidHex(color?: string | null): color is string {
  return Boolean(color && /^#[0-9a-fA-F]{6}$/.test(color.trim()));
}

export function deriveActiveTeams(
  snapshot: PublicSnapshotPayload | null | undefined,
  dbTeams: Team[],
  leaderboardList: PublicLeaderboardRow[]
): ActiveTeamDisplay[] {
  const snapshotTeams =
    ((snapshot as unknown as { teams?: Team[] } | null | undefined)?.teams ??
      []) as Team[];
  const mergedTeamList = dbTeams.length > 0 ? dbTeams : snapshotTeams;

  const lbById = new Map<string, PublicLeaderboardRow>();
  const lbByName = new Map<string, PublicLeaderboardRow>();
  leaderboardList.forEach((row) => {
    lbById.set(row.team_id, row);
    lbByName.set(row.team_name.trim().toUpperCase(), row);
  });

  const combined = new Map<string, ActiveTeamDisplay>();
  const seenNames = new Set<string>();

  leaderboardList.forEach((row, idx) => {
    const normName = row.team_name.trim().toUpperCase();
    if (combined.has(row.team_id) || seenNames.has(normName)) return;
    seenNames.add(normName);
    combined.set(row.team_id, {
      id: row.team_id,
      name: row.team_name,
      code: row.team_code,
      color: isValidHex(row.color_hex)
        ? row.color_hex
        : SIGNATURE_TEAM_COLORS[idx % SIGNATURE_TEAM_COLORS.length],
      totalPoints: Number(row.total_points ?? 0),
      firstCount: Number(row.first_count ?? 0),
      secondCount: Number(row.second_count ?? 0),
      thirdCount: Number(row.third_count ?? 0),
    });
  });

  mergedTeamList.forEach((team, idx) => {
    const normName = team.name.trim().toUpperCase();
    if (combined.has(team.id) || seenNames.has(normName)) return;
    seenNames.add(normName);
    const lb = lbById.get(team.id) ?? lbByName.get(normName);
    combined.set(team.id, {
      id: team.id,
      name: team.name,
      code: team.code,
      color: isValidHex(team.color_hex)
        ? team.color_hex
        : SIGNATURE_TEAM_COLORS[idx % SIGNATURE_TEAM_COLORS.length],
      totalPoints: Number(lb?.total_points ?? 0),
      firstCount: Number(lb?.first_count ?? 0),
      secondCount: Number(lb?.second_count ?? 0),
      thirdCount: Number(lb?.third_count ?? 0),
    });
  });

  const list = Array.from(combined.values());
  return list.length > 0 ? list : DEFAULT_FALLBACK_TEAMS;
}

export function deriveLiveCounts(params: {
  homeStats: PublicHomeStats | undefined;
  activeTeamsCount: number;
  participantsCount: number;
  categoriesCount: number;
  itemsCount: number;
  stagesCount: number;
  resultsList: PublicResultRow[];
  schedulesList: PublicScheduleRow[];
}): LiveCounts {
  const {
    homeStats,
    activeTeamsCount,
    participantsCount,
    categoriesCount,
    itemsCount,
    stagesCount,
    resultsList,
    schedulesList,
  } = params;

  const uniqueCatsFromResults = new Set(
    resultsList.map((r) => r.category_id).filter(Boolean)
  ).size;
  const uniqueCatsFromSchedules = new Set(
    schedulesList.map((s) => s.category_id).filter(Boolean)
  ).size;
  const uniqueItemsFromSnapshot = new Set([
    ...resultsList.map((r) => r.item_id),
    ...schedulesList.map((s) => s.item_id),
  ]).size;

  return {
    teams:
      homeStats?.teamsCount ||
      activeTeamsCount ||
      FESTIVAL_CONFIG.festival.stats.teams,
    candidates: homeStats?.candidatesCount || Math.max(participantsCount, 500),
    categories:
      categoriesCount ||
      Math.max(uniqueCatsFromResults, uniqueCatsFromSchedules) ||
      6,
    programs:
      homeStats?.itemsCount ||
      itemsCount ||
      uniqueItemsFromSnapshot ||
      FESTIVAL_CONFIG.festival.stats.programs,
    stages:
      homeStats?.stagesCount ||
      stagesCount ||
      FESTIVAL_CONFIG.festival.stats.stages,
    days: FESTIVAL_CONFIG.festival.stats.days || 3,
  };
}

const HomeDataContext = createContext<HomeDataContextValue | null>(null);

export function HomeDataProvider({
  value,
  children,
}: {
  value: HomeDataContextValue;
  children: React.ReactNode;
}) {
  return (
    <HomeDataContext.Provider value={value}>
      {children}
    </HomeDataContext.Provider>
  );
}

/**
 * Reads shared festival data fetched once on the public home page.
 */
export function useHomeData(): HomeDataContextValue {
  const ctx = useContext(HomeDataContext);
  if (!ctx) {
    throw new Error("useHomeData must be used inside HomeDataProvider");
  }
  return ctx;
}
