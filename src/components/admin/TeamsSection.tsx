import React, { useMemo, useState } from "react";
import { View, Text } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  assignTeamLeader,
  createTeam,
  deleteTeam,
  getTeamLeaderAssignments,
  getTenantProfiles,
  removeTeamLeaderAssignment,
  updateTeam,
} from "@/lib/api/adminApi";
import { getTeams } from "@/lib/api/publicApi";
import {
  ActionButton,
  AdminSearchBar,
  ChipSelect,
  FeedbackBanner,
  FieldInput,
  PaginationBar,
  SectionCard,
  usePagination,
} from "./AdminPrimitives";

export function TeamsSection({ festivalId }: { festivalId: string }) {
  const queryClient = useQueryClient();
  const [msg, setMsg] = useState<{ err?: string; ok?: string }>({});

  const { data: teams = [] } = useQuery({
    queryKey: ["public-teams"],
    queryFn: getTeams,
  });
  const { data: profiles = [] } = useQuery({
    queryKey: ["admin-profiles"],
    queryFn: getTenantProfiles,
  });
  const { data: assignments = [] } = useQuery({
    queryKey: ["admin-team-leaders"],
    queryFn: getTeamLeaderAssignments,
  });

  const [teamSearch, setTeamSearch] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [colorHex, setColorHex] = useState("#0F8A5F");

  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [selectedProfileId, setSelectedProfileId] = useState("");

  // Edit team state
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [editTeamName, setEditTeamName] = useState("");
  const [editTeamCode, setEditTeamCode] = useState("");
  const [editTeamColor, setEditTeamColor] = useState("#0F8A5F");

  const filteredTeams = useMemo(() => {
    const q = teamSearch.trim().toLowerCase();
    if (!q) return teams;
    return teams.filter((t) =>
      `${t.name} ${t.code}`.toLowerCase().includes(q)
    );
  }, [teams, teamSearch]);

  const { page, setPage, totalPages, pagedItems, totalCount } = usePagination(
    filteredTeams,
    25
  );

  const addTeamMut = useMutation({
    mutationFn: () => {
      if (!name.trim() || !code.trim()) {
        throw new Error("Team name and code are required.");
      }
      return createTeam({
        festival_id: festivalId,
        name: name.trim(),
        name_ml: null,
        code: code.trim().toUpperCase(),
        color_hex: colorHex.trim() || "#0F8A5F",
        logo_url: null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["public-teams"] });
      setName("");
      setCode("");
      setMsg({ ok: "Team created." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const delTeamMut = useMutation({
    mutationFn: deleteTeam,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["public-teams"] });
      setMsg({ ok: "Team deleted." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const editTeamMut = useMutation({
    mutationFn: () => {
      if (!editingTeamId || !editTeamName.trim() || !editTeamCode.trim()) {
        throw new Error("Team name and code are required.");
      }
      return updateTeam(editingTeamId, {
        name: editTeamName.trim(),
        code: editTeamCode.trim().toUpperCase(),
        color_hex: editTeamColor.trim() || "#0F8A5F",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["public-teams"] });
      queryClient.invalidateQueries({ queryKey: ["public-leaderboard"] });
      setEditingTeamId(null);
      setMsg({ ok: "Team updated." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const assignMut = useMutation({
    mutationFn: () => {
      const teamId = selectedTeamId || teams[0]?.id;
      const profileId = selectedProfileId || profiles[0]?.id;
      if (!teamId || !profileId) {
        throw new Error("Select both a team and a user profile.");
      }
      return assignTeamLeader({
        festival_id: festivalId,
        team_id: teamId,
        profile_id: profileId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-team-leaders"] });
      setMsg({ ok: "Team leader assigned." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const removeAssignMut = useMutation({
    mutationFn: removeTeamLeaderAssignment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-team-leaders"] });
    },
  });

  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const profileMap = new Map(profiles.map((p) => [p.id, p]));

  return (
    <View className="gap-5">
      <FeedbackBanner error={msg.err} success={msg.ok} />

      <SectionCard title={`Competing Teams (${teams.length})`}>
        <View className="flex-row flex-wrap gap-3 mb-4">
          <FieldInput
            label="Team Name"
            value={name}
            onChangeText={setName}
            placeholder="Al-Hikma"
          />
          <FieldInput
            label="Code"
            value={code}
            onChangeText={setCode}
            placeholder="HKM"
          />
          <FieldInput
            label="Color Hex"
            value={colorHex}
            onChangeText={setColorHex}
            placeholder="#0F8A5F"
          />
        </View>
        <View className="mb-4 self-start">
          <ActionButton
            label="Create Team"
            onPress={() => addTeamMut.mutate()}
            loading={addTeamMut.isPending}
          />
        </View>

        <AdminSearchBar
          value={teamSearch}
          onChangeText={(v) => {
            setTeamSearch(v);
            setPage(1);
          }}
          placeholder="Search teams by name or code..."
        />

        <View className="mt-4 gap-2.5">
          {pagedItems.map((team) => {
            const isEditing = editingTeamId === team.id;
            return (
              <View
                key={team.id}
                className="rounded-2xl border border-slate-200/80 bg-[#F8FAFC] px-4 py-3 gap-2.5"
              >
                <View className="flex-row items-center justify-between gap-2">
                  <View className="flex-row items-center gap-3">
                    <View
                      style={{ backgroundColor: team.color_hex }}
                      className="h-9 w-9 items-center justify-center rounded-xl"
                    >
                      <Text className="text-[11px] font-extrabold text-white">
                        {team.code}
                      </Text>
                    </View>
                    <Text className="text-sm font-extrabold text-[#0F172A]">
                      {team.name}
                    </Text>
                  </View>
                  <View className="flex-row gap-2">
                    <ActionButton
                      small
                      variant="outline"
                      label={isEditing ? "Cancel" : "Edit"}
                      onPress={() => {
                        if (isEditing) {
                          setEditingTeamId(null);
                        } else {
                          setEditingTeamId(team.id);
                          setEditTeamName(team.name);
                          setEditTeamCode(team.code);
                          setEditTeamColor(team.color_hex);
                        }
                      }}
                    />
                    <ActionButton
                      small
                      variant="danger"
                      label="Delete"
                      onPress={() => delTeamMut.mutate(team.id)}
                    />
                  </View>
                </View>

                {isEditing && (
                  <View className="rounded-xl border border-slate-200 bg-white p-3 gap-2.5">
                    <View className="flex-row flex-wrap gap-2">
                      <FieldInput
                        label="Team Name"
                        value={editTeamName}
                        onChangeText={setEditTeamName}
                      />
                      <FieldInput
                        label="Code"
                        value={editTeamCode}
                        onChangeText={setEditTeamCode}
                      />
                      <FieldInput
                        label="Color Hex"
                        value={editTeamColor}
                        onChangeText={setEditTeamColor}
                      />
                    </View>
                    <View className="self-start">
                      <ActionButton
                        small
                        label="Save Team"
                        onPress={() => editTeamMut.mutate()}
                        loading={editTeamMut.isPending}
                      />
                    </View>
                  </View>
                )}
              </View>
            );
          })}
        </View>

        <PaginationBar
          page={page}
          totalPages={totalPages}
          totalCount={totalCount}
          onPageChange={setPage}
        />
      </SectionCard>

      <SectionCard
        title="Team Leader Assignments"
        subtitle="Link users (role: team_leader) to manage their house roster"
      >
        {teams.length > 0 && profiles.length > 0 ? (
          <View className="gap-3 mb-4">
            <ChipSelect
              label="Team"
              value={selectedTeamId || teams[0].id}
              onChange={setSelectedTeamId}
              options={teams.map((t) => ({ value: t.id, label: t.name }))}
            />
            <ChipSelect
              label="User Profile"
              value={selectedProfileId || profiles[0].id}
              onChange={setSelectedProfileId}
              options={profiles.map((p) => ({
                value: p.id,
                label: `${p.full_name} (${p.role_key})`,
              }))}
            />
            <View className="self-start">
              <ActionButton
                label="Assign Team Leader"
                onPress={() => assignMut.mutate()}
                loading={assignMut.isPending}
              />
            </View>
          </View>
        ) : (
          <Text className="text-xs text-[#64748B]">
            Users must register first before they can be assigned to a team.
          </Text>
        )}

        <View className="gap-2">
          {assignments.map((a) => (
            <View
              key={a.id}
              className="flex-row items-center justify-between rounded-xl border border-slate-200/70 bg-[#F8FAFC] px-4 py-2.5"
            >
              <Text className="text-xs font-bold text-[#0F172A] flex-1 pr-2">
                {profileMap.get(a.profile_id)?.full_name ?? a.profile_id} →{" "}
                {teamMap.get(a.team_id)?.name ?? a.team_id}
              </Text>
              <ActionButton
                small
                variant="danger"
                label="Unassign"
                onPress={() => removeAssignMut.mutate(a.id)}
              />
            </View>
          ))}
        </View>
      </SectionCard>
    </View>
  );
}
