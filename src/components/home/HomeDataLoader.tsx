import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Platform } from "react-native";
import { useRouter } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  HomeDataContextValue,
  HomeDataProvider,
  buildCalendarUrl,
  deriveActiveTeams,
  deriveLiveCounts,
  formatDateRange,
  getPortalAction,
} from "@/components/home/HomeDataContext";
import { FESTIVAL_CONFIG } from "@/config/festival";
import {
  cachePublicSnapshotLocally,
  getCategories,
  getGallery,
  getItems,
  getLeaderboard,
  getPublicHomeStats,
  getPublicNotifications,
  getPublicParticipants,
  getPublicSnapshot,
  getResults,
  getSchedule,
  getStages,
  getTeams,
  readCachedPublicSnapshot,
} from "@/lib/api/publicApi";
import { navigateWithCurtain } from "@/lib/curtain";
import { useSupabaseRealtime } from "@/lib/realtime";
import { useAuthStore } from "@/stores/useAuthStore";

/**
 * Fetches festival snapshot and shared public lists once and provides HomeDataContext.
 * Reused by both the public home page and the /editor stage preview.
 */
export function HomeDataLoader({
  children,
  enableRealtime = true,
}: {
  children: React.ReactNode;
  enableRealtime?: boolean;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const profile = useAuthStore((s) => s.profile);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const { data: snapshot } = useQuery({
    queryKey: ["public-snapshot"],
    queryFn: getPublicSnapshot,
    initialData: () => readCachedPublicSnapshot() ?? undefined,
    staleTime: 60_000,
  });

  const { data: homeStats } = useQuery({
    queryKey: ["public-home-stats"],
    queryFn: getPublicHomeStats,
    staleTime: 60_000,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["public-categories"],
    queryFn: getCategories,
    staleTime: 120_000,
  });

  const { data: dbTeams = [] } = useQuery({
    queryKey: ["public-teams"],
    queryFn: getTeams,
    staleTime: 120_000,
  });

  const { data: stages = [] } = useQuery({
    queryKey: ["public-stages"],
    queryFn: getStages,
    staleTime: 120_000,
  });

  const { data: items = [] } = useQuery({
    queryKey: ["public-items"],
    queryFn: () => getItems(),
    staleTime: 120_000,
  });

  const { data: fullResults } = useQuery({
    queryKey: ["public-results"],
    queryFn: () => getResults(),
    staleTime: 60_000,
  });

  const { data: fullSchedule } = useQuery({
    queryKey: ["public-schedule"],
    queryFn: () => getSchedule(),
    staleTime: 60_000,
  });

  const { data: fullLeaderboard } = useQuery({
    queryKey: ["public-leaderboard"],
    queryFn: getLeaderboard,
    staleTime: 60_000,
  });

  const { data: gallery = [] } = useQuery({
    queryKey: ["public-gallery"],
    queryFn: () => getGallery(),
    staleTime: 90_000,
  });

  const { data: participants = [] } = useQuery({
    queryKey: ["public-participants"],
    queryFn: getPublicParticipants,
    staleTime: 120_000,
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ["public-notifications"],
    queryFn: getPublicNotifications,
    staleTime: 60_000,
  });

  useSupabaseRealtime(
    enableRealtime ? "public-home-snapshot-rt" : "public-home-snapshot-noop",
    enableRealtime
      ? [
          "results",
          "result_entries",
          "grace_marks",
          "schedules",
          "teams",
          "festivals",
          "notifications",
          "gallery",
        ]
      : [],
    () => {
      if (!enableRealtime) return;
      queryClient.invalidateQueries({ queryKey: ["public-snapshot"] });
      queryClient.invalidateQueries({ queryKey: ["public-home-stats"] });
      queryClient.invalidateQueries({ queryKey: ["public-teams"] });
      queryClient.invalidateQueries({ queryKey: ["public-leaderboard"] });
      queryClient.invalidateQueries({ queryKey: ["public-results"] });
      queryClient.invalidateQueries({ queryKey: ["public-schedule"] });
      queryClient.invalidateQueries({ queryKey: ["public-notifications"] });
      queryClient.invalidateQueries({ queryKey: ["public-gallery"] });
    }
  );

  useEffect(() => {
    if (!snapshot) return;
    cachePublicSnapshotLocally(snapshot);
    queryClient.setQueryData(["public-festival"], snapshot.festival);
    queryClient.setQueryData(["public-leaderboard"], snapshot.leaderboard);
    queryClient.setQueryData(["public-results"], snapshot.results);
    queryClient.setQueryData(["public-schedule"], snapshot.schedules);
  }, [snapshot, queryClient]);

  const festival = snapshot?.festival;
  const portalAction = useMemo(
    () => getPortalAction(profile?.role_key),
    [profile?.role_key]
  );

  const resultsList = useMemo(
    () => fullResults ?? snapshot?.results ?? [],
    [fullResults, snapshot?.results]
  );
  const schedulesList = useMemo(
    () => fullSchedule ?? snapshot?.schedules ?? [],
    [fullSchedule, snapshot?.schedules]
  );
  const leaderboardList = useMemo(
    () => fullLeaderboard ?? snapshot?.leaderboard ?? [],
    [fullLeaderboard, snapshot?.leaderboard]
  );

  const activeTeams = useMemo(
    () => deriveActiveTeams(snapshot, dbTeams, leaderboardList),
    [snapshot, dbTeams, leaderboardList]
  );

  const targetStartIso =
    festival?.start_at || FESTIVAL_CONFIG.festival.startDateIso;
  const targetEndIso =
    festival?.end_at || FESTIVAL_CONFIG.festival.endDateIso;
  const venueLabel =
    festival?.venue_address || "Al Manhajul Hidaya Campus, Nediyiruppu";
  const dateRangeLabel = formatDateRange(targetStartIso, targetEndIso);
  const calendarUrl = useMemo(
    () =>
      buildCalendarUrl(
        "Alif 2k26 — Manhaj Art Fiesta",
        targetStartIso,
        targetEndIso,
        venueLabel,
        FESTIVAL_CONFIG.festival.description
      ),
    [targetStartIso, targetEndIso, venueLabel]
  );

  const liveCounts = useMemo(
    () =>
      deriveLiveCounts({
        homeStats,
        activeTeamsCount: activeTeams.length,
        participantsCount: participants.length,
        categoriesCount: categories.length,
        itemsCount: items.length,
        stagesCount: stages.length,
        resultsList,
        schedulesList,
      }),
    [
      homeStats,
      activeTeams.length,
      participants.length,
      categories.length,
      items.length,
      stages.length,
      resultsList,
      schedulesList,
    ]
  );

  const liveStagesCount = useMemo(
    () => schedulesList.filter((s) => s.status === "live").length,
    [schedulesList]
  );

  const features = snapshot?.features;
  const showScoreboard = features?.leaderboard !== false;
  const showPrograms = features?.programs !== false;
  const showSchedule = features?.schedule !== false;
  const showResults = features?.results !== false;
  const showDownloads = features?.downloads !== false;
  const showGallery = features?.gallery !== false;
  const showCandidateSearch = features?.candidate_search !== false;

  const handleRefreshAll = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["public-snapshot"] }),
        queryClient.invalidateQueries({ queryKey: ["public-leaderboard"] }),
        queryClient.invalidateQueries({ queryKey: ["public-results"] }),
        queryClient.invalidateQueries({ queryKey: ["public-schedule"] }),
      ]);
    } finally {
      setIsRefreshing(false);
    }
  }, [queryClient]);

  const scrollToSection = useCallback(
    (sectionId: string, fallbackHref: string, label: string) => {
      if (Platform.OS === "web" && typeof document !== "undefined") {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }
      }
      navigateWithCurtain(router, fallbackHref, label);
    },
    [router]
  );

  const value: HomeDataContextValue = useMemo(
    () => ({
      snapshot,
      festival,
      homeStats,
      activeTeams,
      results: resultsList,
      categories,
      schedules: schedulesList,
      stages,
      items,
      leaderboard: leaderboardList,
      gallery,
      participants,
      notifications,
      liveCounts,
      liveStagesCount,
      targetStartIso,
      targetEndIso,
      venueLabel,
      dateRangeLabel,
      calendarUrl,
      portalAction,
      features,
      showScoreboard,
      showPrograms,
      showSchedule,
      showResults,
      showDownloads,
      showGallery,
      showCandidateSearch,
      isRefreshing,
      onRefreshAll: handleRefreshAll,
      scrollToSection,
    }),
    [
      snapshot,
      festival,
      homeStats,
      activeTeams,
      resultsList,
      categories,
      schedulesList,
      stages,
      items,
      leaderboardList,
      gallery,
      participants,
      notifications,
      liveCounts,
      liveStagesCount,
      targetStartIso,
      targetEndIso,
      venueLabel,
      dateRangeLabel,
      calendarUrl,
      portalAction,
      features,
      showScoreboard,
      showPrograms,
      showSchedule,
      showResults,
      showDownloads,
      showGallery,
      showCandidateSearch,
      isRefreshing,
      handleRefreshAll,
      scrollToSection,
    ]
  );

  return <HomeDataProvider value={value}>{children}</HomeDataProvider>;
}
