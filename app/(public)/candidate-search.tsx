import React, { useEffect, useState } from "react";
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
import { useLocalSearchParams } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Award,
  Calendar,
  ChevronRight,
  Search,
  UserCheck,
  X,
} from "@/components/ui/Icons";
import {
  getCandidateProfile,
  searchCandidates,
} from "@/lib/api/publicApi";
import { useSupabaseRealtime } from "@/lib/realtime";
import { SkeletonList } from "@/components/ui/SkeletonCard";
import { Footer } from "@/components/layout/Footer";
import { PublicPageCustomizer } from "@/components/site/PublicCustomSectionsBanner";

export default function CandidateSearchPage() {
  const params = useLocalSearchParams<{ chest?: string }>();
  const queryClient = useQueryClient();
  const [query, setQuery] = useState(params.chest ? String(params.chest) : "");
  const [debouncedQuery, setDebouncedQuery] = useState(query.trim());
  const [modalTarget, setModalTarget] = useState<{
    slug: string | null;
    full_name: string;
    chest_number: string;
    team_name: string;
    team_code: string;
    category_name: string;
  } | null>(null);

  useEffect(() => {
    if (params.chest) {
      const next = String(params.chest);
      setQuery(next);
      setDebouncedQuery(next.trim());
    }
  }, [params.chest]);

  // Fast 200ms debounced instant live search
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setDebouncedQuery("");
      return;
    }
    const timer = setTimeout(() => {
      setDebouncedQuery(trimmed);
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);

  useSupabaseRealtime(
    "public-individual-rt",
    ["candidates", "results", "result_entries"],
    () => {
      queryClient.invalidateQueries({ queryKey: ["public-candidates"] });
      queryClient.invalidateQueries({ queryKey: ["public-candidate-detail"] });
    }
  );

  const hasActiveSearch = debouncedQuery.length > 0;

  const {
    data: searchMatches = [],
    isFetching: loadingSearch,
    isError,
    error,
  } = useQuery({
    queryKey: ["public-candidates", debouncedQuery],
    queryFn: () => searchCandidates(debouncedQuery),
    enabled: hasActiveSearch,
    staleTime: 30_000,
  });

  const { data: detail, isLoading: loadingDetail } = useQuery({
    queryKey: ["public-candidate-detail", modalTarget?.slug],
    queryFn: () =>
      modalTarget?.slug
        ? getCandidateProfile(modalTarget.slug)
        : Promise.resolve(null),
    enabled: Boolean(modalTarget?.slug),
  });

  return (
    <ScrollView
      className="flex-1 bg-[#FFFDF7]"
      contentContainerStyle={{ flexGrow: 1 }}
    >
      <PublicPageCustomizer slug="candidate-search">
        <View className="flex-1 justify-between">
        <View className="mx-auto w-full max-w-4xl px-4 sm:px-6 py-10 sm:py-16">
          <View className="fest-glass-section rounded-[32px] p-6 sm:p-10 gap-6 hero-enter">
            {/* Clean Search-Focused Header */}
            <View className="items-center text-center gap-2">
              <View className="flex-row items-center gap-1.5 rounded-full bg-[#E6007E]/10 px-3.5 py-1">
                <UserCheck size={13} color="#E6007E" />
                <Text className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#E6007E]">
                  Instant Participant Lookup
                </Text>
              </View>
              <Text className="text-3xl sm:text-4xl font-black tracking-tight text-[#0F172A] text-center">
                Find Me
              </Text>
              <Text className="text-xs sm:text-sm font-medium text-[#64748B] text-center max-w-md">
                Enter your Chest Number, Name, or Team to view registered programs and published awards.
              </Text>
            </View>

            {/* Primary Search Input */}
            <View
              className="flex-row items-center gap-3 rounded-[20px] bg-white px-4 shadow-sm"
              style={{
                height: 56,
                borderWidth: 1.5,
                borderColor: query.trim()
                  ? "#0038FF"
                  : "rgba(0, 56, 255, 0.18)",
              }}
            >
              <Search size={19} color="#0038FF" />
              <TextInput
                value={query}
                onChangeText={setQuery}
                autoFocus={Platform.OS === "web"}
                placeholder="Type chest # (e.g. 101) or candidate name..."
                placeholderTextColor="#94A3B8"
                className="flex-1 text-base font-medium text-[#0F172A] outline-none"
              />
              {query.length > 0 && (
                <Pressable
                  onPress={() => {
                    setQuery("");
                    setDebouncedQuery("");
                  }}
                  accessibilityLabel="Clear search"
                  className="h-8 w-8 items-center justify-center rounded-xl bg-slate-100"
                >
                  <X size={16} color="#475569" />
                </Pressable>
              )}
            </View>

            {/* Instant Search Results (only rendered after typing) */}
            {hasActiveSearch && (
              <View className="gap-3.5 pt-1">
                <View className="flex-row items-center justify-between">
                  <Text className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#00A878]">
                    {loadingSearch
                      ? "Searching..."
                      : `${searchMatches.length} Match${
                          searchMatches.length === 1 ? "" : "es"
                        } Found`}
                  </Text>
                </View>

                {loadingSearch && searchMatches.length === 0 ? (
                  <SkeletonList count={3} />
                ) : isError ? (
                  <View className="rounded-2xl border border-rose-200 bg-rose-50 p-6 items-center">
                    <Text className="text-xs font-bold text-rose-800">
                      {error instanceof Error
                        ? error.message
                        : "Search failed. Please try again."}
                    </Text>
                  </View>
                ) : searchMatches.length === 0 ? (
                  <View className="rounded-2xl border border-slate-200 bg-white/90 p-8 items-center gap-1.5">
                    <Text className="text-sm font-bold text-[#0F172A]">
                      No candidate matched "{debouncedQuery}"
                    </Text>
                    <Text className="text-xs text-[#64748B]">
                      Check spelling or try searching by chest number.
                    </Text>
                  </View>
                ) : (
                  <View className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {searchMatches.map((cand, idx) => (
                      <Pressable
                        key={cand.id}
                        onPress={() =>
                          setModalTarget({
                            slug: cand.slug,
                            full_name: cand.full_name,
                            chest_number: cand.chest_number,
                            team_name: cand.team_name,
                            team_code: cand.team_code,
                            category_name: cand.category_name,
                          })
                        }
                        style={
                          Platform.OS === "web"
                            ? ({
                                animation:
                                  "festFadeRise 380ms cubic-bezier(0.22, 1, 0.36, 1) both",
                                animationDelay: `${Math.min(idx, 10) * 45}ms`,
                              } as unknown as ViewStyle)
                            : undefined
                        }
                        className="fest-squircle-card flex-row items-center justify-between rounded-[22px] bg-white p-4"
                      >
                        <View className="flex-row items-center gap-3 flex-1 min-w-0 pr-2">
                          <View
                            style={{
                              backgroundColor: cand.team_color || "#00A878",
                            }}
                            className="h-10 w-10 items-center justify-center rounded-xl"
                          >
                            <Text className="text-[11px] font-extrabold text-white tabular-nums">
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
                        <View className="h-8 w-8 items-center justify-center rounded-xl bg-[#0038FF]/10">
                          <ChevronRight size={15} color="#0038FF" />
                        </View>
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>
            )}
          </View>
        </View>

        {/* Candidate Profile Modal */}
        <Modal
          visible={modalTarget !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setModalTarget(null)}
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
              {modalTarget && (
                <>
                  <View className="flex-row items-start justify-between gap-3 border-b border-slate-100 pb-3">
                    <View className="flex-1">
                      <Text className="text-[11px] font-extrabold uppercase tracking-wider text-[#E6007E]">
                        CHEST #{modalTarget.chest_number} •{" "}
                        {modalTarget.category_name}
                      </Text>
                      <Text className="mt-1 text-xl font-black text-[#0F172A]">
                        {modalTarget.full_name}
                      </Text>
                      <Text className="mt-0.5 text-xs font-bold text-[#0038FF]">
                        {modalTarget.team_name} ({modalTarget.team_code})
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => setModalTarget(null)}
                      className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-2"
                    >
                      <X size={16} color="#0F172A" />
                    </Pressable>
                  </View>

                  <ScrollView style={{ maxHeight: 380 }}>
                    <View className="gap-4">
                      <View className="gap-2">
                        <Text className="text-[11px] font-bold uppercase tracking-wider text-[#0038FF]">
                          Registered Events
                        </Text>
                        {loadingDetail ? (
                          <Text className="text-xs text-[#64748B]">
                            Loading profile...
                          </Text>
                        ) : !detail || detail.entries.length === 0 ? (
                          <Text className="text-xs text-[#64748B]">
                            No program entries registered yet.
                          </Text>
                        ) : (
                          detail.entries.map((entry) => (
                            <View
                              key={entry.entry_id}
                              className="flex-row items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAFC] px-3.5 py-2.5"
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

                      {(detail?.results?.length ?? 0) > 0 && (
                        <View className="gap-2 border-t border-slate-100 pt-3">
                          <Text className="text-[11px] font-bold uppercase tracking-wider text-[#FF5500]">
                            Published Awards
                          </Text>
                          {detail!.results.map((res) => (
                            <View
                              key={`${res.result_id}-${res.position}`}
                              className="flex-row items-center justify-between rounded-xl border border-[#00A878]/25 bg-[#00A878]/10 px-3.5 py-2.5"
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

          <Footer />
        </View>
      </PublicPageCustomizer>
    </ScrollView>
  );
}
