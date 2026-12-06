import React, { useMemo, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  ViewStyle,
} from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Award,
  Calendar,
  Gavel,
  Plus,
  Search,
  Shield,
  User,
  UserCheck,
  Users,
  X,
} from "@/components/ui/Icons";
import {
  AlifCrestEmblem,
  FindMeRingBadge,
  TeamGeometricMark,
} from "@/components/ui/AlifEmblems";
import { useHomeData } from "@/components/home/HomeDataContext";
import { navigateWithCurtain } from "@/lib/curtain";
import {
  getCandidateProfile,
  searchCandidates,
} from "@/lib/api/publicApi";

/**
 * Custom platform modules: Tilted Marquee, Find Me Lookup, Houses & Role Portals Hub (#portals-section).
 */
export const StoryPortalsSection = React.memo(function StoryPortalsSection() {
  const router = useRouter();
  const {
    activeTeams,
    participants,
    portalAction,
    showCandidateSearch,
  } = useHomeData();

  const [findQuery, setFindQuery] = useState("");
  const [candModalTarget, setCandModalTarget] = useState<{
    slug: string | null;
    full_name: string;
    chest_number: string;
    team_name: string;
    team_code: string;
    category_name: string;
  } | null>(null);

  const { data: searchMatches = [] } = useQuery({
    queryKey: ["public-candidates-home", findQuery],
    queryFn: () => searchCandidates(findQuery),
    enabled: findQuery.trim().length > 0,
  });

  const { data: candDetail, isLoading: loadingCandDetail } = useQuery({
    queryKey: ["public-candidate-detail", candModalTarget?.slug],
    queryFn: () =>
      candModalTarget?.slug
        ? getCandidateProfile(candModalTarget.slug)
        : Promise.resolve(null),
    enabled: Boolean(candModalTarget?.slug),
  });

  const marqueeBlueTokens = useMemo(() => {
    const names = activeTeams.map((t, idx) => ({
      label: t.name.toUpperCase(),
      color: "#FFD100",
      iconIdx: idx,
    }));
    const base = [
      { label: "ALIF 2K26", color: "#FFD100", iconIdx: 0 },
      { label: "MANHAJ ART FIESTA", color: "#FFFFFF", iconIdx: 2 },
      ...names,
    ];
    return [...base, ...base];
  }, [activeTeams]);

  const marqueeSunTokens = useMemo(() => {
    const names = activeTeams.map((t, idx) => ({
      label: t.name.toUpperCase(),
      color: t.color,
      iconIdx: idx + 1,
    }));
    const base = [
      { label: "ELOQUENCE & ART", color: "#0038FF", iconIdx: 4 },
      { label: "NEDIYIRUPPU CAMPUS", color: "#E6007E", iconIdx: 3 },
      ...names,
    ];
    return [...base, ...base];
  }, [activeTeams]);

  const displayedFindCandidates = useMemo(
    () =>
      findQuery.trim().length > 0
        ? searchMatches.slice(0, 6)
        : participants.slice(0, 6),
    [findQuery, searchMatches, participants]
  );

  return (
    <>
      <View
        nativeID="portals-section"
        className="fest-glass-section reveal-on-scroll mx-auto gap-8"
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
        {/* Vibrant Light Tilted Dual-Ribbon Marquee */}
        <View className="w-full overflow-hidden rounded-[22px] py-2">
          <View
            className="bg-[#0038FF] py-2 shadow-md overflow-hidden"
            style={{
              width: "108%",
              marginLeft: "-4%",
              transform: [{ rotate: "-1.4deg" }],
            }}
          >
            <View className="alif-marquee-track-left flex-row items-center">
              {marqueeBlueTokens.map((item, idx) => (
                <View
                  key={`blue-${idx}`}
                  className="flex-row items-center gap-3.5 px-4"
                >
                  <Text className="text-xs sm:text-sm font-black uppercase tracking-[0.2em] text-white">
                    {item.label}
                  </Text>
                  <TeamGeometricMark
                    index={item.iconIdx}
                    color={item.color}
                    size={15}
                  />
                </View>
              ))}
            </View>
          </View>

          <View
            className="-mt-1.5 bg-[#FFD100] py-2 shadow-sm overflow-hidden"
            style={{
              width: "108%",
              marginLeft: "-4%",
              transform: [{ rotate: "1.2deg" }],
            }}
          >
            <View className="alif-marquee-track-right flex-row items-center">
              {marqueeSunTokens.map((item, idx) => (
                <View
                  key={`sun-${idx}`}
                  className="flex-row items-center gap-3.5 px-4"
                >
                  <Text className="text-xs sm:text-sm font-black uppercase tracking-[0.2em] text-[#0F172A]">
                    {item.label}
                  </Text>
                  <TeamGeometricMark
                    index={item.iconIdx}
                    color={item.color}
                    size={15}
                  />
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Find Me — Inline Candidate Quick Lookup */}
        {showCandidateSearch && (
          <View
            nativeID="find-me-section"
            className="rounded-[26px] bg-white border border-[#0038FF]/12 p-5 gap-4 shadow-sm"
          >
            <View className="flex-row flex-wrap items-center justify-between gap-3">
              <View className="flex-row items-center gap-2.5">
                <FindMeRingBadge size={26} />
                <View>
                  <Text className="text-lg font-black text-[#0F172A]">
                    Find Me
                  </Text>
                  <Text className="text-xs font-semibold text-[#64748B]">
                    Chest no. or name lookup
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={() =>
                  navigateWithCurtain(router, "/candidate-search", "Find Me")
                }
                className="flex-row items-center gap-1.5 rounded-2xl bg-[#0038FF]/10 px-4 py-2"
              >
                <UserCheck size={13} color="#0038FF" />
                <Text className="text-xs font-extrabold text-[#0038FF]">
                  Open Full Directory
                </Text>
                <ArrowRight size={13} color="#0038FF" />
              </Pressable>
            </View>

            <View
              className="flex-row items-center gap-2.5 bg-[#F8FAFC] px-4"
              style={{
                height: 46,
                borderRadius: 18,
                borderWidth: 1.5,
                borderColor: "rgba(0, 56, 255, 0.16)",
              }}
            >
              <Search size={16} color="#0038FF" />
              <TextInput
                value={findQuery}
                onChangeText={setFindQuery}
                placeholder="Enter chest number (e.g. 101) or candidate name..."
                placeholderTextColor="#94A3B8"
                className="flex-1 text-sm font-medium text-[#0F172A] outline-none"
              />
              {findQuery.length > 0 && (
                <Pressable onPress={() => setFindQuery("")}>
                  <X size={15} color="#64748B" />
                </Pressable>
              )}
            </View>

            {displayedFindCandidates.length > 0 && (
              <View className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {displayedFindCandidates.map((cand) => (
                  <Pressable
                    key={cand.id}
                    onPress={() =>
                      setCandModalTarget({
                        slug: cand.slug,
                        full_name: cand.full_name,
                        chest_number: cand.chest_number,
                        team_name: cand.team_name,
                        team_code: cand.team_code,
                        category_name: cand.category_name,
                      })
                    }
                    className="flex-row items-center justify-between rounded-2xl border border-slate-100 bg-[#F8FAFC] hover:border-[#0038FF]/35 p-3.5"
                  >
                    <View className="flex-row items-center gap-3 flex-1 min-w-0 pr-2">
                      <View
                        style={{
                          backgroundColor: cand.team_color || "#00A878",
                        }}
                        className="h-10 w-10 items-center justify-center rounded-xl shrink-0"
                      >
                        <Text className="text-[11px] font-black text-white tabular-nums">
                          #{cand.chest_number}
                        </Text>
                      </View>
                      <View className="flex-1 min-w-0">
                        <Text
                          className="text-sm font-extrabold text-[#0F172A]"
                          numberOfLines={1}
                        >
                          {cand.full_name}
                        </Text>
                        <Text
                          className="text-[11px] font-semibold text-[#64748B]"
                          numberOfLines={1}
                        >
                          {cand.team_name} • {cand.category_name}
                        </Text>
                      </View>
                    </View>
                    <View className="h-7 w-7 items-center justify-center rounded-full bg-[#0038FF]/10">
                      <Plus size={14} color="#0038FF" />
                    </View>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Competing Houses — Visual Squircle Chips */}
        <View className="rounded-[26px] bg-white border border-slate-200/80 p-5 gap-4 shadow-sm">
          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-row items-center gap-3">
              <View className="h-10 w-10 items-center justify-center rounded-2xl bg-[#FFD100]/20 border border-[#FFD100]">
                <AlifCrestEmblem size={28} />
              </View>
              <View>
                <Text className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#E6007E]">
                  COMPETING HOUSES
                </Text>
                <Text className="text-base sm:text-lg font-black text-[#0F172A]">
                  Campus Teams &amp; Banners
                </Text>
              </View>
            </View>
          </View>

          <View className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {activeTeams.map((team, idx) => (
              <View
                key={`story-${team.id}`}
                className="fest-squircle-card rounded-2xl border border-slate-100 bg-[#F8FAFC] p-4 gap-1"
                style={
                  Platform.OS === "web"
                    ? ({
                        borderLeftWidth: 4,
                        borderLeftColor: team.color,
                        animation:
                          "festFadeRise 420ms cubic-bezier(0.22, 1, 0.36, 1) both",
                        animationDelay: `${Math.min(idx, 10) * 48}ms`,
                      } as unknown as ViewStyle)
                    : { borderLeftWidth: 4, borderLeftColor: team.color }
                }
              >
                <Text
                  style={{ color: team.color }}
                  className="text-[10px] font-black uppercase tracking-[0.2em]"
                >
                  {team.code || `TEAM ${idx + 1}`}
                </Text>
                <Text className="text-sm font-extrabold uppercase text-[#0F172A]">
                  {team.name}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Role Portals & Existing Platform Modules Hub */}
        <View className="gap-3">
          <View className="flex-row flex-wrap items-center justify-between gap-2">
            <View>
              <Text className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#0038FF]">
                • WORKSPACES
              </Text>
              <Text className="text-lg sm:text-xl font-black text-[#0F172A]">
                Role Portals
              </Text>
            </View>
            <Pressable
              onPress={() =>
                navigateWithCurtain(
                  router,
                  portalAction.href,
                  portalAction.label
                )
              }
              className="fest-spring-press flex-row items-center gap-1.5 rounded-2xl bg-[#0038FF] px-4 py-2 shadow-sm"
            >
              <User size={13} color="#FFFFFF" />
              <Text className="text-xs font-extrabold text-white">
                {portalAction.label}
              </Text>
            </Pressable>
          </View>

          <View className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                title: "Admin ERP",
                desc: "Schedules, QR cards & exports",
                href: "/admin",
                color: "#0038FF",
                icon: <Shield size={18} color="#FFFFFF" />,
              },
              {
                title: "Judge Tablet",
                desc: "Blind scoring & rubrics",
                href: "/judge",
                color: "#E6007E",
                icon: <Gavel size={18} color="#FFFFFF" />,
              },
              {
                title: "Team Portal",
                desc: "Roster & live team points",
                href: "/team",
                color: "#00A878",
                icon: <Users size={18} color="#FFFFFF" />,
              },
              {
                title: "Candidate Hub",
                desc: "Chest pass, slots & medals",
                href: "/candidate",
                color: "#FF5500",
                icon: <Award size={18} color="#FFFFFF" />,
              },
            ].map((p) => (
              <Pressable
                key={p.href}
                onPress={() => navigateWithCurtain(router, p.href, p.title)}
                className="fest-squircle-card rounded-[22px] bg-white p-4 gap-2.5"
              >
                <View
                  className="h-10 w-10 items-center justify-center rounded-2xl"
                  style={{ backgroundColor: p.color }}
                >
                  {p.icon}
                </View>
                <Text className="text-sm font-extrabold text-[#0F172A]">
                  {p.title}
                </Text>
                <Text className="text-xs leading-5 text-[#475569]">
                  {p.desc}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>

      {/* Inline Find Me Candidate Profile Modal */}
      <Modal
        visible={candModalTarget !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setCandModalTarget(null)}
      >
        <View
          className="flex-1 items-center justify-center px-4 py-6"
          style={
            Platform.OS === "web"
              ? ({
                  backgroundColor: "rgba(241, 245, 249, 0.78)",
                  backdropFilter: "blur(12px)",
                } as unknown as ViewStyle)
              : { backgroundColor: "rgba(241, 245, 249, 0.90)" }
          }
        >
          <View className="w-full max-w-lg rounded-[30px] border border-white bg-white/95 p-5 sm:p-6 gap-4 shadow-2xl hero-enter">
            {candModalTarget && (
              <>
                <View className="flex-row items-start justify-between gap-3 border-b border-slate-100 pb-3">
                  <View className="flex-1">
                    <Text className="text-[11px] font-extrabold uppercase tracking-wider text-[#E6007E]">
                      CHEST #{candModalTarget.chest_number} •{" "}
                      {candModalTarget.category_name}
                    </Text>
                    <Text className="mt-1 text-xl font-black text-[#0F172A]">
                      {candModalTarget.full_name}
                    </Text>
                    <Text className="mt-0.5 text-xs font-bold text-[#0038FF]">
                      {candModalTarget.team_name} ({candModalTarget.team_code})
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => setCandModalTarget(null)}
                    className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-2"
                  >
                    <X size={16} color="#0F172A" />
                  </Pressable>
                </View>

                <ScrollView style={{ maxHeight: 360 }}>
                  <View className="gap-4">
                    <View className="gap-2">
                      <Text className="text-[11px] font-bold uppercase tracking-wider text-[#0038FF]">
                        Registered Events
                      </Text>
                      {loadingCandDetail ? (
                        <Text className="text-xs text-[#64748B]">
                          Loading profile...
                        </Text>
                      ) : !candDetail || candDetail.entries.length === 0 ? (
                        <Text className="text-xs text-[#64748B]">
                          No program entries registered yet.
                        </Text>
                      ) : (
                        candDetail.entries.map((entry) => (
                          <View
                            key={entry.entry_id}
                            className="flex-row items-center justify-between rounded-2xl border border-slate-100 bg-[#F8FAFC] px-3.5 py-2.5"
                          >
                            <View className="flex-row items-center gap-2 flex-1 pr-2">
                              <Calendar size={14} color="#0038FF" />
                              <Text className="text-xs font-bold text-[#0F172A]">
                                {entry.item_name}
                              </Text>
                            </View>
                            <Text className="text-[11px] font-bold text-[#00A878]">
                              {entry.stage_name
                                ? `${entry.stage_name} • `
                                : ""}
                              {entry.checkin_status}
                            </Text>
                          </View>
                        ))
                      )}
                    </View>

                    {(candDetail?.results?.length ?? 0) > 0 && (
                      <View className="gap-2 border-t border-slate-100 pt-3">
                        <Text className="text-[11px] font-bold uppercase tracking-wider text-[#FF5500]">
                          Published Awards
                        </Text>
                        {candDetail!.results.map((res) => (
                          <View
                            key={`${res.result_id}-${res.position}`}
                            className="flex-row items-center justify-between rounded-2xl border border-[#00A878]/25 bg-[#00A878]/10 px-3.5 py-2.5"
                          >
                            <View className="flex-row items-center gap-2 flex-1 pr-2">
                              <Award size={15} color="#00A878" />
                              <Text className="text-xs font-bold text-[#0F172A]">
                                {res.item_name}
                              </Text>
                            </View>
                            <Text className="text-xs font-extrabold text-[#00A878] tabular-nums">
                              #{res.position} • +{res.points_awarded} pts
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                </ScrollView>
              </>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
});
