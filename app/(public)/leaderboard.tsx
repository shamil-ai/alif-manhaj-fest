import React, { useMemo, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  ViewStyle,
} from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Award, Medal, RefreshCw, Trophy, X } from "@/components/ui/Icons";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { getCategories, getLeaderboard, getResults } from "@/lib/api";
import { useSupabaseRealtime } from "@/lib/realtime";
import { SkeletonList } from "@/components/ui/SkeletonCard";
import { Footer } from "@/components/layout/Footer";
import { PublicPageCustomizer } from "@/components/site/PublicCustomSectionsBanner";
import { PublicResultRow } from "@/types/database";

const PODIUM_COLORS = ["#FFD100", "#0038FF", "#E6007E"] as const;
const RANK_BAR_COLORS = [
  "#FFD100",
  "#0038FF",
  "#E6007E",
  "#FF5500",
  "#00A878",
  "#0D9488",
  "#0055FF",
  "#FF1F8F",
];

const CANONICAL_CATEGORY_ORDER = [
  "Sub-Junior",
  "Junior",
  "Senior",
  "Nova",
  "Prime",
  "Spark",
  "Zenith",
  "General",
];

interface CategoryTopperRow {
  candidate_id: string;
  candidate_name: string;
  chest_number: string;
  team_name: string;
  team_code: string;
  team_color: string;
  category_id: string;
  category_name: string;
  total_points: number;
  first_count: number;
  second_count: number;
  third_count: number;
  results: PublicResultRow[];
}

function rankBadgeColor(idx: number): { bg: string; text: string } {
  if (idx === 0) return { bg: "#FFD100", text: "#0038FF" };
  if (idx === 1) return { bg: "#0038FF", text: "#FFFFFF" };
  return { bg: "#E6007E", text: "#FFFFFF" };
}

