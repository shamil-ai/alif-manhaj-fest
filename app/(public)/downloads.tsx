import React, { useMemo, useState } from "react";
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  BookOpen,
  Calendar,
  Download,
  ExternalLink,
  FileText,
  Printer,
  RefreshCw,
  Trophy,
} from "@/components/ui/Icons";
import {
  getCategories,
  getGallery,
  getItems,
  getLeaderboard,
  getPublicNotifications,
  getSchedule,
} from "@/lib/api/publicApi";
import { downloadCsvFile, extractFirstUrl } from "@/lib/csvExport";
import { useSupabaseRealtime } from "@/lib/realtime";
import { SkeletonList } from "@/components/ui/SkeletonCard";
import { Footer } from "@/components/layout/Footer";
import { PublicPageCustomizer } from "@/components/site/PublicCustomSectionsBanner";

export default function DownloadsPage() {
  const queryClient = useQueryClient();
  const [printMode, setPrintMode] = useState<"none" | "programs" | "schedule">(
    "none"
  );

  useSupabaseRealtime(
    "public-downloads-rt",
    ["gallery", "notifications", "schedules", "items"],
    () => {
      queryClient.invalidateQueries({ queryKey: ["public-gallery"] });
      queryClient.invalidateQueries({ queryKey: ["public-notifications"] });
      queryClient.invalidateQueries({ queryKey: ["public-schedule"] });
      queryClient.invalidateQueries({ queryKey: ["public-items"] });
    }
  );

  const {
    data: gallery = [],
    isLoading: loadingGallery,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["public-gallery"],
    queryFn: () => getGallery(),
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ["public-notifications"],
    queryFn: getPublicNotifications,
  });

  const { data: items = [] } = useQuery({
    queryKey: ["public-items"],
    queryFn: () => getItems(),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["public-categories"],
    queryFn: getCategories,
  });

  const { data: schedules = [] } = useQuery({
    queryKey: ["public-schedule"],
    queryFn: () => getSchedule(),
  });

  const { data: leaderboard = [] } = useQuery({
    queryKey: ["public-leaderboard"],
    queryFn: getLeaderboard,
  });

  const brochureFiles = useMemo(
    () =>
      gallery.filter(
        (g) => (g.day_label ?? "").trim().toLowerCase() === "downloads"
      ),
    [gallery]
  );

  const catMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const triggerPrintMode = (mode: "programs" | "schedule") => {
    setPrintMode(mode);
    if (Platform.OS === "web" && typeof window !== "undefined") {
      setTimeout(() => {
        window.print();
      }, 180);
    }
  };

  const handleDownloadProgramsCsv = () => {
    downloadCsvFile(
      "alif-2k26-programs-list.csv",
      ["Code", "Program Name", "Category", "Type", "Format", "Max Participants"],
      items.map((it) => [
        it.code,
        it.name,
        catMap.get(it.category_id) ?? "General",
        it.item_type === "stage" ? "Stage" : "Off-Stage",
        it.is_group ? "Group" : "Individual",
        it.max_participants,
      ])
    );
  };

  const handleDownloadScheduleCsv = () => {
    downloadCsvFile(
      "alif-2k26-master-schedule.csv",
      ["Day", "Start Time", "End Time", "Stage", "Program", "Category", "Status"],
      schedules.map((sc) => [
        sc.day_label,
        new Date(sc.start_time).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        new Date(sc.end_time).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        sc.stage_name,
        sc.item_name,
        sc.category_name,
        sc.status.toUpperCase(),
      ])
    );
  };

  const handleDownloadStandingsCsv = () => {
    downloadCsvFile(
      "alif-2k26-team-standings.csv",
      ["Rank", "Team", "Code", "1st", "2nd", "3rd", "Total Points"],
      leaderboard.map((t, i) => [
        i + 1,
        t.team_name,
        t.team_code,
        t.first_count,
        t.second_count,
        t.third_count,
        t.total_points,
      ])
    );
  };

  const brochureColors = ["#0038FF", "#E6007E", "#FF5500", "#00A878"];

  return (
    <ScrollView
      className="flex-1 bg-[#FFFDF7]"
      contentContainerStyle={{ flexGrow: 1 }}
    >
      <PublicPageCustomizer slug="downloads">
        <View className="mx-auto w-full max-w-5xl px-4 sm:px-6 py-8 print:hidden">
          <View
            className="fest-glass-section rounded-[30px] p-5 sm:p-8 gap-8"
          >
            {/* Header */}
            <View className="flex-row flex-wrap items-end justify-between gap-4">
              <View>
                <Text className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#FF5500]">
                  • BROCHURES, RULES &amp; EXPORTS
                </Text>
                <Text className="mt-1 text-3xl sm:text-4xl font-black tracking-tight text-[#0F172A]">
                  Downloads Hub
                </Text>
                <Text className="mt-1 text-xs sm:text-sm text-[#475569]">
                  Official Alif 2k26 festival brochures, live program catalogs, and printable schedules
                </Text>
              </View>

              <Pressable
                onPress={() => refetch()}
                className="flex-row items-center gap-1.5 rounded-2xl border border-[#0038FF]/20 bg-white px-4 py-2 shadow-sm"
              >
                <RefreshCw size={13} color="#0038FF" />
                <Text className="text-xs font-extrabold text-[#0038FF]">
                  {isFetching ? "Syncing..." : "Refresh"}
                </Text>
              </Pressable>
            </View>

            {/* Live DB-Generated File-Share Downloads */}
            <View className="gap-3">
              <Text className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#0038FF]">
                Live Generated Exports ({items.length} Programs •{" "}
                {schedules.length} Stage Slots)
              </Text>
              <View className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Programs List */}
                <View
                  className="fest-squircle-card rounded-[24px] bg-white p-5 justify-between gap-4"
                >
                  <View className="gap-2.5">
                    <View
                      className="h-12 w-12 items-center justify-center rounded-2xl"
                      style={{ backgroundColor: "#0038FF" }}
                    >
                      <BookOpen size={22} color="#FFFFFF" />
                    </View>
                    <Text className="text-base font-extrabold text-[#0F172A]">
                      Programs Directory
                    </Text>
                    <Text className="text-xs leading-5 text-[#475569]">
                      Complete list of {items.length} stage &amp; off-stage
                      events across {categories.length} categories.
                    </Text>
                  </View>
                  <View className="flex-row flex-wrap gap-2">
                    <Pressable
                      onPress={handleDownloadProgramsCsv}
                      className="flex-row items-center gap-1.5 rounded-2xl bg-[#0038FF] px-3.5 py-2"
                    >
                      <Download size={13} color="#FFFFFF" />
                      <Text className="text-xs font-extrabold text-white">
                        CSV
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => triggerPrintMode("programs")}
                      className="flex-row items-center gap-1.5 rounded-2xl border border-[#0038FF]/20 bg-[#F1F5F9] px-3.5 py-2"
                    >
                      <Printer size={13} color="#0038FF" />
                      <Text className="text-xs font-bold text-[#0038FF]">
                        Print / PDF
                      </Text>
                    </Pressable>
                  </View>
                </View>

                {/* Master Schedule */}
                <View
                  className="fest-squircle-card rounded-[24px] bg-white p-5 justify-between gap-4"
                >
                  <View className="gap-2.5">
                    <View
                      className="h-12 w-12 items-center justify-center rounded-2xl"
                      style={{ backgroundColor: "#00A878" }}
                    >
                      <Calendar size={22} color="#FFFFFF" />
                    </View>
                    <Text className="text-base font-extrabold text-[#0F172A]">
                      Master Schedule
                    </Text>
                    <Text className="text-xs leading-5 text-[#475569]">
                      Chronological stage timetable ({schedules.length}{" "}
                      scheduled slots) ready for printing.
                    </Text>
                  </View>
                  <View className="flex-row flex-wrap gap-2">
                    <Pressable
                      onPress={handleDownloadScheduleCsv}
                      className="flex-row items-center gap-1.5 rounded-2xl bg-[#00A878] px-3.5 py-2"
                    >
                      <Download size={13} color="#FFFFFF" />
                      <Text className="text-xs font-extrabold text-white">
                        CSV
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => triggerPrintMode("schedule")}
                      className="flex-row items-center gap-1.5 rounded-2xl border border-[#00A878]/20 bg-[#F1F5F9] px-3.5 py-2"
                    >
                      <Printer size={13} color="#00A878" />
                      <Text className="text-xs font-bold text-[#00A878]">
                        Print / PDF
                      </Text>
                    </Pressable>
                  </View>
                </View>

                {/* Standings Sheet */}
                <View
                  className="fest-squircle-card rounded-[24px] bg-white p-5 justify-between gap-4"
                >
                  <View className="gap-2.5">
                    <View
                      className="h-12 w-12 items-center justify-center rounded-2xl"
                      style={{ backgroundColor: "#FF5500" }}
                    >
                      <Trophy size={22} color="#FFFFFF" />
                    </View>
                    <Text className="text-base font-extrabold text-[#0F172A]">
                      Team Standings
                    </Text>
                    <Text className="text-xs leading-5 text-[#475569]">
                      Live team leaderboard with 1st, 2nd, and 3rd place counts (
                      {leaderboard.length} teams).
                    </Text>
                  </View>
                  <View className="flex-row flex-wrap gap-2">
                    <Pressable
                      onPress={handleDownloadStandingsCsv}
                      className="flex-row items-center gap-1.5 rounded-2xl bg-[#FF5500] px-3.5 py-2"
                    >
                      <Download size={13} color="#FFFFFF" />
                      <Text className="text-xs font-extrabold text-white">
                        Download CSV
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            </View>

            {/* Official Brochures & Files (File-Share Cards, height: 76px) */}
            <View className="gap-3">
              <Text className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#E6007E]">
                Festival Brochures &amp; Rulebooks ({brochureFiles.length})
              </Text>

              {loadingGallery ? (
                <SkeletonList count={2} />
              ) : brochureFiles.length === 0 ? (
                <View className="rounded-[22px] border border-slate-200 bg-white p-6">
                  <Text className="text-xs text-[#475569]">
                    Brochures &amp; rulebooks uploaded by admins under Day Label{" "}
                    <Text className="font-bold text-[#0038FF]">downloads</Text>{" "}
                    appear here automatically.
                  </Text>
                </View>
              ) : (
                <View className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {brochureFiles.map((file, idx) => {
                    const iconBg =
                      brochureColors[idx % brochureColors.length];
                    return (
                      <Pressable
                        key={file.id}
                        onPress={() =>
                          Linking.openURL(file.public_url).catch(() => {})
                        }
                        className="fest-squircle-card flex-row items-center bg-white"
                        style={{
                          height: 76,
                          paddingHorizontal: 18,
                          paddingVertical: 14,
                          borderRadius: 22,
                          gap: 14,
                        }}
                      >
                        <View
                          className="items-center justify-center shrink-0"
                          style={{
                            width: 48,
                            height: 48,
                            borderRadius: 16,
                            backgroundColor: iconBg,
                          }}
                        >
                          <FileText size={22} color="#FFFFFF" />
                        </View>
                        <View className="flex-1 min-w-0">
                          <Text
                            className="text-sm font-extrabold text-[#0F172A]"
                            numberOfLines={1}
                          >
                            {file.title}
                          </Text>
                          <Text className="text-[11px] font-semibold text-[#64748B]">
                            {new Date(file.created_at).toLocaleDateString()} •
                            Official Document
                          </Text>
                        </View>
                        <View
                          className="items-center justify-center shrink-0"
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: 14,
                            backgroundColor: "#F1F5F9",
                          }}
                        >
                          <ExternalLink size={16} color="#0038FF" />
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>

            {/* Official Notices & Announcements */}
            <View className="gap-3">
              <Text className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#00A878]">
                Official Announcements &amp; Circulars ({notifications.length})
              </Text>

              {notifications.length === 0 ? (
                <View className="rounded-[22px] border border-slate-200 bg-white p-6">
                  <Text className="text-xs text-[#64748B]">
                    No active announcements published yet.
                  </Text>
                </View>
              ) : (
                <View className="gap-2.5">
                  {notifications.map((n) => {
                    const link = extractFirstUrl(n.body);
                    const isUrgent = n.priority === "urgent";
                    return (
                      <View
                        key={n.id}
                        className={`rounded-[22px] border p-4 gap-2 bg-white shadow-sm ${
                          isUrgent
                            ? "border-[#E6007E]/40"
                            : "border-slate-200/80"
                        }`}
                      >
                        <View className="flex-row items-center justify-between gap-2">
                          <View className="flex-row items-center gap-2 flex-1">
                            <Bell
                              size={14}
                              color={isUrgent ? "#E6007E" : "#00A878"}
                            />
                            <Text className="text-sm font-extrabold text-[#0F172A]">
                              {n.title}
                            </Text>
                          </View>
                          <View
                            className="rounded-full px-2.5 py-0.5"
                            style={{
                              backgroundColor: isUrgent
                                ? "rgba(230, 0, 126, 0.12)"
                                : "rgba(0, 168, 120, 0.12)",
                            }}
                          >
                            <Text
                              className="text-[10px] font-extrabold uppercase tracking-wider"
                              style={{
                                color: isUrgent ? "#E6007E" : "#00A878",
                              }}
                            >
                              {n.priority}
                            </Text>
                          </View>
                        </View>
                        <Text className="text-xs leading-5 text-[#475569]">
                          {n.body}
                        </Text>
                        {link && (
                          <Pressable
                            onPress={() =>
                              Linking.openURL(link).catch(() => {})
                            }
                            className="self-start flex-row items-center gap-1.5 rounded-xl bg-[#0038FF]/10 px-3 py-1.5"
                          >
                            <ExternalLink size={11} color="#0038FF" />
                            <Text className="text-[11px] font-bold text-[#0038FF]">
                              Open Attachment Link
                            </Text>
                          </Pressable>
                        )}
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Printable Clean Black-on-White Sheet (@media print) */}
        {printMode !== "none" && (
          <View className="mx-auto w-full max-w-5xl px-4 pb-8">
            <View className="rounded-2xl bg-white p-6 print-surface gap-4 shadow-md border border-slate-200">
              <View className="flex-row items-center justify-between border-b-2 border-black pb-3">
                <View>
                  <Text className="text-[11px] font-extrabold uppercase tracking-widest text-slate-700">
                    ALIF 2K26 — MANHAJ ART FIESTA
                  </Text>
                  <Text className="text-lg font-extrabold text-black">
                    {printMode === "programs"
                      ? `Official Programs Directory (${items.length})`
                      : `Official Master Schedule (${schedules.length})`}
                  </Text>
                </View>
                <Pressable
                  onPress={() => setPrintMode("none")}
                  className="rounded-xl bg-[#0038FF] px-3.5 py-1.5 print:hidden"
                >
                  <Text className="text-xs font-bold text-white">
                    Hide Print Sheet
                  </Text>
                </Pressable>
              </View>

              {printMode === "programs" ? (
                <View className="border border-black">
                  <View className="flex-row bg-slate-200 border-b border-black">
                    {["Code", "Program", "Category", "Type", "Format"].map(
                      (h) => (
                        <Text
                          key={h}
                          className="flex-1 p-2 text-[11px] font-extrabold text-black border-r border-black"
                        >
                          {h}
                        </Text>
                      )
                    )}
                  </View>
                  {items.map((it) => (
                    <View
                      key={it.id}
                      className="flex-row border-b border-slate-400 break-inside-avoid"
                    >
                      <Text className="flex-1 p-2 text-[11px] text-black border-r border-slate-400">
                        {it.code}
                      </Text>
                      <Text className="flex-1 p-2 text-[11px] font-semibold text-black border-r border-slate-400">
                        {it.name}
                      </Text>
                      <Text className="flex-1 p-2 text-[11px] text-black border-r border-slate-400">
                        {catMap.get(it.category_id) ?? "General"}
                      </Text>
                      <Text className="flex-1 p-2 text-[11px] text-black border-r border-slate-400">
                        {it.item_type === "stage" ? "Stage" : "Off-Stage"}
                      </Text>
                      <Text className="flex-1 p-2 text-[11px] text-black">
                        {it.is_group
                          ? `Group (${it.max_participants})`
                          : "Individual"}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : (
                <View className="border border-black">
                  <View className="flex-row bg-slate-200 border-b border-black">
                    {["Day", "Time", "Stage", "Program", "Category"].map(
                      (h) => (
                        <Text
                          key={h}
                          className="flex-1 p-2 text-[11px] font-extrabold text-black border-r border-black"
                        >
                          {h}
                        </Text>
                      )
                    )}
                  </View>
                  {schedules.map((sc) => (
                    <View
                      key={sc.schedule_id}
                      className="flex-row border-b border-slate-400 break-inside-avoid"
                    >
                      <Text className="flex-1 p-2 text-[11px] text-black border-r border-slate-400">
                        {sc.day_label}
                      </Text>
                      <Text className="flex-1 p-2 text-[11px] text-black border-r border-slate-400">
                        {new Date(sc.start_time).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </Text>
                      <Text className="flex-1 p-2 text-[11px] text-black border-r border-slate-400">
                        {sc.stage_name}
                      </Text>
                      <Text className="flex-1 p-2 text-[11px] font-semibold text-black border-r border-slate-400">
                        {sc.item_name}
                      </Text>
                      <Text className="flex-1 p-2 text-[11px] text-black">
                        {sc.category_name}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </View>
        )}

        <Footer />
      </PublicPageCustomizer>
    </ScrollView>
  );
}
