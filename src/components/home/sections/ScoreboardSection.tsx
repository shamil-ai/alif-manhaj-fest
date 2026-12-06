import React, { useMemo, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from "react-native";
import { useRouter } from "expo-router";
import {
  ArrowRight,
  Award,
  Medal,
  RefreshCw,
  Trophy,
  X,
} from "@/components/ui/Icons";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { useHomeData } from "@/components/home/HomeDataContext";
import { navigateWithCurtain } from "@/lib/curtain";
import type { PublicResultRow } from "@/types/database";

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

const PODIUM_ACCENTS = ["#FFD100", "#0038FF", "#E6007E"] as const;

/**
 * Live Scoreboard, Team Standings Podium Bento Grid & Category Toppers Modal.
 */
export const ScoreboardSection = React.memo(function ScoreboardSection() {
  const router = useRouter();
  const {
    activeTeams,
    results,
    categories,
    showScoreboard,
    onRefreshAll,
    isRefreshing,
  } = useHomeData();

  const [scoreTab, setScoreTab] = useState<"standings" | "toppers">(
    "standings"
  );
  const [selectedTopperCat, setSelectedTopperCat] = useState<string>("all");
  const [selectedTopper, setSelectedTopper] =
    useState<CategoryTopperRow | null>(null);

  const maxPoints = useMemo(() => {
    const top = activeTeams.reduce((m, t) => Math.max(m, t.totalPoints), 0);
    return top > 0 ? top : 1;
  }, [activeTeams]);

  const categoryToppers = useMemo(() => {
    const byCat = new Map<
      string,
      {
        category_id: string;
        category_name: string;
        sortOrder: number;
        candidates: Map<string, CategoryTopperRow>;
      }
    >();
    const catSort = new Map<string, number>();
    categories.forEach((c) => catSort.set(c.id, c.sort_order));

    results.forEach((r) => {
      if (!r.candidate_id) return;
      const key = r.category_id || r.category_name;
      if (!key) return;
      let grp = byCat.get(key);
      if (!grp) {
        grp = {
          category_id: r.category_id,
          category_name: r.category_name,
          sortOrder: catSort.get(r.category_id) ?? 99,
          candidates: new Map(),
        };
        byCat.set(key, grp);
      }
      let cand = grp.candidates.get(r.candidate_id);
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
        grp.candidates.set(r.candidate_id, cand);
      }
      cand.total_points += Number(r.points_awarded ?? 0);
      if (r.position === 1) cand.first_count += 1;
      else if (r.position === 2) cand.second_count += 1;
      else if (r.position === 3) cand.third_count += 1;
      cand.results.push(r);
    });

    return Array.from(byCat.values())
      .map((g) => ({
        category_id: g.category_id,
        category_name: g.category_name,
        sortOrder: g.sortOrder,
        toppers: Array.from(g.candidates.values())
          .filter(
            (c) =>
              c.total_points > 0 ||
              c.first_count + c.second_count + c.third_count > 0
          )
          .sort(
            (a, b) =>
              b.total_points - a.total_points ||
              b.first_count - a.first_count ||
              b.second_count - a.second_count
          )
          .slice(0, 3),
      }))
      .filter((g) => g.toppers.length > 0)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [results, categories]);

  const visibleTopperGroups = useMemo(() => {
    if (selectedTopperCat === "all") return categoryToppers;
    return categoryToppers.filter((g) => g.category_id === selectedTopperCat);
  }, [categoryToppers, selectedTopperCat]);

  const top3Teams = activeTeams.slice(0, 3);
  const otherTeams = activeTeams.slice(3);

  if (!showScoreboard) return null;

  return (
    <>
      <View
        nativeID="scoreboard-section"
        className="fest-glass-section reveal-on-scroll mx-auto"
        style={
          Platform.OS === "web"
            ? ({
                width: "min(92%, 1160px)",
                marginBottom: 32,
                padding: "clamp(20px, 3.5vw, 34px)",
                borderRadius: 30,
              } as unknown as ViewStyle)
            : {
                width: "92%",
                maxWidth: 1160,
                marginBottom: 32,
                padding: 20,
                borderRadius: 30,
              }
        }
      >
        {/* Header & Sliding-Indicator Squircle Category Tabs */}
        <View className="flex-row flex-wrap items-center justify-between gap-4">
          <View className="flex-row flex-wrap items-center gap-3">
            <Text
              className="font-extrabold tracking-tight text-[#0F172A]"
              style={
                Platform.OS === "web"
                  ? ({
                      fontSize: "clamp(1.35rem, 2.8vw, 1.9rem)",
                      fontWeight: "800",
                    } as unknown as TextStyle)
                  : { fontSize: 24, fontWeight: "800" }
              }
            >
              Live Scoreboard
            </Text>

            <View className="flex-row items-center gap-1.5 rounded-full bg-[#00A878]/12 border border-[#00A878]/30 px-3 py-1">
              <View className="h-2 w-2 rounded-full bg-[#00A878] animate-pulse" />
              <Text className="text-[11px] font-extrabold uppercase tracking-wider text-[#00A878]">
                LIVE
              </Text>
            </View>
          </View>

          <View className="flex-row flex-wrap items-center gap-2">
            {/* Sliding Indicator Tab Pill */}
            <View
              className="relative flex-row items-center bg-[#F1F5F9] p-1 border border-slate-200/80"
              style={{ borderRadius: 18, height: 42 }}
            >
              {Platform.OS === "web" && (
                <View
                  pointerEvents="none"
                  style={
                    {
                      position: "absolute",
                      top: 4,
                      bottom: 4,
                      left: 4,
                      width: "calc(50% - 4px)",
                      borderRadius: 14,
                      backgroundColor: "#0038FF",
                      boxShadow: "0 4px 12px rgba(0, 56, 255, 0.25)",
                      transform:
                        scoreTab === "standings"
                          ? "translateX(0%)"
                          : "translateX(100%)",
                      transition:
                        "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)",
                    } as unknown as ViewStyle
                  }
                />
              )}
              <Pressable
                onPress={() => setScoreTab("standings")}
                className={`relative z-10 px-4 h-full items-center justify-center rounded-[14px] ${
                  Platform.OS !== "web" && scoreTab === "standings"
                    ? "bg-[#0038FF]"
                    : ""
                }`}
                style={{ minWidth: 120 }}
              >
                <Text
                  className={`text-xs font-extrabold ${
                    scoreTab === "standings" ? "text-white" : "text-[#475569]"
                  }`}
                >
                  Team Standings
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setScoreTab("toppers")}
                className={`relative z-10 px-4 h-full items-center justify-center rounded-[14px] ${
                  Platform.OS !== "web" && scoreTab === "toppers"
                    ? "bg-[#0038FF]"
                    : ""
                }`}
                style={{ minWidth: 120 }}
              >
                <Text
                  className={`text-xs font-extrabold ${
                    scoreTab === "toppers" ? "text-white" : "text-[#475569]"
                  }`}
                >
                  Category Toppers
                </Text>
              </Pressable>
            </View>

            <Pressable
              onPress={onRefreshAll}
              className="h-10 w-10 items-center justify-center rounded-[16px] bg-white border border-[#0038FF]/15 shadow-sm active:scale-[0.95]"
              accessibilityLabel="Refresh scoreboard"
            >
              <RefreshCw
                size={15}
                color={isRefreshing ? "#E6007E" : "#0038FF"}
              />
            </Pressable>
          </View>
        </View>

        {scoreTab === "standings" ? (
          <>
            {/* Top 3 Podium Bento Widgets */}
            <View
              style={
                Platform.OS === "web"
                  ? ({
                      display: "grid",
                      gridTemplateColumns:
                        "repeat(auto-fit, minmax(250px, 1fr))",
                      gap: 16,
                      marginVertical: 20,
                    } as unknown as ViewStyle)
                  : { gap: 14, marginVertical: 18 }
              }
            >
              {top3Teams.map((team, idx) => {
                const accent = PODIUM_ACCENTS[idx % PODIUM_ACCENTS.length];
                const pct = Math.max(
                  8,
                  Math.round((team.totalPoints / maxPoints) * 100)
                );
                const badgeTextColor = idx === 0 ? "#0038FF" : "#FFFFFF";
                return (
                  <Pressable
                    key={team.id}
                    onPress={() =>
                      navigateWithCurtain(router, "/leaderboard", "Scoreboard")
                    }
                    className="fest-squircle-card fest-spring-press overflow-hidden"
                    style={
                      Platform.OS === "web"
                        ? ({
                            borderRadius: 26,
                            padding: 20,
                            backgroundColor: "#FFFFFF",
                            animation:
                              "festFadeRise 420ms cubic-bezier(0.22, 1, 0.36, 1) both",
                            animationDelay: `${idx * 55}ms`,
                          } as unknown as ViewStyle)
                        : {
                            borderRadius: 26,
                            padding: 20,
                            backgroundColor: "#FFFFFF",
                          }
                    }
                  >
                    {/* Top 6px Color Accent Strip */}
                    <View
                      style={{
                        height: 6,
                        borderRadius: 999,
                        backgroundColor: accent,
                        marginBottom: 14,
                      }}
                    />

                    <View className="flex-row items-center justify-between gap-3">
                      <View className="flex-row items-center gap-3 flex-1 min-w-0">
                        <View
                          className="items-center justify-center shrink-0"
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: 12,
                            backgroundColor: accent,
                          }}
                        >
                          <Text
                            className="text-xs font-black tabular-nums"
                            style={{ color: badgeTextColor }}
                          >
                            #{idx + 1}
                          </Text>
                        </View>
                        <View className="flex-1 min-w-0">
                          <Text
                            className="text-[17px] font-extrabold text-[#0F172A] tracking-tight"
                            numberOfLines={1}
                          >
                            {team.name}
                          </Text>
                          <Text className="text-[11px] font-bold text-[#64748B]">
                            {team.code} • {team.firstCount}G •{" "}
                            {team.secondCount}S • {team.thirdCount}B
                          </Text>
                        </View>
                      </View>
                    </View>

                    <View className="mt-4 flex-row items-baseline justify-between">
                      <AnimatedCounter
                        target={team.totalPoints}
                        className="text-3xl sm:text-[34px] font-black text-[#0F172A] tabular-nums"
                      />
                      <Text
                        className="text-xs font-extrabold uppercase tracking-wider"
                        style={{
                          color: idx === 0 ? "#FF5500" : accent,
                        }}
                      >
                        Points
                      </Text>
                    </View>

                    {/* Animated Score Progress Bar (8px, border-radius: 999px) */}
                    <View
                      className="mt-3 w-full bg-slate-100 overflow-hidden"
                      style={{ height: 8, borderRadius: 999 }}
                    >
                      <View
                        style={
                          Platform.OS === "web"
                            ? ({
                                height: "100%",
                                width: `${pct}%`,
                                borderRadius: 999,
                                backgroundColor: accent,
                                transition:
                                  "width 900ms cubic-bezier(0.22, 1, 0.36, 1)",
                              } as unknown as ViewStyle)
                            : {
                                height: "100%",
                                width: `${pct}%`,
                                borderRadius: 999,
                                backgroundColor: accent,
                              }
                        }
                      />
                    </View>
                  </Pressable>
                );
              })}
            </View>

            {/* Additional Teams Compact Rows */}
            {otherTeams.length > 0 && (
              <View style={{ gap: 10 }}>
                {otherTeams.map((team, idx) => (
                  <Pressable
                    key={team.id}
                    onPress={() =>
                      navigateWithCurtain(router, "/leaderboard", "Scoreboard")
                    }
                    className="fest-squircle-card fest-spring-press flex-row items-center justify-between border border-slate-200/70 shadow-sm hover:border-[#0038FF]/30"
                    style={
                      Platform.OS === "web"
                        ? ({
                            height: 56,
                            paddingHorizontal: 18,
                            borderRadius: 18,
                            backgroundColor: "rgba(255, 255, 255, 0.86)",
                            animation:
                              "festFadeRise 400ms cubic-bezier(0.22, 1, 0.36, 1) both",
                            animationDelay: `${(idx + 3) * 48}ms`,
                          } as unknown as ViewStyle)
                        : {
                            height: 56,
                            paddingHorizontal: 18,
                            borderRadius: 18,
                            backgroundColor: "rgba(255, 255, 255, 0.82)",
                          }
                    }
                  >
                    <View className="flex-row items-center gap-3 flex-1 min-w-0 pr-3">
                      <Text className="text-xs font-black text-[#475569] w-6 tabular-nums">
                        #{idx + 4}
                      </Text>
                      <View
                        className="h-3 w-3 rounded-full shrink-0"
                        style={{ backgroundColor: team.color }}
                      />
                      <Text
                        className="text-sm font-extrabold text-[#0F172A] flex-1"
                        numberOfLines={1}
                      >
                        {team.name}
                      </Text>
                      <Text className="hidden sm:flex text-[11px] font-semibold text-[#64748B] tabular-nums">
                        {team.firstCount}G • {team.secondCount}S •{" "}
                        {team.thirdCount}B
                      </Text>
                    </View>

                    <View className="rounded-xl bg-[#0038FF]/10 px-3 py-1">
                      <Text className="text-xs font-extrabold text-[#0038FF] tabular-nums">
                        {team.totalPoints} pts
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            )}
          </>
        ) : (
          /* Category Toppers View Inside Scoreboard */
          <View className="mt-5 gap-4">
            {categoryToppers.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                <Pressable
                  onPress={() => setSelectedTopperCat("all")}
                  className={`rounded-[16px] px-4 py-2 border ${
                    selectedTopperCat === "all"
                      ? "bg-[#0038FF] border-[#0038FF]"
                      : "bg-white border-slate-200"
                  }`}
                >
                  <Text
                    className={`text-xs font-extrabold ${
                      selectedTopperCat === "all"
                        ? "text-white"
                        : "text-[#334155]"
                    }`}
                  >
                    All Categories
                  </Text>
                </Pressable>
                {categoryToppers.map((g) => (
                  <Pressable
                    key={g.category_id}
                    onPress={() => setSelectedTopperCat(g.category_id)}
                    className={`rounded-[16px] px-4 py-2 border ${
                      selectedTopperCat === g.category_id
                        ? "bg-[#0038FF] border-[#0038FF]"
                        : "bg-white border-slate-200"
                    }`}
                  >
                    <Text
                      className={`text-xs font-extrabold ${
                        selectedTopperCat === g.category_id
                          ? "text-white"
                          : "text-[#334155]"
                      }`}
                    >
                      {g.category_name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}

            {visibleTopperGroups.length === 0 ? (
              <View className="rounded-[24px] bg-white p-8 items-center border border-slate-200">
                <Text className="text-xs font-semibold text-[#64748B]">
                  Category toppers will appear here as individual results are
                  published.
                </Text>
              </View>
            ) : (
              <View className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {visibleTopperGroups.map((cat) => (
                  <View
                    key={cat.category_id || cat.category_name}
                    className="rounded-[24px] bg-white border border-slate-200/80 p-4 sm:p-5 gap-3 shadow-sm"
                  >
                    <View className="flex-row items-center justify-between border-b border-slate-100 pb-2.5">
                      <Text className="text-sm font-black uppercase tracking-wider text-[#0038FF]">
                        {cat.category_name}
                      </Text>
                      <View className="rounded-full bg-[#FFD100]/25 px-2.5 py-0.5">
                        <Text className="text-[10px] font-extrabold uppercase text-[#FF5500]">
                          Top {cat.toppers.length}
                        </Text>
                      </View>
                    </View>
                    <View className="gap-2">
                      {cat.toppers.map((topper, tIdx) => {
                        const rankColor =
                          PODIUM_ACCENTS[tIdx % PODIUM_ACCENTS.length];
                        return (
                          <Pressable
                            key={topper.candidate_id}
                            onPress={() => setSelectedTopper(topper)}
                            className="flex-row items-center justify-between rounded-2xl border border-slate-100 bg-[#F8FAFC] hover:border-[#0038FF]/30 px-3.5 py-2.5"
                          >
                            <View className="flex-row items-center gap-3 flex-1 min-w-0 pr-2">
                              <View
                                style={{ backgroundColor: rankColor }}
                                className="h-8 w-8 items-center justify-center rounded-xl"
                              >
                                <Text
                                  className="text-xs font-black tabular-nums"
                                  style={{
                                    color: tIdx === 0 ? "#0038FF" : "#FFFFFF",
                                  }}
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
                                  #{topper.chest_number} • {topper.team_name} (
                                  {topper.team_code})
                                </Text>
                              </View>
                            </View>
                            <View className="items-end">
                              <View className="rounded-full bg-[#00A878]/15 px-2.5 py-0.5">
                                <Text className="text-xs font-extrabold text-[#00A878] tabular-nums">
                                  {topper.total_points} pts
                                </Text>
                              </View>
                              <Text className="mt-0.5 text-[10px] font-bold text-[#64748B] tabular-nums">
                                {topper.first_count}G • {topper.second_count}S •{" "}
                                {topper.third_count}B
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
        )}

        <View className="mt-5 flex-row justify-end">
          <Pressable
            onPress={() =>
              navigateWithCurtain(router, "/leaderboard", "Scoreboard")
            }
            className="flex-row items-center gap-1.5 rounded-2xl bg-[#0038FF]/10 px-4 py-2 hover:bg-[#0038FF]/15"
          >
            <Trophy size={14} color="#0038FF" />
            <Text className="text-xs font-extrabold text-[#0038FF]">
              Open Full Leaderboard &amp; Toppers
            </Text>
            <ArrowRight size={14} color="#0038FF" />
          </Pressable>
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
                  backgroundColor: "rgba(241, 245, 249, 0.72)",
                  backdropFilter: "blur(12px)",
                } as unknown as ViewStyle)
              : { backgroundColor: "rgba(241, 245, 249, 0.88)" }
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
                    {selectedTopper.first_count} / {selectedTopper.second_count}{" "}
                    / {selectedTopper.third_count}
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
    </>
  );
});