export default function LeaderboardPage() {
  const queryClient = useQueryClient();
  const [updatedAt, setUpdatedAt] = useState(() => new Date());
  const [selectedTopper, setSelectedTopper] =
    useState<CategoryTopperRow | null>(null);

  const {
    data: rows = [],
    isLoading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["public-leaderboard"],
    queryFn: async () => {
      const data = await getLeaderboard();
      setUpdatedAt(new Date());
      return data;
    },
  });

  const { data: results = [] } = useQuery({
    queryKey: ["public-results"],
    queryFn: () => getResults(),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["public-categories"],
    queryFn: getCategories,
  });

  useSupabaseRealtime(
    "public-leaderboard-rt",
    ["results", "result_entries", "grace_marks"],
    () => {
      queryClient.invalidateQueries({ queryKey: ["public-leaderboard"] });
      queryClient.invalidateQueries({ queryKey: ["public-results"] });
    }
  );

  const maxPoints = useMemo(
    () => Math.max(1, ...rows.map((r) => r.total_points)),
    [rows]
  );

  const categoryToppers = useMemo(() => {
    const byCategory = new Map<
      string,
      {
        category_id: string;
        category_name: string;
        sortOrder: number;
        candidates: Map<string, CategoryTopperRow>;
      }
    >();

    const catSortMap = new Map<string, number>();
    categories.forEach((c) => {
      catSortMap.set(c.id, c.sort_order);
    });

    results.forEach((r) => {
      if (!r.candidate_id) return;
      const catKey = r.category_id || r.category_name;
      if (!catKey) return;

      let catGroup = byCategory.get(catKey);
      if (!catGroup) {
        const canonicalIdx = CANONICAL_CATEGORY_ORDER.findIndex(
          (name) => name.toLowerCase() === r.category_name.trim().toLowerCase()
        );
        const sortOrder =
          canonicalIdx >= 0
            ? canonicalIdx
            : 100 + (catSortMap.get(r.category_id) ?? 99);

        catGroup = {
          category_id: r.category_id,
          category_name: r.category_name,
          sortOrder,
          candidates: new Map(),
        };
        byCategory.set(catKey, catGroup);
      }

      let cand = catGroup.candidates.get(r.candidate_id);
      if (!cand) {
        cand = {
          candidate_id: r.candidate_id,
          candidate_name: r.candidate_name,
          chest_number: r.chest_number ?? "—",
          team_name: r.team_name,
          team_code: r.team_code,
          team_color: r.team_color || "#00A878",
          category_id: r.category_id,
          category_name: r.category_name,
          total_points: 0,
          first_count: 0,
          second_count: 0,
          third_count: 0,
          results: [],
        };
        catGroup.candidates.set(r.candidate_id, cand);
      }

      cand.total_points += Number(r.points_awarded ?? 0);
      if (r.position === 1) cand.first_count += 1;
      else if (r.position === 2) cand.second_count += 1;
      else if (r.position === 3) cand.third_count += 1;
      cand.results.push(r);
    });

    return Array.from(byCategory.values())
      .map((group) => ({
        category_id: group.category_id,
        category_name: group.category_name,
        sortOrder: group.sortOrder,
        toppers: Array.from(group.candidates.values())
          .filter(
            (c) =>
              c.total_points > 0 ||
              c.first_count + c.second_count + c.third_count > 0
          )
          .sort((a, b) => {
            if (b.total_points !== a.total_points) {
              return b.total_points - a.total_points;
            }
            if (b.first_count !== a.first_count) {
              return b.first_count - a.first_count;
            }
            return b.second_count - a.second_count;
          })
          .slice(0, 3),
      }))
      .filter((g) => g.toppers.length > 0)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [results, categories]);

  const hhmm = updatedAt.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const top3 = rows.slice(0, 3);
  const restRows = rows.slice(3);

  return (
    <ScrollView
      className="flex-1 bg-[#FFFDF7]"
      contentContainerStyle={{ flexGrow: 1 }}
    >
      <PublicPageCustomizer slug="leaderboard">
        <View className="mx-auto w-full max-w-5xl px-4 sm:px-6 py-8">
          <View
            className="fest-glass-section rounded-[30px] p-5 sm:p-8 gap-8"
          >
            {/* Header */}
            <View className="flex-row flex-wrap items-end justify-between gap-4">
              <View>
                <Text className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#0038FF]">
                  • TEAM LEADERBOARD
                </Text>
                <Text className="mt-1 text-3xl sm:text-4xl font-black tracking-tight text-[#0F172A]">
                  Standings
                </Text>
              </View>

              <View className="flex-row items-center gap-2.5">
                <View className="flex-row items-center gap-1.5 rounded-2xl bg-[#00A878]/12 border border-[#00A878]/30 px-3.5 py-1.5">
                  <View className="h-2 w-2 rounded-full bg-[#00A878] animate-pulse" />
                  <Text className="text-xs font-bold text-[#00A878] tabular-nums">
                    Updated {hhmm}
                  </Text>
                </View>
                <Pressable
                  onPress={() => refetch()}
                  className="flex-row items-center gap-1.5 rounded-2xl border border-[#0038FF]/20 bg-white px-3.5 py-1.5 shadow-sm"
                >
                  <RefreshCw size={13} color="#0038FF" />
                  <Text className="text-xs font-extrabold text-[#0038FF]">
                    {isFetching ? "Syncing..." : "Refresh"}
                  </Text>
                </Pressable>
              </View>
            </View>

            {isLoading ? (
              <SkeletonList count={6} />
            ) : rows.length === 0 ? (
              <View className="rounded-[24px] border border-slate-200 bg-white p-10 items-center">
                <Text className="text-sm font-semibold text-[#64748B]">
                  No teams registered yet.
                </Text>
              </View>
            ) : (
              <View className="gap-4">
                {/* Top 3 Podium Bento Cards */}
                <View className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {top3.map((team, idx) => {
                    const accent = PODIUM_COLORS[idx % PODIUM_COLORS.length];
                    const pct = Math.max(
                      8,
                      Math.round((team.total_points / maxPoints) * 100)
                    );
                    return (
                      <View
                        key={team.team_id}
                        style={
                          Platform.OS === "web"
                            ? ({
                                animation:
                                  "festFadeRise 420ms cubic-bezier(0.22, 1, 0.36, 1) both",
                                animationDelay: `${idx * 55}ms`,
                              } as unknown as ViewStyle)
                            : undefined
                        }
                        className="fest-squircle-card rounded-[26px] bg-white p-5 gap-3"
                      >
                        <View
                          style={{
                            height: 6,
                            borderRadius: 999,
                            backgroundColor: accent,
                          }}
                        />
                        <View className="flex-row items-center gap-3">
                          <View
                            className="h-9 w-9 items-center justify-center rounded-xl"
                            style={{ backgroundColor: accent }}
                          >
                            <Text
                              className="text-xs font-black tabular-nums"
                              style={{
                                color: idx === 0 ? "#0038FF" : "#FFFFFF",
                              }}
                            >
                              #{idx + 1}
                            </Text>
                          </View>
                          <View className="flex-1 min-w-0">
                            <Text
                              className="text-base font-extrabold text-[#0F172A]"
                              numberOfLines={1}
                            >
                              {team.team_name}
                            </Text>
                            <Text className="text-[11px] font-bold text-[#64748B]">
                              {team.team_code} • {team.first_count}G •{" "}
                              {team.second_count}S • {team.third_count}B
                            </Text>
                          </View>
                        </View>
                        <AnimatedCounter
                          target={team.total_points}
                          suffix=" pts"
                          className="text-3xl font-black text-[#0F172A] tabular-nums"
                        />
                        <View className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                          <View
                            style={{
                              height: "100%",
                              width: `${pct}%`,
                              borderRadius: 999,
                              backgroundColor: accent,
                            }}
                          />
                        </View>
                      </View>
                    );
                  })}
                </View>

                {/* Remaining Teams */}
                {restRows.length > 0 && (
                  <View className="gap-2.5">
                    {restRows.map((team, idx) => {
                      const dotColor =
                        RANK_BAR_COLORS[(idx + 3) % RANK_BAR_COLORS.length];
                      return (
                        <View
                          key={team.team_id}
                          style={
                            Platform.OS === "web"
                              ? ({
                                  animation:
                                    "festFadeRise 400ms cubic-bezier(0.22, 1, 0.36, 1) both",
                                  animationDelay: `${Math.min(idx + 3, 12) * 45}ms`,
                                } as unknown as ViewStyle)
                              : undefined
                          }
                          className="fest-squircle-card flex-row items-center justify-between rounded-[18px] bg-white border border-slate-200/75 px-4 sm:px-5 py-3.5 shadow-sm"
                        >
                          <View className="flex-row items-center gap-3 flex-1 min-w-0 pr-3">
                            <Text className="text-xs font-black text-[#475569] w-6 tabular-nums">
                              #{idx + 4}
                            </Text>
                            <View
                              className="h-3 w-3 rounded-full"
                              style={{ backgroundColor: dotColor }}
                            />
                            <View className="flex-1 min-w-0">
                              <Text
                                className="text-sm sm:text-base font-extrabold uppercase tracking-wide text-[#0F172A]"
                                numberOfLines={1}
                              >
                                {team.team_name}
                              </Text>
                              <Text className="text-[11px] font-semibold text-[#64748B] tabular-nums">
                                {team.team_code} • 1st: {team.first_count} • 2nd:{" "}
                                {team.second_count} • 3rd: {team.third_count}
                              </Text>
                            </View>
                          </View>

                          <View className="rounded-xl bg-[#0038FF]/10 px-3.5 py-1.5">
                            <Text className="text-xs sm:text-sm font-extrabold text-[#0038FF] tabular-nums">
                              {team.total_points} pts
                            </Text>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>
            )}

            {/* Category Toppers Section (1st, 2nd, 3rd per Category) */}
            <View className="pt-4 border-t border-slate-200/80 gap-4">
              <View className="flex-row items-center justify-between flex-wrap gap-2">
                <View>
                  <Text className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#FF5500]">
                    • INDIVIDUAL STARS
                  </Text>
                  <Text className="mt-1 text-2xl sm:text-3xl font-black tracking-tight text-[#0F172A]">
                    Category Toppers
                  </Text>
                  <Text className="text-xs text-[#475569] mt-0.5">
                    Top 3 individual point scorers per category • Tap any candidate for medal breakdown
                  </Text>
                </View>
                <View className="flex-row items-center gap-1.5 rounded-2xl bg-[#FFD100]/25 px-3.5 py-1.5">
                  <Trophy size={13} color="#FF5500" />
                  <Text className="text-xs font-extrabold text-[#FF5500]">
                    {categoryToppers.length} Categories Active
                  </Text>
                </View>
              </View>

              {categoryToppers.length === 0 ? (
                <View className="rounded-[24px] border border-slate-200 bg-white p-8 items-center">
                  <Text className="text-xs font-semibold text-[#64748B]">
                    Category toppers will appear here as individual results are published.
                  </Text>
                </View>
              ) : (
                <View className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {categoryToppers.map((cat, cIdx) => (
                    <View
                      key={cat.category_id || cat.category_name}
                      style={
                        Platform.OS === "web"
                          ? ({
                              animation:
                                "festFadeRise 420ms cubic-bezier(0.22, 1, 0.36, 1) both",
                              animationDelay: `${Math.min(cIdx, 10) * 50}ms`,
                            } as unknown as ViewStyle)
                          : undefined
                      }
                      className="fest-squircle-card rounded-[26px] bg-white p-4 sm:p-5 gap-3"
                    >
                      <View className="flex-row items-center justify-between border-b border-slate-100 pb-2.5">
                        <Text className="text-sm font-black uppercase tracking-wider text-[#0038FF]">
                          {cat.category_name}
                        </Text>
                        <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#E6007E]">
                          Top {cat.toppers.length}
                        </Text>
                      </View>

                      <View className="gap-2">
                        {cat.toppers.map((topper, tIdx) => {
                          const badge = rankBadgeColor(tIdx);
                          return (
                            <Pressable
                              key={topper.candidate_id}
                              onPress={() => setSelectedTopper(topper)}
                              className="flex-row items-center justify-between rounded-2xl border border-slate-100 bg-[#F8FAFC] hover:border-[#0038FF]/35 px-3.5 py-2.5"
                            >
                              <View className="flex-row items-center gap-3 flex-1 min-w-0 pr-2">
                                <View
                                  style={{ backgroundColor: badge.bg }}
                                  className="h-8 w-8 items-center justify-center rounded-xl"
                                >
                                  <Text
                                    className="text-xs font-black tabular-nums"
                                    style={{ color: badge.text }}
                                  >
                                    #{tIdx + 1}
                                  </Text>
                                </View>
                                <View className="flex-1 min-w-0">
                                  <Text
                                    className="text-sm font-extrabold text-[#0F172A]"
                                    numberOfLines={1}
                                  >
                                    {topper.candidate_name}
                                  </Text>
                                  <Text
                                    className="text-[11px] font-semibold text-[#475569] tabular-nums"
                                    numberOfLines={1}
                                  >
                                    #{topper.chest_number} • {topper.team_name}{" "}
                                    ({topper.team_code})
                                  </Text>
                                </View>
                              </View>

                              <View className="items-end">
                                <View className="rounded-full bg-[#00A878]/15 px-2.5 py-1">
                                  <Text className="text-xs font-extrabold text-[#00A878] tabular-nums">
                                    {topper.total_points} pts
                                  </Text>
                                </View>
                                <Text className="mt-0.5 text-[10px] font-semibold text-[#64748B] tabular-nums">
                                  {topper.first_count}G • {topper.second_count}S
                                  • {topper.third_count}B
                                </Text>
                              </View>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Candidate Medal Breakdown Modal */}
        <Modal
          visible={selectedTopper !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setSelectedTopper(null)}
        >
          <View
            className="flex-1 items-center justify-center px-4"
            style={
              Platform.OS === "web"
                ? ({
                    backgroundColor: "rgba(241, 245, 249, 0.78)",
                    backdropFilter: "blur(12px)",
                  } as unknown as ViewStyle)
                : { backgroundColor: "rgba(241, 245, 249, 0.90)" }
            }
          >
            {selectedTopper && (
              <View className="w-full max-w-lg rounded-[30px] border border-white bg-white/95 p-5 sm:p-6 gap-4 shadow-2xl hero-enter">
                <View className="flex-row items-start justify-between gap-3 border-b border-slate-100 pb-3">
                  <View className="flex-1">
                    <Text className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#E6007E]">
                      {selectedTopper.category_name} • CHEST #
                      {selectedTopper.chest_number}
                    </Text>
                    <Text className="mt-1 text-xl font-black text-[#0F172A]">
                      {selectedTopper.candidate_name}
                    </Text>
                    <Text className="text-xs font-bold text-[#0038FF]">
                      {selectedTopper.team_name} ({selectedTopper.team_code})
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => setSelectedTopper(null)}
                    accessibilityLabel="Close medal breakdown"
                    className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-2"
                  >
                    <X size={16} color="#0F172A" />
                  </Pressable>
                </View>

                <View className="flex-row gap-2.5">
                  <View className="flex-1 rounded-2xl bg-[#0038FF]/10 p-3 items-center">
                    <Text className="text-xl font-black text-[#0038FF] tabular-nums">
                      {selectedTopper.total_points}
                    </Text>
                    <Text className="text-[10px] font-bold uppercase text-[#475569]">
                      Total Points
                    </Text>
                  </View>
                  <View className="flex-1 rounded-2xl bg-[#FFD100]/20 p-3 items-center">
                    <Text className="text-xl font-black text-[#FF5500] tabular-nums">
                      {selectedTopper.first_count} /{" "}
                      {selectedTopper.second_count} /{" "}
                      {selectedTopper.third_count}
                    </Text>
                    <Text className="text-[10px] font-bold uppercase text-[#475569]">
                      1st / 2nd / 3rd
                    </Text>
                  </View>
                </View>

                <ScrollView className="max-h-72">
                  <View className="gap-2">
                    {selectedTopper.results.map((r, i) => (
                      <View
                        key={`${r.result_id}-${i}`}
                        className="flex-row items-center justify-between rounded-2xl border border-slate-100 bg-[#F8FAFC] px-3.5 py-2.5"
                      >
                        <View className="flex-row items-center gap-2.5 flex-1 min-w-0 pr-2">
                          {r.position === 1 ? (
                            <Award size={16} color="#FF5500" />
                          ) : (
                            <Medal size={16} color="#00A878" />
                          )}
                          <View className="flex-1 min-w-0">
                            <Text
                              className="text-xs font-extrabold text-[#0F172A]"
                              numberOfLines={1}
                            >
                              {r.item_name}
                            </Text>
                            <Text className="text-[10px] text-[#475569]">
                              {r.position ? `Place #${r.position}` : "Grade Only"}
                              {r.grade ? ` • Grade ${r.grade}` : ""}
                              {r.total_marks !== null
                                ? ` • Marks ${r.total_marks}`
                                : ""}
                            </Text>
                          </View>
                        </View>
                        <View className="rounded-full bg-[#00A878]/15 px-2.5 py-1">
                          <Text className="text-xs font-extrabold text-[#00A878] tabular-nums">
                            +{r.points_awarded} pts
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                </ScrollView>
              </View>
            )}
          </View>
        </Modal>

        <Footer />
      </PublicPageCustomizer>
    </ScrollView>
  );
}
