import React, { useMemo } from "react";
import { View, Text } from "react-native";
import { useQuery } from "@tanstack/react-query";
import Svg, { Circle, G } from "react-native-svg";
import {
  getAdminCandidates,
  getAdminJudges,
  getAdminResults,
  getAdminSchedules,
  getSystemEvents,
} from "@/lib/api/adminApi";
import { getCategories, getItems, getLeaderboard, getTeams } from "@/lib/api/publicApi";
import { SectionCard } from "./AdminPrimitives";

const DONUT_PALETTE = [
  "#22D3EE",
  "#10B981",
  "#D97706",
  "#E11D48",
  "#8B5CF6",
  "#3B82F6",
  "#14B8A6",
  "#F59E0B",
];

function DonutChart({
  title,
  slices,
}: {
  title: string;
  slices: Array<{ label: string; count: number; color: string }>;
}) {
  const total = slices.reduce((sum, s) => sum + s.count, 0);
  const radius = 52;
  const strokeWidth = 18;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;

  return (
    <View className="flex-1 rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-4 gap-3">
      <Text className="text-xs font-extrabold uppercase tracking-wider text-[#0038FF]">
        {title}
      </Text>
      {total === 0 ? (
        <Text className="text-xs text-[#64748B] py-6 text-center">
          No data recorded yet.
        </Text>
      ) : (
        <View className="flex-row flex-wrap items-center gap-4">
          <View className="relative h-[140px] w-[140px] items-center justify-center">
            <Svg width={140} height={140} viewBox="0 0 140 140">
              <G rotation="-90" origin="70, 70">
                <Circle
                  cx="70"
                  cy="70"
                  r={radius}
                  stroke="rgba(16, 185, 129, 0.14)"
                  strokeWidth={strokeWidth}
                  fill="none"
                />
                {slices.map((s) => {
                  const pct = s.count / total;
                  const dash = pct * circumference;
                  const gap = circumference - dash;
                  const offset = -cumulative * circumference;
                  cumulative += pct;
                  return (
                    <Circle
                      key={s.label}
                      cx="70"
                      cy="70"
                      r={radius}
                      stroke={s.color}
                      strokeWidth={strokeWidth}
                      strokeDasharray={`${dash} ${gap}`}
                      strokeDashoffset={offset}
                      strokeLinecap="butt"
                      fill="none"
                    />
                  );
                })}
              </G>
            </Svg>
            <View className="absolute items-center justify-center">
              <Text className="text-xl font-extrabold text-[#0F172A] tabular-nums">
                {total}
              </Text>
              <Text className="text-[10px] font-bold uppercase text-[#475569]">
                Total
              </Text>
            </View>
          </View>

          <View className="flex-1 min-w-[140px] gap-1.5">
            {slices.map((s) => (
              <View
                key={s.label}
                className="flex-row items-center justify-between gap-2"
              >
                <View className="flex-row items-center gap-2 flex-1 min-w-0">
                  <View
                    style={{ backgroundColor: s.color }}
                    className="h-2.5 w-2.5 rounded-full"
                  />
                  <Text
                    className="text-xs font-semibold text-[#334155]"
                    numberOfLines={1}
                  >
                    {s.label}
                  </Text>
                </View>
                <Text className="text-xs font-extrabold text-[#0F172A] tabular-nums">
                  {s.count} ({Math.round((s.count / total) * 100)}%)
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

export function OverviewSection() {
  const { data: categories = [] } = useQuery({
    queryKey: ["public-categories"],
    queryFn: getCategories,
  });
  const { data: items = [] } = useQuery({
    queryKey: ["public-items"],
    queryFn: () => getItems(),
  });
  const { data: teams = [] } = useQuery({
    queryKey: ["public-teams"],
    queryFn: getTeams,
  });
  const { data: candidates = [] } = useQuery({
    queryKey: ["admin-candidates"],
    queryFn: getAdminCandidates,
  });
  const { data: schedules = [] } = useQuery({
    queryKey: ["admin-schedules"],
    queryFn: getAdminSchedules,
  });
  const { data: judges = [] } = useQuery({
    queryKey: ["admin-judges"],
    queryFn: getAdminJudges,
  });
  const { data: results = [] } = useQuery({
    queryKey: ["admin-results"],
    queryFn: getAdminResults,
  });
  const { data: leaderboard = [] } = useQuery({
    queryKey: ["public-leaderboard"],
    queryFn: getLeaderboard,
  });
  const { data: events = [] } = useQuery({
    queryKey: ["admin-events"],
    queryFn: getSystemEvents,
  });

  const publishedCount = results.filter((r) => r.is_published).length;

  const stats = [
    { label: "Programs", value: items.length },
    { label: "Teams", value: teams.length },
    { label: "Candidates", value: candidates.length },
    { label: "Schedules", value: schedules.length },
    { label: "Judges", value: judges.length },
    { label: "Published Results", value: `${publishedCount}/${results.length}` },
  ];

  const categorySlices = useMemo(() => {
    const counts = new Map<string, number>();
    candidates.forEach((c) => {
      counts.set(c.category_id, (counts.get(c.category_id) ?? 0) + 1);
    });
    return categories
      .map((cat, idx) => ({
        label: cat.name,
        count: counts.get(cat.id) ?? 0,
        color: DONUT_PALETTE[idx % DONUT_PALETTE.length],
      }))
      .filter((s) => s.count > 0);
  }, [categories, candidates]);

  const teamSlices = useMemo(() => {
    const counts = new Map<string, number>();
    candidates.forEach((c) => {
      counts.set(c.team_id, (counts.get(c.team_id) ?? 0) + 1);
    });
    return teams
      .map((team, idx) => ({
        label: team.name,
        count: counts.get(team.id) ?? 0,
        color: team.color_hex || DONUT_PALETTE[idx % DONUT_PALETTE.length],
      }))
      .filter((s) => s.count > 0);
  }, [teams, candidates]);

  return (
    <View className="gap-5">
      <SectionCard
        title="Live Operations Overview"
        subtitle="Real-time counts, participation donuts & audit feed from Supabase"
      >
        <View className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {stats.map((st) => (
            <View
              key={st.label}
              className="rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-4 items-center"
            >
              <Text className="text-2xl font-extrabold text-[#0038FF] tabular-nums">
                {st.value}
              </Text>
              <Text className="mt-1 text-[11px] font-bold text-[#475569] text-center">
                {st.label}
              </Text>
            </View>
          ))}
        </View>

        <View className="mt-5 flex-col lg:flex-row gap-4">
          <DonutChart
            title="Participation by Category"
            slices={categorySlices}
          />
          <DonutChart title="Participation by Team" slices={teamSlices} />
        </View>
      </SectionCard>

      <View className="flex-col lg:flex-row gap-5">
        <View className="flex-1">
          <SectionCard title="Current Standings (Published + Grace)">
            <View className="gap-2.5">
              {leaderboard.map((row, idx) => (
                <View
                  key={row.team_id}
                  className="flex-row items-center justify-between rounded-xl border border-slate-200/70 bg-[#F8FAFC] px-4 py-2.5"
                >
                  <View className="flex-row items-center gap-2.5">
                    <View
                      style={{ backgroundColor: row.color_hex }}
                      className="h-7 w-7 items-center justify-center rounded-lg"
                    >
                      <Text className="text-[11px] font-extrabold text-white tabular-nums">
                        #{idx + 1}
                      </Text>
                    </View>
                    <Text className="text-sm font-bold text-[#0F172A]">
                      {row.team_name}
                    </Text>
                  </View>
                  <Text className="text-sm font-extrabold text-[#00A878] tabular-nums">
                    {row.total_points} pts
                  </Text>
                </View>
              ))}
            </View>
          </SectionCard>
        </View>

        <View className="flex-1">
          <SectionCard title="Recent System Events">
            {events.length === 0 ? (
              <Text className="text-xs text-[#64748B]">
                No audit events logged yet.
              </Text>
            ) : (
              <View className="gap-2">
                {events.slice(0, 10).map((ev) => (
                  <View
                    key={ev.id}
                    className="flex-row items-center justify-between rounded-xl border border-slate-200/70 bg-[#F8FAFC] px-3 py-2 gap-2"
                  >
                    <Text className="text-xs font-bold text-[#0038FF] flex-1">
                      {ev.event_type}
                    </Text>
                    <Text className="text-[11px] text-[#64748B] tabular-nums">
                      {new Date(ev.created_at).toLocaleString()}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </SectionCard>
        </View>
      </View>
    </View>
  );
}
