import React, { useEffect, useMemo, useState } from "react";
import { View, Text, ScrollView } from "react-native";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  getCandidateProfile,
  getPublicNotifications,
  getPublicParticipants,
  searchCandidates,
} from "@/lib/api/publicApi";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/stores/useAuthStore";
import { PortalShell } from "@/components/layout/PortalShell";
import {
  ActionButton,
  FeedbackBanner,
  FieldInput,
  SectionCard,
} from "@/components/admin/AdminPrimitives";

function norm(v?: string | null): string {
  return (v ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

export default function CandidatePortalView() {
  const profile = useAuthStore((s) => s.profile);
  const refreshProfile = useAuthStore((s) => s.refreshProfile);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [chestSearch, setChestSearch] = useState("");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [manualOverride, setManualOverride] = useState(false);
  const [autoLinkLabel, setAutoLinkLabel] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ err?: string; ok?: string }>({});

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name);
      setPhone(profile.phone ?? "");
    }
  }, [profile]);

  const { data: notifications = [] } = useQuery({
    queryKey: ["public-notifications"],
    queryFn: getPublicNotifications,
  });

  const { data: allParticipants = [] } = useQuery({
    queryKey: ["public-participants"],
    queryFn: getPublicParticipants,
    enabled: Boolean(profile),
    staleTime: 120_000,
  });

  useEffect(() => {
    if (!profile || manualOverride) return;
    let cancelled = false;

    const tryAutoLink = async () => {
      const pPhone = (profile.phone ?? "").replace(/\D+/g, "");
      const pName = norm(profile.full_name);
      const emailLocal = norm(profile.email?.split("@")[0]);
      const pUsername = norm(profile.username);

      if (pPhone.length >= 7) {
        try {
          const { data } = await supabase
            .from("candidates")
            .select("slug, chest_number, full_name, phone")
            .eq("tenant_id", profile.tenant_id)
            .ilike("phone", `%${pPhone.slice(-8)}%`)
            .limit(1)
            .maybeSingle();
          if (!cancelled && data?.slug) {
            setSelectedSlug(data.slug);
            setAutoLinkLabel(
              `Auto-linked by phone to #${data.chest_number} (${data.full_name})`
            );
            return;
          }
        } catch {
          // Ignore RLS restrictions on candidates table and fall back to public view
        }
      }

      if (allParticipants.length === 0) return;

      const byChestOrSlug = allParticipants.find((c) => {
        const chest = norm(c.chest_number);
        const slug = norm(c.slug);
        return (
          (pUsername && (chest === pUsername || slug === pUsername)) ||
          (emailLocal && (chest === emailLocal || slug === emailLocal))
        );
      });
      if (!cancelled && byChestOrSlug) {
        setSelectedSlug(byChestOrSlug.slug);
        setAutoLinkLabel(
          `Auto-linked to #${byChestOrSlug.chest_number} (${byChestOrSlug.full_name})`
        );
        return;
      }

      if (pName) {
        const exactName = allParticipants.find(
          (c) => norm(c.full_name) === pName
        );
        if (!cancelled && exactName) {
          setSelectedSlug(exactName.slug);
          setAutoLinkLabel(
            `Auto-linked by name to #${exactName.chest_number} (${exactName.full_name})`
          );
          return;
        }

        if (pName.length >= 4) {
          const partials = allParticipants.filter((c) =>
            norm(c.full_name).includes(pName)
          );
          if (!cancelled && partials.length === 1) {
            setSelectedSlug(partials[0].slug);
            setAutoLinkLabel(
              `Auto-linked to #${partials[0].chest_number} (${partials[0].full_name})`
            );
          }
        }
      }
    };

    tryAutoLink().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [profile, allParticipants, manualOverride]);

  const { data: matches = [] } = useQuery({
    queryKey: ["candidate-portal-lookup", chestSearch],
    queryFn: () => searchCandidates(chestSearch),
    enabled: chestSearch.trim().length > 0,
  });

  const { data: detail } = useQuery({
    queryKey: ["public-candidate-detail", selectedSlug],
    queryFn: () =>
      selectedSlug ? getCandidateProfile(selectedSlug) : Promise.resolve(null),
    enabled: Boolean(selectedSlug),
  });

  const totalPoints = useMemo(
    () =>
      (detail?.results ?? []).reduce(
        (sum, r) => sum + Number(r.points_awarded ?? 0),
        0
      ),
    [detail?.results]
  );

  const saveProfileMut = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("update_my_profile", {
        p_full_name: fullName,
        p_phone: phone || null,
      });
      if (error) throw error;
      await refreshProfile();
    },
    onSuccess: () => setMsg({ ok: "Profile updated." }),
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  return (
    <PortalShell title="Participant Portal">
      <ScrollView className="flex-1">
        <View className="mx-auto w-full max-w-4xl px-4 py-6 gap-5">
          <FeedbackBanner error={msg.err} success={msg.ok} />

          <SectionCard
            title="My Account Profile"
            subtitle={`Role: ${profile?.role_key ?? "candidate"} • ${
              profile?.email ?? ""
            }`}
          >
            <View className="flex-row flex-wrap gap-3 mb-4">
              <FieldInput
                label="Full Name"
                value={fullName}
                onChangeText={setFullName}
              />
              <FieldInput
                label="Phone"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
              />
            </View>
            <View className="self-start">
              <ActionButton
                label="Save Profile"
                onPress={() => saveProfileMut.mutate()}
                loading={saveProfileMut.isPending}
              />
            </View>
          </SectionCard>

          <SectionCard
            title="My Chest Card, Schedule & Results"
            subtitle={
              autoLinkLabel ??
              "Automatically matched by your account, or search chest number / name manually"
            }
          >
            <FieldInput
              label="Search Different Chest Number or Name"
              value={chestSearch}
              onChangeText={setChestSearch}
              placeholder="e.g. 101 or Sinan"
            />
            {matches.length > 0 && (
              <View className="mt-3 flex-row flex-wrap gap-2">
                {matches.slice(0, 6).map((m) => (
                  <ActionButton
                    key={m.id}
                    small
                    variant={selectedSlug === m.slug ? "primary" : "outline"}
                    label={`#${m.chest_number} ${m.full_name}`}
                    onPress={() => {
                      setManualOverride(true);
                      setAutoLinkLabel(null);
                      setSelectedSlug(m.slug);
                    }}
                  />
                ))}
              </View>
            )}

            {detail && (
              <View className="mt-4 rounded-2xl border border-[#0038FF]/15 bg-[#F8FAFC] p-4 gap-3">
                <View className="flex-row flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                  <View>
                    <Text className="text-base font-black text-[#0F172A]">
                      #{detail.candidate.chest_number} •{" "}
                      {detail.candidate.full_name}
                    </Text>
                    <Text className="text-xs font-semibold text-[#475569]">
                      {detail.candidate.team_name} ({detail.candidate.team_code})
                      • {detail.candidate.category_name}
                    </Text>
                  </View>
                  <View className="rounded-full bg-[#0038FF]/10 px-3 py-1">
                    <Text className="text-xs font-extrabold text-[#0038FF] tabular-nums">
                      {totalPoints} pts • {detail.entries.length} Items
                    </Text>
                  </View>
                </View>

                {detail.entries.length > 0 && (
                  <View className="gap-1.5">
                    <Text className="text-[11px] font-extrabold uppercase tracking-wider text-[#0038FF]">
                      Registered Items ({detail.entries.length})
                    </Text>
                    {detail.entries.map((entry) => (
                      <View
                        key={entry.entry_id}
                        className="flex-row items-center justify-between rounded-xl border border-slate-200/70 bg-white px-3 py-2"
                      >
                        <View className="flex-1 pr-2">
                          <Text className="text-xs font-bold text-[#0F172A]">
                            {entry.item_name}
                          </Text>
                          <Text className="text-[10px] text-[#64748B]">
                            {entry.stage_name ?? "Stage TBA"}
                            {entry.start_time
                              ? ` • ${new Date(
                                  entry.start_time
                                ).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}`
                              : ""}
                          </Text>
                        </View>
                        <Text className="text-[10px] font-extrabold uppercase text-[#00A878]">
                          {entry.checkin_status}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}

                {detail.results.length > 0 && (
                  <View className="gap-1.5">
                    <Text className="text-[11px] font-extrabold uppercase tracking-wider text-[#FF5500]">
                      Published Medal Results ({detail.results.length})
                    </Text>
                    {detail.results.map((r) => (
                      <View
                        key={`${r.result_id}-${r.position}`}
                        className="flex-row items-center justify-between rounded-xl border border-[#FFD100] bg-[#FFD100]/15 px-3 py-2"
                      >
                        <Text className="text-xs font-bold text-[#0F172A] flex-1 pr-2">
                          {r.item_name} •{" "}
                          {r.position ? `#${r.position}` : "Grade"}
                          {r.grade ? ` (${r.grade})` : ""}
                        </Text>
                        <Text className="text-xs font-extrabold text-[#FF5500] tabular-nums">
                          +{r.points_awarded} pts
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}
          </SectionCard>

          <SectionCard title="Festival Announcements">
            {notifications.length === 0 ? (
              <Text className="text-xs text-[#64748B]">
                No announcements yet.
              </Text>
            ) : (
              <View className="gap-2">
                {notifications.map((n) => (
                  <View
                    key={n.id}
                    className="rounded-xl border border-slate-200 bg-white p-3"
                  >
                    <Text className="text-xs font-extrabold text-[#0F172A]">
                      {n.title}
                    </Text>
                    <Text className="text-xs text-[#475569] mt-0.5">
                      {n.body}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </SectionCard>
        </View>
      </ScrollView>
    </PortalShell>
  );
}
