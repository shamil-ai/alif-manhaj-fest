import React, { Suspense, lazy, useMemo, useState } from "react";
import { View, Text, ScrollView, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { getAdminFestivals } from "@/lib/api/adminApi";
import { getActiveFestival } from "@/lib/api/publicApi";
import {
  isAdminRole,
  isLocalDevHost,
  isSuperAdminRole,
  useAuthStore,
} from "@/stores/useAuthStore";
import { DevSuperAdminButton } from "@/components/auth/DevSuperAdminButton";
import { PortalShell } from "@/components/layout/PortalShell";
import { FileText, Terminal, UserPlus } from "@/components/ui/Icons";
import { LazyFallback } from "@/components/ui/LazyFallback";

const OverviewSection = lazy(() =>
  import("@/components/admin/OverviewSection").then((m) => ({
    default: m.OverviewSection,
  }))
);
const FestivalSection = lazy(() =>
  import("@/components/admin/FestivalSection").then((m) => ({
    default: m.FestivalSection,
  }))
);
const ProgramsSection = lazy(() =>
  import("@/components/admin/ProgramsSection").then((m) => ({
    default: m.ProgramsSection,
  }))
);
const TeamsSection = lazy(() =>
  import("@/components/admin/TeamsSection").then((m) => ({
    default: m.TeamsSection,
  }))
);
const SchedulesSection = lazy(() =>
  import("@/components/admin/SchedulesSection").then((m) => ({
    default: m.SchedulesSection,
  }))
);
const CandidatesSection = lazy(() =>
  import("@/components/admin/CandidatesSection").then((m) => ({
    default: m.CandidatesSection,
  }))
);
const JudgesSection = lazy(() =>
  import("@/components/admin/JudgesSection").then((m) => ({
    default: m.JudgesSection,
  }))
);
const ResultsSection = lazy(() =>
  import("@/components/admin/ResultsSection").then((m) => ({
    default: m.ResultsSection,
  }))
);
const MediaAndUsersSection = lazy(() =>
  import("@/components/admin/MediaAndUsersSection").then((m) => ({
    default: m.MediaAndUsersSection,
  }))
);
const AdminReportsTab = lazy(() =>
  import("@/components/portals/admin/AdminReportsTab").then((m) => ({
    default: m.AdminReportsTab,
  }))
);
const AdminJsonTerminalTab = lazy(() =>
  import("@/components/portals/admin/AdminJsonTerminalTab").then((m) => ({
    default: m.AdminJsonTerminalTab,
  }))
);

type AdminTab =
  | "overview"
  | "festival"
  | "programs"
  | "teams"
  | "schedules"
  | "candidates"
  | "judges"
  | "results"
  | "media"
  | "reports"
  | "terminal";

export default function AdminPortalView() {
  const router = useRouter();
  const profile = useAuthStore((s) => s.profile);
  const isDevBypass = useAuthStore((s) => s.isDevBypass);
  const fullAdmin = isAdminRole(profile?.role_key);
  const isSuperAdmin =
    isSuperAdminRole(profile?.role_key) && profile?.is_active !== false;

  const { data: activeFestival } = useQuery({
    queryKey: ["public-festival"],
    queryFn: getActiveFestival,
  });
  const { data: allFestivals = [] } = useQuery({
    queryKey: ["admin-festivals"],
    queryFn: getAdminFestivals,
    enabled: Boolean(profile),
  });

  const festivalId =
    activeFestival?.id ||
    allFestivals[0]?.id ||
    "00000000-0000-4000-8000-000000000010";

  const tabs = useMemo(() => {
    const base: Array<{ id: AdminTab; label: string; adminOnly?: boolean }> = [
      { id: "overview", label: "Overview" },
      { id: "festival", label: "Festival & Branding", adminOnly: true },
      { id: "programs", label: "Programs & Rules", adminOnly: true },
      { id: "teams", label: "Teams", adminOnly: true },
      { id: "schedules", label: "Schedules & Stage Ops" },
      { id: "candidates", label: "Candidates & QR Cards" },
      { id: "judges", label: "Judges & Tokens", adminOnly: true },
      { id: "results", label: "Results & Grace", adminOnly: true },
      { id: "media", label: "Gallery & Users", adminOnly: true },
      { id: "reports", label: "Reports & Printouts", adminOnly: true },
      { id: "terminal", label: ">_ JSON Terminal", adminOnly: true },
    ];
    return base.filter((t) => fullAdmin || !t.adminOnly);
  }, [fullAdmin]);

  const [tab, setTab] = useState<AdminTab>("overview");

  return (
    <PortalShell
      title="Unified Festival Admin ERP"
      allowedRoles={[
        "super_admin",
        "festival_admin",
        "stage_manager",
        "announcer",
      ]}
    >
      <View className="border-b border-[#0038FF]/10 bg-white/85 px-4 py-3 gap-2.5 print:hidden">
        {(fullAdmin || (!isSuperAdmin && isLocalDevHost())) && (
          <View className="mx-auto w-full max-w-7xl flex-row flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
            {fullAdmin ? (
              <View className="flex-row flex-wrap items-center gap-1.5">
                <Text className="text-[11px] font-extrabold uppercase tracking-wider text-[#475569] mr-1">
                  Portal Switcher:
                </Text>
                {(
                  [
                    { label: "Admin", path: "/admin", current: true },
                    { label: "Judge", path: "/judge", current: false },
                    { label: "Team", path: "/team", current: false },
                    { label: "Candidate", path: "/candidate", current: false },
                  ] as const
                ).map((p) => (
                  <Pressable
                    key={p.path}
                    onPress={() => !p.current && router.push(p.path as never)}
                    className={`rounded-xl px-3 py-1 border ${
                      p.current
                        ? "bg-[#0038FF] border-[#0038FF]"
                        : "bg-[#F8FAFC] border-slate-200"
                    }`}
                  >
                    <Text
                      className={`text-[11px] font-extrabold ${
                        p.current ? "text-white" : "text-[#334155]"
                      }`}
                    >
                      {p.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : (
              <Text className="text-[11px] font-extrabold uppercase tracking-wider text-[#475569]">
                Stage Operations Mode
              </Text>
            )}

            <View className="flex-row flex-wrap items-center gap-2">
              {!isSuperAdmin && isLocalDevHost() && (
                <DevSuperAdminButton
                  compact
                  label="Dev Super Admin (Localhost)"
                />
              )}

              {fullAdmin && (
                <Text
                  className={`text-[11px] font-extrabold ${
                    isDevBypass && isLocalDevHost()
                      ? "text-amber-700"
                      : "text-[#00A878]"
                  }`}
                >
                  {isDevBypass && isLocalDevHost()
                    ? "Dev Super Admin (Localhost)"
                    : profile?.role_key === "super_admin"
                    ? "Super Admin Full Access"
                    : "Festival Admin Shared Access"}
                </Text>
              )}
            </View>
          </View>
        )}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
          className="mx-auto w-full max-w-7xl"
        >
          {tabs.map((item) => {
            const active = tab === item.id;
            const isTerminal = item.id === "terminal";
            const isReports = item.id === "reports";
            return (
              <Pressable
                key={item.id}
                onPress={() => setTab(item.id)}
                className={`flex-row items-center gap-1.5 rounded-2xl px-4 py-2 border ${
                  active
                    ? isTerminal
                      ? "bg-[#00A878] border-[#00A878]"
                      : "bg-[#0038FF] border-[#0038FF]"
                    : "bg-[#F8FAFC] border-slate-200"
                }`}
              >
                {isTerminal && (
                  <Terminal
                    size={13}
                    color={active ? "#FFFFFF" : "#00A878"}
                  />
                )}
                {isReports && (
                  <FileText
                    size={13}
                    color={active ? "#FFFFFF" : "#0038FF"}
                  />
                )}
                <Text
                  className={`text-xs font-extrabold ${
                    active ? "text-white" : "text-[#334155]"
                  }`}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
          {fullAdmin && (
            <Pressable
              onPress={() => setTab("media")}
              className="flex-row items-center gap-1.5 rounded-2xl bg-[#FFD100]/25 border border-[#FFD100] px-3.5 py-2"
            >
              <UserPlus size={13} color="#FF5500" />
              <Text className="text-xs font-extrabold text-[#FF5500]">
                + Add User / Admin
              </Text>
            </Pressable>
          )}
        </ScrollView>
      </View>

      <ScrollView className="flex-1">
        <View className="mx-auto w-full max-w-7xl px-4 py-6">
          <Suspense fallback={<LazyFallback label="Loading ERP section..." />}>
            {tab === "overview" && <OverviewSection />}
            {tab === "festival" && <FestivalSection />}
            {tab === "programs" && <ProgramsSection festivalId={festivalId} />}
            {tab === "teams" && <TeamsSection festivalId={festivalId} />}
            {tab === "schedules" && <SchedulesSection festivalId={festivalId} />}
            {tab === "candidates" && (
              <CandidatesSection festivalId={festivalId} />
            )}
            {tab === "judges" && <JudgesSection festivalId={festivalId} />}
            {tab === "results" && <ResultsSection festivalId={festivalId} />}
            {tab === "media" && <MediaAndUsersSection festivalId={festivalId} />}
            {tab === "reports" && <AdminReportsTab />}
            {tab === "terminal" && (
              <AdminJsonTerminalTab festivalId={festivalId} />
            )}
          </Suspense>
        </View>
      </ScrollView>
    </PortalShell>
  );
}
