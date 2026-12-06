import React, { useMemo, useState } from "react";
import { Platform, View, Text, ScrollView, Pressable, TextInput, ViewStyle } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw, Search, X } from "@/components/ui/Icons";
import { getSchedule, getStages } from "@/lib/api";
import { useSupabaseRealtime } from "@/lib/realtime";
import { SkeletonList } from "@/components/ui/SkeletonCard";
import { Footer } from "@/components/layout/Footer";
import { PublicPageCustomizer } from "@/components/site/PublicCustomSectionsBanner";

function formatSessionDateTime(startIso: string, endIso: string) {
  const s = new Date(startIso);
  const e = new Date(endIso);
  const datePart = s.toLocaleDateString([], { month: "short", day: "numeric" });
  const t1 = s.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const t2 = e.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return `${datePart} • ${t1} – ${t2}`;
}

export default function SchedulePage() {
  const queryClient = useQueryClient();

  useSupabaseRealtime("public-schedule-rt", ["schedules"], () =>
    queryClient.invalidateQueries({ queryKey: ["public-schedule"] })
  );

  const [query, setQuery] = useState("");
  const [selectedDay, setSelectedDay] = useState<string>("all");
  const [selectedStage, setSelectedStage] = useState<string>("all");
  const [visibleLimit, setVisibleLimit] = useState(20);

  const { data: stages = [] } = useQuery({
    queryKey: ["public-stages"],
    queryFn: getStages,
  });

  const {
    data: schedules = [],
    isLoading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["public-schedule"],
    queryFn: () => getSchedule(),
  });

  const days = useMemo(
    () => Array.from(new Set(schedules.map((s) => s.day_label))),
    [schedules]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return schedules.filter((s) => {
      if (selectedDay !== "all" && s.day_label !== selectedDay) return false;
      if (selectedStage !== "all" && s.stage_id !== selectedStage) return false;
      if (q) {
        const hay = `${s.item_name} ${s.category_name} ${s.stage_name} ${s.day_label}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [schedules, selectedDay, selectedStage, query]);

  const statusBadge = (status: string) => {
    if (status === "live") {
      return {
        bg: "rgba(0, 168, 120, 0.14)",
        color: "#00A878",
        label: "ONGOING",
      };
    }
    if (status === "completed") {
      return {
        bg: "rgba(0, 56, 255, 0.12)",
        color: "#0038FF",
        label: "COMPLETED",
      };
    }
    if (status === "postponed") {
      return {
        bg: "rgba(230, 0, 126, 0.12)",
        color: "#E6007E",
        label: "POSTPONED",
      };
    }
    return {
      bg: "rgba(255, 85, 0, 0.12)",
      color: "#FF5500",
      label: "UPCOMING",
    };
  };

  return (
    <ScrollView
      className="flex-1 bg-[#FFFDF7]"
      contentContainerStyle={{ flexGrow: 1 }}
    >
      <PublicPageCustomizer slug="schedule">
        <View className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-8">
          <View
            className="fest-glass-section rounded-[30px] p-5 sm:p-8 gap-6"
          >
            {/* Header */}
            <View className="flex-row flex-wrap items-end justify-between gap-4">
              <View>
                <Text className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#00A878]">
                  • OFFICIAL FESTIVAL UPDATES
                </Text>
                <Text className="mt-1 text-3xl sm:text-4xl font-black tracking-tight text-[#0F172A]">
                  Schedule
                </Text>
              </View>

              <Pressable
                onPress={() => refetch()}
                className="flex-row items-center gap-1.5 rounded-2xl border border-[#0038FF]/20 bg-white px-4 py-2 shadow-sm"
              >
                <RefreshCw size={13} color="#0038FF" />
                <Text className="text-xs font-extrabold text-[#0038FF]">
                  {isFetching ? "Refreshing..." : "Refresh"}
                </Text>
              </Pressable>
            </View>

            {/* Search Bar */}
            <View
              className="flex-row items-center gap-2.5 rounded-[18px] bg-white px-4"
              style={{
                height: 48,
                borderWidth: 1.5,
                borderColor: "rgba(0, 56, 255, 0.18)",
              }}
            >
              <Search size={17} color="#0038FF" />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search program, category, or stage..."
                placeholderTextColor="#94A3B8"
                className="flex-1 text-sm font-medium text-[#0F172A] outline-none"
              />
              {query.length > 0 && (
                <Pressable onPress={() => setQuery("")}>
                  <X size={16} color="#64748B" />
                </Pressable>
              )}
            </View>

            {/* Day & Stage Filter Pills */}
            <View className="gap-2.5">
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                <Pressable
                  onPress={() => setSelectedDay("all")}
                  className={`rounded-[16px] px-4 py-2 border ${
                    selectedDay === "all"
                      ? "bg-[#0038FF] border-[#0038FF]"
                      : "bg-white border-slate-200"
                  }`}
                >
                  <Text
                    className={`text-xs font-extrabold ${
                      selectedDay === "all" ? "text-white" : "text-[#334155]"
                    }`}
                  >
                    All Days
                  </Text>
                </Pressable>
                {days.map((d) => (
                  <Pressable
                    key={d}
                    onPress={() => setSelectedDay(d)}
                    className={`rounded-[16px] px-4 py-2 border ${
                      selectedDay === d
                        ? "bg-[#0038FF] border-[#0038FF]"
                        : "bg-white border-slate-200"
                    }`}
                  >
                    <Text
                      className={`text-xs font-extrabold ${
                        selectedDay === d ? "text-white" : "text-[#334155]"
                      }`}
                    >
                      {d}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              {stages.length > 0 && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8 }}
                >
                  <Pressable
                    onPress={() => setSelectedStage("all")}
                    className={`rounded-[16px] px-3.5 py-1.5 border ${
                      selectedStage === "all"
                        ? "bg-[#00A878] border-[#00A878]"
                        : "bg-white border-slate-200"
                    }`}
                  >
                    <Text
                      className={`text-[11px] font-extrabold ${
                        selectedStage === "all" ? "text-white" : "text-[#334155]"
                      }`}
                    >
                      All Stages
                    </Text>
                  </Pressable>
                  {stages.map((st) => (
                    <Pressable
                      key={st.id}
                      onPress={() => setSelectedStage(st.id)}
                      className={`rounded-[16px] px-3.5 py-1.5 border ${
                        selectedStage === st.id
                          ? "bg-[#00A878] border-[#00A878]"
                          : "bg-white border-slate-200"
                      }`}
                    >
                      <Text
                        className={`text-[11px] font-extrabold ${
                          selectedStage === st.id
                            ? "text-white"
                            : "text-[#334155]"
                        }`}
                      >
                        {st.name}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              )}
            </View>

            {/* 2-Column Session Cards Grid */}
            {isLoading ? (
              <SkeletonList count={6} />
            ) : filtered.length === 0 ? (
              <View className="rounded-[24px] border border-slate-200 bg-white p-10 items-center">
                <Text className="text-sm font-semibold text-[#64748B]">
                  No scheduled sessions match your filter.
                </Text>
              </View>
            ) : (
              <>
                <View className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filtered.slice(0, visibleLimit).map((item, idx) => {
                    const badge = statusBadge(item.status);
                    return (
                      <View
                        key={item.schedule_id}
                        className="fest-squircle-card rounded-[24px] bg-white p-5 gap-2.5"
                        style={
                          Platform.OS === "web"
                            ? ({
                                borderLeftWidth: 5,
                                borderLeftColor: badge.color,
                                animation:
                                  "festFadeRise 420ms cubic-bezier(0.22, 1, 0.36, 1) both",
                                animationDelay: `${Math.min(idx, 12) * 45}ms`,
                              } as unknown as ViewStyle)
                            : {
                                borderLeftWidth: 5,
                                borderLeftColor: badge.color,
                              }
                        }
                      >
                        <View className="flex-row items-center justify-between gap-2">
                          <Text className="text-xs font-extrabold text-[#0038FF] tabular-nums">
                            {item.day_label} •{" "}
                            {formatSessionDateTime(
                              item.start_time,
                              item.end_time
                            )}
                          </Text>
                          <View
                            className="rounded-full px-2.5 py-0.5"
                            style={{ backgroundColor: badge.bg }}
                          >
                            <Text
                              className="text-[10px] font-extrabold"
                              style={{ color: badge.color }}
                            >
                              {badge.label}
                            </Text>
                          </View>
                        </View>

                        <Text className="text-lg font-extrabold text-[#0F172A]">
                          {item.item_name}
                        </Text>

                        <Text className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                          {item.category_name} • {item.stage_name}
                        </Text>
                      </View>
                    );
                  })}
                </View>

                {filtered.length > visibleLimit && (
                  <Pressable
                    onPress={() => setVisibleLimit((prev) => prev + 20)}
                    className="self-center rounded-2xl border border-[#0038FF]/20 bg-white px-6 py-2.5 shadow-sm"
                  >
                    <Text className="text-xs font-extrabold text-[#0038FF]">
                      Show More ({filtered.length - visibleLimit} remaining)
                    </Text>
                  </Pressable>
                )}
              </>
            )}
          </View>
        </View>

        <Footer />
      </PublicPageCustomizer>
    </ScrollView>
  );
}
