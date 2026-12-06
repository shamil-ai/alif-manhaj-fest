import React, { useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TextStyle,
  View,
  ViewStyle,
} from "react-native";
import { useRouter } from "expo-router";
import {
  ArrowRight,
  Calendar,
  Clock,
  ListChecks,
  Mic2,
  Palette,
  Search,
  User,
  Users,
  X,
} from "@/components/ui/Icons";
import { useHomeData } from "@/components/home/HomeDataContext";
import { navigateWithCurtain } from "@/lib/curtain";

const CATEGORY_BORDER_PALETTE = [
  "#0038FF",
  "#E6007E",
  "#00A878",
  "#FF5500",
  "#FFD100",
  "#0D9488",
];

function formatTimeRange(startIso: string, endIso: string): string {
  const s = new Date(startIso);
  const e = new Date(endIso);
  if (Number.isNaN(s.getTime())) return "TBA";
  const datePart = s.toLocaleDateString([], { month: "short", day: "numeric" });
  const t1 = s.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const t2 = Number.isNaN(e.getTime())
    ? ""
    : ` – ${e.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  return `${datePart} • ${t1}${t2}`;
}

/**
 * Interactive Programs & Stage Schedule Widget Grid (#programs-section).
 */
export const ScheduleSection = React.memo(function ScheduleSection() {
  const router = useRouter();
  const {
    categories,
    schedules,
    stages,
    items,
    showPrograms,
    showSchedule,
  } = useHomeData();

  const [programMode, setProgramMode] = useState<"schedule" | "programs">(
    showSchedule ? "schedule" : "programs"
  );
  const [schedQuery, setSchedQuery] = useState("");
  const [selectedDay, setSelectedDay] = useState<string>("all");
  const [selectedStage, setSelectedStage] = useState<string>("all");
  const [selectedItemType, setSelectedItemType] = useState<
    "all" | "stage" | "off_stage"
  >("all");
  const [selectedProgCat, setSelectedProgCat] = useState<string>("all");

  const categoryColorMap = useMemo(() => {
    const m = new Map<string, string>();
    categories.forEach((c, idx) => {
      m.set(c.id, CATEGORY_BORDER_PALETTE[idx % CATEGORY_BORDER_PALETTE.length]);
    });
    return m;
  }, [categories]);

  const catNameMap = useMemo(() => {
    const m = new Map<string, string>();
    categories.forEach((c) => m.set(c.id, c.name));
    return m;
  }, [categories]);

  const days = useMemo(
    () => Array.from(new Set(schedules.map((s) => s.day_label).filter(Boolean))),
    [schedules]
  );

  const filteredSchedules = useMemo(() => {
    const q = schedQuery.trim().toLowerCase();
    return schedules
      .filter((s) => {
        if (selectedDay !== "all" && s.day_label !== selectedDay) return false;
        if (selectedStage !== "all" && s.stage_id !== selectedStage)
          return false;
        if (q) {
          const hay =
            `${s.item_name} ${s.category_name} ${s.stage_name} ${s.day_label}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .slice(0, 9);
  }, [schedules, selectedDay, selectedStage, schedQuery]);

  const filteredPrograms = useMemo(() => {
    const q = schedQuery.trim().toLowerCase();
    return items
      .filter((it) => {
        if (selectedProgCat !== "all" && it.category_id !== selectedProgCat)
          return false;
        if (selectedItemType !== "all" && it.item_type !== selectedItemType)
          return false;
        if (q) {
          const hay = `${it.name} ${it.name_ar ?? ""} ${it.code}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .slice(0, 9);
  }, [items, selectedProgCat, selectedItemType, schedQuery]);

  if (!showSchedule && !showPrograms) return null;

  return (
    <View
      nativeID="programs-section"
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
      <View className="flex-row flex-wrap items-center justify-between gap-4">
        <View>
          <Text className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#E6007E]">
            • STAGE &amp; COMPETITION DIRECTORY
          </Text>
          <Text
            className="mt-0.5 font-extrabold tracking-tight text-[#0F172A]"
            style={
              Platform.OS === "web"
                ? ({
                    fontSize: "clamp(1.35rem, 2.8vw, 1.9rem)",
                    fontWeight: "800",
                  } as unknown as TextStyle)
                : { fontSize: 24, fontWeight: "800" }
            }
          >
            Programs &amp; Stage Schedule
          </Text>
        </View>

        {showSchedule && showPrograms && (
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
                    backgroundColor: "#E6007E",
                    boxShadow: "0 4px 12px rgba(230, 0, 126, 0.25)",
                    transform:
                      programMode === "schedule"
                        ? "translateX(0%)"
                        : "translateX(100%)",
                    transition:
                      "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)",
                  } as unknown as ViewStyle
                }
              />
            )}
            <Pressable
              onPress={() => setProgramMode("schedule")}
              className={`relative z-10 px-4 h-full items-center justify-center rounded-[14px] ${
                Platform.OS !== "web" && programMode === "schedule"
                  ? "bg-[#E6007E]"
                  : ""
              }`}
              style={{ minWidth: 120 }}
            >
              <Text
                className={`text-xs font-extrabold ${
                  programMode === "schedule" ? "text-white" : "text-[#475569]"
                }`}
              >
                Stage Schedule
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setProgramMode("programs")}
              className={`relative z-10 px-4 h-full items-center justify-center rounded-[14px] ${
                Platform.OS !== "web" && programMode === "programs"
                  ? "bg-[#E6007E]"
                  : ""
              }`}
              style={{ minWidth: 120 }}
            >
              <Text
                className={`text-xs font-extrabold ${
                  programMode === "programs" ? "text-white" : "text-[#475569]"
                }`}
              >
                All Programs
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* Filter Controls Row: Live Search Input + Day & Stage / Type Filter Pills */}
      <View className="mt-5 flex-row flex-wrap items-center justify-between gap-3">
        <View
          className="flex-row items-center gap-2.5 bg-white px-4"
          style={
            Platform.OS === "web"
              ? ({
                  width: "min(100%, 340px)",
                  height: 46,
                  borderRadius: 18,
                  border: "1.5px solid rgba(0, 56, 255, 0.18)",
                } as unknown as ViewStyle)
              : {
                  width: "100%",
                  height: 46,
                  borderRadius: 18,
                  borderWidth: 1.5,
                  borderColor: "rgba(0, 56, 255, 0.18)",
                }
          }
        >
          <Search size={16} color="#0038FF" />
          <TextInput
            value={schedQuery}
            onChangeText={setSchedQuery}
            placeholder={
              programMode === "schedule"
                ? "Search stage, event, or category..."
                : "Search program title or code..."
            }
            placeholderTextColor="#94A3B8"
            className="flex-1 text-sm font-medium text-[#0F172A] outline-none"
          />
          {schedQuery.length > 0 && (
            <Pressable onPress={() => setSchedQuery("")}>
              <X size={15} color="#64748B" />
            </Pressable>
          )}
        </View>

        {programMode === "schedule" ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, alignItems: "center" }}
          >
            <Pressable
              onPress={() => setSelectedDay("all")}
              style={{ height: 40, borderRadius: 16 }}
              className={`justify-center px-4 border ${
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
                style={{ height: 40, borderRadius: 16 }}
                className={`justify-center px-4 border ${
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
            {stages.map((st) => (
              <Pressable
                key={st.id}
                onPress={() =>
                  setSelectedStage((prev) => (prev === st.id ? "all" : st.id))
                }
                style={{ height: 40, borderRadius: 16 }}
                className={`justify-center px-4 border ${
                  selectedStage === st.id
                    ? "bg-[#00A878] border-[#00A878]"
                    : "bg-white border-slate-200"
                }`}
              >
                <Text
                  className={`text-xs font-extrabold ${
                    selectedStage === st.id ? "text-white" : "text-[#334155]"
                  }`}
                >
                  {st.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, alignItems: "center" }}
          >
            {(
              [
                { id: "all", label: "All Events" },
                { id: "stage", label: "Stage" },
                { id: "off_stage", label: "Off-Stage" },
              ] as const
            ).map((t) => (
              <Pressable
                key={t.id}
                onPress={() => setSelectedItemType(t.id)}
                style={{ height: 40, borderRadius: 16 }}
                className={`justify-center px-4 border ${
                  selectedItemType === t.id
                    ? "bg-[#E6007E] border-[#E6007E]"
                    : "bg-white border-slate-200"
                }`}
              >
                <Text
                  className={`text-xs font-extrabold ${
                    selectedItemType === t.id ? "text-white" : "text-[#334155]"
                  }`}
                >
                  {t.label}
                </Text>
              </Pressable>
            ))}
            {categories.map((c) => (
              <Pressable
                key={c.id}
                onPress={() =>
                  setSelectedProgCat((prev) => (prev === c.id ? "all" : c.id))
                }
                style={{ height: 40, borderRadius: 16 }}
                className={`justify-center px-4 border ${
                  selectedProgCat === c.id
                    ? "bg-[#0038FF] border-[#0038FF]"
                    : "bg-white border-slate-200"
                }`}
              >
                <Text
                  className={`text-xs font-extrabold ${
                    selectedProgCat === c.id ? "text-white" : "text-[#334155]"
                  }`}
                >
                  {c.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        )}
      </View>

      {/* Program / Schedule Cards Grid */}
      {programMode === "schedule" ? (
        filteredSchedules.length === 0 ? (
          <View className="mt-5 rounded-[24px] bg-white p-8 items-center border border-slate-200">
            <Text className="text-xs font-semibold text-[#64748B]">
              No scheduled stage slots match your current filter.
            </Text>
          </View>
        ) : (
          <View
            style={
              Platform.OS === "web"
                ? ({
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fill, minmax(280px, 1fr))",
                    gap: 16,
                    marginTop: 20,
                  } as unknown as ViewStyle)
                : { gap: 14, marginTop: 18 }
            }
          >
            {filteredSchedules.map((ev, idx) => {
              const catColor = categoryColorMap.get(ev.category_id) ?? "#0038FF";
              const isLive = ev.status === "live";
              const isDone = ev.status === "completed";
              const badgeBg = isLive
                ? "#00A878"
                : isDone
                ? "#0038FF"
                : "#FF5500";
              const badgeLabel = isLive
                ? "ONGOING"
                : isDone
                ? "COMPLETED"
                : "UPCOMING";

              return (
                <View
                  key={ev.schedule_id}
                  className="fest-squircle-card fest-spring-press"
                  style={
                    Platform.OS === "web"
                      ? ({
                          borderRadius: 24,
                          padding: 20,
                          backgroundColor: "#FFFFFF",
                          borderLeftWidth: 5,
                          borderLeftColor: catColor,
                          animation:
                            "festFadeRise 420ms cubic-bezier(0.22, 1, 0.36, 1) both",
                          animationDelay: `${Math.min(idx, 10) * 45}ms`,
                        } as unknown as ViewStyle)
                      : {
                          borderRadius: 24,
                          padding: 20,
                          backgroundColor: "#FFFFFF",
                          borderLeftWidth: 5,
                          borderLeftColor: catColor,
                        }
                  }
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <View
                      className="rounded-full px-3 py-1"
                      style={{ backgroundColor: `${catColor}18` }}
                    >
                      <Text
                        style={{
                          fontSize: 11.5,
                          fontWeight: "700",
                          color: catColor === "#FFD100" ? "#B45309" : catColor,
                        }}
                      >
                        {ev.category_name}
                      </Text>
                    </View>
                    <View
                      className="flex-row items-center gap-1 rounded-full px-2.5 py-1"
                      style={{ backgroundColor: `${badgeBg}18` }}
                    >
                      {isLive && (
                        <View
                          className="h-1.5 w-1.5 rounded-full animate-pulse"
                          style={{ backgroundColor: badgeBg }}
                        />
                      )}
                      <Text
                        style={{
                          fontSize: 10.5,
                          fontWeight: "800",
                          color: badgeBg,
                        }}
                      >
                        {badgeLabel}
                      </Text>
                    </View>
                  </View>

                  <Text
                    className="text-[#0F172A]"
                    style={{
                      fontSize: 17.5,
                      fontWeight: "700",
                      marginTop: 10,
                      marginBottom: 6,
                    }}
                    numberOfLines={2}
                  >
                    {ev.item_name}
                  </Text>

                  <View className="mt-auto pt-2 flex-row items-center justify-between gap-2 border-t border-slate-100">
                    <View className="flex-row items-center gap-1.5 flex-1 min-w-0">
                      <Clock size={13} color="#475569" />
                      <Text
                        className="text-[#475569] font-semibold"
                        style={{ fontSize: 13 }}
                        numberOfLines={1}
                      >
                        {formatTimeRange(ev.start_time, ev.end_time)}
                      </Text>
                    </View>
                    <Text
                      className="text-[#0038FF] font-extrabold shrink-0"
                      style={{ fontSize: 12.5 }}
                    >
                      {ev.stage_name}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )
      ) : filteredPrograms.length === 0 ? (
        <View className="mt-5 rounded-[24px] bg-white p-8 items-center border border-slate-200">
          <Text className="text-xs font-semibold text-[#64748B]">
            No programs match your filter.
          </Text>
        </View>
      ) : (
        <View
          style={
            Platform.OS === "web"
              ? ({
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
                  gap: 16,
                  marginTop: 20,
                } as unknown as ViewStyle)
              : { gap: 14, marginTop: 18 }
          }
        >
          {filteredPrograms.map((item, idx) => {
            const catColor =
              categoryColorMap.get(item.category_id) ?? "#0038FF";
            const catName = catNameMap.get(item.category_id) ?? "General";
            return (
              <View
                key={item.id}
                className="fest-squircle-card fest-spring-press"
                style={
                  Platform.OS === "web"
                    ? ({
                        borderRadius: 24,
                        padding: 20,
                        backgroundColor: "#FFFFFF",
                        borderLeftWidth: 5,
                        borderLeftColor: catColor,
                        animation:
                          "festFadeRise 420ms cubic-bezier(0.22, 1, 0.36, 1) both",
                        animationDelay: `${Math.min(idx, 10) * 45}ms`,
                      } as unknown as ViewStyle)
                    : {
                        borderRadius: 24,
                        padding: 20,
                        backgroundColor: "#FFFFFF",
                        borderLeftWidth: 5,
                        borderLeftColor: catColor,
                      }
                }
              >
                <View className="flex-row items-center justify-between gap-2">
                  <View
                    className="rounded-full px-3 py-1"
                    style={{ backgroundColor: `${catColor}18` }}
                  >
                    <Text
                      style={{
                        fontSize: 11.5,
                        fontWeight: "700",
                        color: catColor === "#FFD100" ? "#B45309" : catColor,
                      }}
                    >
                      {catName} • {item.code}
                    </Text>
                  </View>
                  <View
                    className="flex-row items-center gap-1 rounded-full px-2.5 py-1"
                    style={{
                      backgroundColor:
                        item.item_type === "stage"
                          ? "rgba(0, 56, 255, 0.1)"
                          : "rgba(0, 168, 120, 0.12)",
                    }}
                  >
                    {item.item_type === "stage" ? (
                      <Mic2 size={11} color="#0038FF" />
                    ) : (
                      <Palette size={11} color="#00A878" />
                    )}
                    <Text
                      style={{
                        fontSize: 10.5,
                        fontWeight: "800",
                        color:
                          item.item_type === "stage" ? "#0038FF" : "#00A878",
                      }}
                    >
                      {item.item_type === "stage" ? "STAGE" : "OFF-STAGE"}
                    </Text>
                  </View>
                </View>

                <Text
                  className="text-[#0F172A]"
                  style={{
                    fontSize: 17.5,
                    fontWeight: "700",
                    marginTop: 10,
                    marginBottom: 4,
                  }}
                >
                  {item.name}
                </Text>
                {item.name_ar ? (
                  <Text className="font-ar text-sm text-[#FF5500]">
                    {item.name_ar}
                  </Text>
                ) : null}

                <View className="mt-2 pt-2 border-t border-slate-100 flex-row items-center gap-1.5">
                  {item.is_group ? (
                    <Users size={13} color="#475569" />
                  ) : (
                    <User size={13} color="#475569" />
                  )}
                  <Text
                    className="text-[#475569] font-semibold"
                    style={{ fontSize: 13 }}
                  >
                    {item.is_group
                      ? `Group Event (Max ${item.max_participants})`
                      : "Individual Event"}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      )}

      <View className="mt-5 flex-row flex-wrap justify-end gap-2.5">
        {showSchedule && (
          <Pressable
            onPress={() =>
              navigateWithCurtain(router, "/schedule", "Schedule")
            }
            className="flex-row items-center gap-1.5 rounded-2xl bg-[#00A878]/12 px-4 py-2"
          >
            <Calendar size={14} color="#00A878" />
            <Text className="text-xs font-extrabold text-[#00A878]">
              Full Stage Schedule
            </Text>
            <ArrowRight size={14} color="#00A878" />
          </Pressable>
        )}
        {showPrograms && (
          <Pressable
            onPress={() =>
              navigateWithCurtain(router, "/programs", "Programs")
            }
            className="flex-row items-center gap-1.5 rounded-2xl bg-[#E6007E]/10 px-4 py-2"
          >
            <ListChecks size={14} color="#E6007E" />
            <Text className="text-xs font-extrabold text-[#E6007E]">
              Browse All Programs ({items.length})
            </Text>
            <ArrowRight size={14} color="#E6007E" />
          </Pressable>
        )}
      </View>
    </View>
  );
});
