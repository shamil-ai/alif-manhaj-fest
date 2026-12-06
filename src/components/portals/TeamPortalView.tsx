import React, { useMemo, useState } from "react";
import { View, Text, ScrollView } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getActiveFestival,
  getCategories,
  getItems,
  getLeaderboard,
  getTeams,
} from "@/lib/api/publicApi";
import {
  createTeamCandidate,
  createTeamEntry,
  deleteTeamCandidate,
  deleteTeamEntry,
  getMyAssignedTeam,
  getTeamCandidates,
  getTeamEntries,
} from "@/lib/api/teamApi";
import { useAuthStore } from "@/stores/useAuthStore";
import { PortalShell } from "@/components/layout/PortalShell";
import {
  ActionButton,
  ChipSelect,
  FeedbackBanner,
  FieldInput,
  SectionCard,
} from "@/components/admin/AdminPrimitives";

export default function TeamPortalView() {
  const queryClient = useQueryClient();
  const profile = useAuthStore((s) => s.profile);
  const assignedTeamId = useAuthStore((s) => s.teamId);
  const [msg, setMsg] = useState<{ err?: string; ok?: string }>({});

  const { data: teams = [] } = useQuery({
    queryKey: ["public-teams"],
    queryFn: getTeams,
  });
  const [adminPreviewTeamId, setAdminPreviewTeamId] = useState("");
  const activeTeamId =
    assignedTeamId ||
    (profile?.role_key !== "team_leader"
      ? adminPreviewTeamId || teams[0]?.id || ""
      : "");

  const { data: festival } = useQuery({
    queryKey: ["public-festival"],
    queryFn: getActiveFestival,
  });
  const festivalId = festival?.id || "00000000-0000-4000-8000-000000000010";

  const { data: team } = useQuery({
    queryKey: ["team-meta", activeTeamId],
    queryFn: () => getMyAssignedTeam(activeTeamId),
    enabled: Boolean(activeTeamId),
  });
  const { data: categories = [] } = useQuery({
    queryKey: ["public-categories"],
    queryFn: getCategories,
  });
  const { data: items = [] } = useQuery({
    queryKey: ["public-items"],
    queryFn: () => getItems(),
  });
  const { data: candidates = [] } = useQuery({
    queryKey: ["team-candidates", activeTeamId],
    queryFn: () => getTeamCandidates(activeTeamId),
    enabled: Boolean(activeTeamId),
  });
  const { data: entries = [] } = useQuery({
    queryKey: ["team-entries", activeTeamId],
    queryFn: () => getTeamEntries(activeTeamId),
    enabled: Boolean(activeTeamId),
  });
  const { data: leaderboard = [] } = useQuery({
    queryKey: ["public-leaderboard"],
    queryFn: getLeaderboard,
  });

  const [chestNo, setChestNo] = useState("");
  const [fullName, setFullName] = useState("");
  const [catId, setCatId] = useState("");

  const [entryItemId, setEntryItemId] = useState("");
  const [entryCandId, setEntryCandId] = useState("");
  const [groupName, setGroupName] = useState("");

  const addCandMut = useMutation({
    mutationFn: () => {
      const cId = catId || categories[0]?.id;
      if (!activeTeamId || !cId || !chestNo.trim() || !fullName.trim()) {
        throw new Error("Chest number, name, and category are required.");
      }
      return createTeamCandidate({
        festival_id: festivalId,
        team_id: activeTeamId,
        category_id: cId,
        chest_number: chestNo,
        full_name: fullName,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["team-candidates", activeTeamId],
      });
      setChestNo("");
      setFullName("");
      setMsg({ ok: "Team candidate added." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const addEntryMut = useMutation({
    mutationFn: () => {
      const itemId = entryItemId || items[0]?.id;
      const item = items.find((i) => i.id === itemId);
      if (!activeTeamId || !item) throw new Error("Select a program item.");
      const candId = entryCandId || candidates[0]?.id;
      if (!item.is_group && !candId) {
        throw new Error("Select a candidate for this individual item.");
      }
      return createTeamEntry({
        festival_id: festivalId,
        team_id: activeTeamId,
        item_id: item.id,
        candidate_id: item.is_group ? null : candId,
        entry_kind: item.is_group ? "group" : "individual",
        group_name: item.is_group ? groupName || team?.name : null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["team-entries", activeTeamId],
      });
      setGroupName("");
      setMsg({ ok: "Program registration submitted." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const standing = useMemo(
    () => leaderboard.find((l) => l.team_id === activeTeamId),
    [leaderboard, activeTeamId]
  );
  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const candMap = useMemo(
    () => new Map(candidates.map((c) => [c.id, c])),
    [candidates]
  );

  return (
    <PortalShell
      title="Team Leader Portal"
      allowedRoles={["super_admin", "festival_admin", "team_leader"]}
    >
      <ScrollView className="flex-1">
        <View className="mx-auto w-full max-w-6xl px-4 py-6 gap-5">
          <FeedbackBanner error={msg.err} success={msg.ok} />

          {profile?.role_key !== "team_leader" && teams.length > 0 && (
            <SectionCard title="Admin Team Preview">
              <ChipSelect
                label="Inspect Team"
                value={activeTeamId}
                onChange={setAdminPreviewTeamId}
                options={teams.map((t) => ({ value: t.id, label: t.name }))}
              />
            </SectionCard>
          )}

          {!activeTeamId ? (
            <SectionCard title="No Team Assigned Yet">
              <Text className="text-sm text-[#475569]">
                Your profile has the Team Leader role, but no team has been linked yet. Ask a Festival Admin to assign your account in Admin → Teams.
              </Text>
            </SectionCard>
          ) : (
            <>
              <SectionCard
                title={team ? `${team.name} (${team.code})` : "My Team"}
                subtitle={
                  standing
                    ? `Current Score: ${standing.total_points} pts • ${standing.first_count}G / ${standing.second_count}S / ${standing.third_count}B`
                    : "Manage your team roster and program entries"
                }
              >
                <View className="flex-row gap-4">
                  <View className="rounded-2xl bg-[#0038FF]/10 px-4 py-3 border border-[#0038FF]/20">
                    <Text className="text-xl font-black text-[#0038FF] tabular-nums">
                      {candidates.length}
                    </Text>
                    <Text className="text-[11px] font-bold text-[#475569]">
                      Candidates
                    </Text>
                  </View>
                  <View className="rounded-2xl bg-[#00A878]/10 px-4 py-3 border border-[#00A878]/20">
                    <Text className="text-xl font-black text-[#00A878] tabular-nums">
                      {entries.length}
                    </Text>
                    <Text className="text-[11px] font-bold text-[#475569]">
                      Registrations
                    </Text>
                  </View>
                </View>
              </SectionCard>

              <SectionCard title="Team Candidates Roster">
                <View className="gap-3 mb-4">
                  <View className="flex-row flex-wrap gap-3">
                    <FieldInput
                      label="Chest #"
                      value={chestNo}
                      onChangeText={setChestNo}
                      placeholder="109"
                    />
                    <FieldInput
                      label="Full Name"
                      value={fullName}
                      onChangeText={setFullName}
                      placeholder="Student Name"
                    />
                  </View>
                  {categories.length > 0 && (
                    <ChipSelect
                      label="Category"
                      value={catId || categories[0].id}
                      onChange={setCatId}
                      options={categories.map((c) => ({
                        value: c.id,
                        label: c.name,
                      }))}
                    />
                  )}
                  <View className="self-start">
                    <ActionButton
                      label="Add Team Candidate"
                      onPress={() => addCandMut.mutate()}
                      loading={addCandMut.isPending}
                    />
                  </View>
                </View>

                <View className="gap-2">
                  {candidates.map((c) => (
                    <View
                      key={c.id}
                      className="flex-row items-center justify-between rounded-xl border border-slate-200/80 bg-white px-4 py-2.5"
                    >
                      <Text className="text-xs font-extrabold text-[#0F172A] flex-1 pr-2">
                        #{c.chest_number} • {c.full_name}
                      </Text>
                      <ActionButton
                        small
                        variant="danger"
                        label="Remove"
                        onPress={() =>
                          deleteTeamCandidate(c.id).then(() =>
                            queryClient.invalidateQueries({
                              queryKey: ["team-candidates", activeTeamId],
                            })
                          )
                        }
                      />
                    </View>
                  ))}
                </View>
              </SectionCard>

              <SectionCard title="Program Registrations">
                {items.length > 0 && (
                  <View className="gap-3 mb-4">
                    <ChipSelect
                      label="Program Item"
                      value={entryItemId || items[0].id}
                      onChange={setEntryItemId}
                      options={items.map((i) => ({
                        value: i.id,
                        label: `${i.code} ${i.name}`,
                      }))}
                    />
                    {candidates.length > 0 && (
                      <ChipSelect
                        label="Candidate"
                        value={entryCandId || candidates[0].id}
                        onChange={setEntryCandId}
                        options={candidates.map((c) => ({
                          value: c.id,
                          label: `#${c.chest_number} ${c.full_name}`,
                        }))}
                      />
                    )}
                    <FieldInput
                      label="Group Name (if group item)"
                      value={groupName}
                      onChangeText={setGroupName}
                      placeholder={team?.name || "Team Squad"}
                    />
                    <View className="self-start">
                      <ActionButton
                        label="Register Entry"
                        onPress={() => addEntryMut.mutate()}
                        loading={addEntryMut.isPending}
                      />
                    </View>
                  </View>
                )}

                <View className="gap-2">
                  {entries.map((e) => {
                    const item = itemMap.get(e.item_id);
                    const cand = e.candidate_id
                      ? candMap.get(e.candidate_id)
                      : null;
                    return (
                      <View
                        key={e.id}
                        className="flex-row items-center justify-between rounded-xl border border-slate-200/80 bg-white px-4 py-2.5"
                      >
                        <View className="flex-1 pr-2">
                          <Text className="text-xs font-extrabold text-[#0F172A]">
                            {item?.name ?? e.item_id}
                          </Text>
                          <Text className="text-[11px] text-[#64748B]">
                            {cand
                              ? `#${cand.chest_number} ${cand.full_name}`
                              : e.group_name || "Group Entry"}{" "}
                            • {e.checkin_status}
                          </Text>
                        </View>
                        <ActionButton
                          small
                          variant="danger"
                          label="Withdraw"
                          onPress={() =>
                            deleteTeamEntry(e.id).then(() =>
                              queryClient.invalidateQueries({
                                queryKey: ["team-entries", activeTeamId],
                              })
                            )
                          }
                        />
                      </View>
                    );
                  })}
                </View>
              </SectionCard>
            </>
          )}
        </View>
      </ScrollView>
    </PortalShell>
  );
}
