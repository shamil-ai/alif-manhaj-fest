import React, { useMemo, useState } from "react";
import { View, Text, Pressable } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  autoAssignChestNumbers,
  autoAssignCodeLetters,
  bulkTransferCandidates,
  createCandidate,
  createEntry,
  deleteCandidate,
  deleteEntry,
  getAdminCandidates,
  getAdminEntries,
  getAdminFestivals,
  getCandidateTransferLogs,
  rollbackCandidateTransfer,
  updateCandidate,
  updateEntry,
  updateFestival,
} from "@/lib/api/adminApi";
import { getCategories, getItems, getTeams } from "@/lib/api/publicApi";
import { CheckinStatus } from "@/types/database";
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
import { CandidateCsvImporter } from "./CandidateCsvImporter";
import { CandidateChestCardsPrint } from "./CandidateChestCardsPrint";

export function CandidatesSection({ festivalId }: { festivalId: string }) {
  const queryClient = useQueryClient();
  const [msg, setMsg] = useState<{ err?: string; ok?: string }>({});

  const { data: festivals = [] } = useQuery({
    queryKey: ["admin-festivals"],
    queryFn: getAdminFestivals,
  });
  const { data: teams = [] } = useQuery({
    queryKey: ["public-teams"],
    queryFn: getTeams,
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
    queryKey: ["admin-candidates"],
    queryFn: getAdminCandidates,
  });
  const { data: transferLogs = [] } = useQuery({
    queryKey: ["admin-transfer-logs"],
    queryFn: getCandidateTransferLogs,
  });

  const activeFest = festivals.find((f) => f.id === festivalId) ?? festivals[0];
  const chestLocked = Boolean(activeFest?.chest_numbers_locked);

  // Filters & Sub-panels
  const [search, setSearch] = useState("");
  const [filterTeamId, setFilterTeamId] = useState("all");
  const [filterCatId, setFilterCatId] = useState("all");
  const [showCsvWizard, setShowCsvWizard] = useState(false);
  const [showChestCards, setShowChestCards] = useState(false);

  // Chest number manager
  const [chestMode, setChestMode] = useState<"sequential" | "grouped">("grouped");
  const [chestStart, setChestStart] = useState("101");

  // Unit transfer
  const [transferTargetTeamId, setTransferTargetTeamId] = useState("");
  const [transferReason, setTransferReason] = useState("");

  // Candidate form
  const [chestNo, setChestNo] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [candTeamId, setCandTeamId] = useState("");
  const [candCatId, setCandCatId] = useState("");

  // Edit candidate state
  const [editingCandId, setEditingCandId] = useState<string | null>(null);
  const [editCandChest, setEditCandChest] = useState("");
  const [editCandName, setEditCandName] = useState("");
  const [editCandPhone, setEditCandPhone] = useState("");
  const [editCandTeamId, setEditCandTeamId] = useState("");
  const [editCandCatId, setEditCandCatId] = useState("");

  // Entry form
  const [selectedItemId, setSelectedItemId] = useState("");
  const [entryCandId, setEntryCandId] = useState("");
  const [groupName, setGroupName] = useState("");
  const activeItemId = selectedItemId || items[0]?.id || "";
  const activeItem = items.find((i) => i.id === activeItemId);

  const { data: entries = [] } = useQuery({
    queryKey: ["admin-entries", activeItemId],
    queryFn: () => getAdminEntries(activeItemId),
    enabled: Boolean(activeItemId),
  });

  const filteredCandidates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return candidates.filter((c) => {
      if (filterTeamId !== "all" && c.team_id !== filterTeamId) return false;
      if (filterCatId !== "all" && c.category_id !== filterCatId) return false;
      if (q) {
        const hay = `${c.chest_number} ${c.full_name} ${c.phone ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [candidates, filterTeamId, filterCatId, search]);

  const { page, setPage, totalPages, pagedItems, totalCount } = usePagination(
    filteredCandidates,
    25
  );

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-candidates"] });
    queryClient.invalidateQueries({ queryKey: ["public-candidates"] });
    queryClient.invalidateQueries({ queryKey: ["public-participants"] });
    queryClient.invalidateQueries({ queryKey: ["public-results"] });
    queryClient.invalidateQueries({ queryKey: ["public-leaderboard"] });
  };

  const addCandMut = useMutation({
    mutationFn: () => {
      const teamId = candTeamId || teams[0]?.id;
      const catId = candCatId || categories[0]?.id;
      if (!teamId || !catId || !chestNo.trim() || !fullName.trim()) {
        throw new Error("Chest number, name, team, and category are required.");
      }
      return createCandidate({
        festival_id: festivalId,
        team_id: teamId,
        category_id: catId,
        chest_number: chestNo.trim(),
        full_name: fullName.trim(),
        full_name_ml: null,
        full_name_ar: null,
        phone: phone.trim() || null,
        is_terminated: false,
      });
    },
    onSuccess: () => {
      invalidateAll();
      setChestNo("");
      setFullName("");
      setPhone("");
      setMsg({ ok: "Candidate created." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const delCandMut = useMutation({
    mutationFn: deleteCandidate,
    onSuccess: () => {
      invalidateAll();
      setMsg({ ok: "Candidate deleted." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const editCandMut = useMutation({
    mutationFn: () => {
      if (!editingCandId || !editCandName.trim() || !editCandChest.trim()) {
        throw new Error("Chest number and full name are required.");
      }
      const existing = candidates.find((c) => c.id === editingCandId);
      if (chestLocked && existing && existing.chest_number !== editCandChest.trim()) {
        throw new Error("Chest numbers are locked. Unlock Chest Numbers to modify.");
      }
      return updateCandidate(editingCandId, {
        chest_number: editCandChest.trim(),
        full_name: editCandName.trim(),
        phone: editCandPhone.trim() || null,
        team_id: editCandTeamId,
        category_id: editCandCatId,
      });
    },
    onSuccess: () => {
      invalidateAll();
      setEditingCandId(null);
      setMsg({ ok: "Candidate details & profile slug updated." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const autoChestMut = useMutation({
    mutationFn: () => {
      if (chestLocked) {
        throw new Error("Chest numbers are locked. Unlock first to reassign.");
      }
      return autoAssignChestNumbers({
        candidates,
        categories,
        teams,
        mode: chestMode,
        startNumber: Number(chestStart) || 101,
      });
    },
    onSuccess: (count) => {
      invalidateAll();
      setMsg({ ok: `Assigned chest numbers to ${count} candidates (${chestMode}).` });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const toggleChestLockMut = useMutation({
    mutationFn: () => {
      if (!activeFest) throw new Error("Active festival record not found.");
      return updateFestival(activeFest.id, {
        chest_numbers_locked: !chestLocked,
      });
    },
    onSuccess: (upd) => {
      queryClient.invalidateQueries({ queryKey: ["admin-festivals"] });
      setMsg({
        ok: upd.chest_numbers_locked
          ? "Chest numbers locked across festival."
          : "Chest numbers unlocked.",
      });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const transferMut = useMutation({
    mutationFn: () => {
      const targetId = transferTargetTeamId || teams[0]?.id;
      if (!targetId) throw new Error("Select target team.");
      if (filteredCandidates.length === 0) {
        throw new Error("Filter at least 1 candidate to transfer.");
      }
      return bulkTransferCandidates({
        festival_id: festivalId,
        candidates: filteredCandidates,
        to_team_id: targetId,
        reason: transferReason || "Admin bulk unit transfer",
      });
    },
    onSuccess: (logRow) => {
      invalidateAll();
      queryClient.invalidateQueries({ queryKey: ["admin-transfer-logs"] });
      setTransferReason("");
      setMsg({
        ok: `Transferred ${logRow.candidate_snapshots.length} filtered candidate(s). Rollback available below.`,
      });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const rollbackMut = useMutation({
    mutationFn: rollbackCandidateTransfer,
    onSuccess: () => {
      invalidateAll();
      queryClient.invalidateQueries({ queryKey: ["admin-transfer-logs"] });
      setMsg({ ok: "Unit transfer rolled back successfully." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const addEntryMut = useMutation({
    mutationFn: () => {
      if (!activeItem) throw new Error("Select a program item.");
      const candId = entryCandId || candidates[0]?.id;
      const cand = candidates.find((c) => c.id === candId);
      if (!cand) throw new Error("Select a candidate.");
      return createEntry({
        festival_id: festivalId,
        item_id: activeItem.id,
        candidate_id: activeItem.is_group ? null : cand.id,
        team_id: cand.team_id,
        entry_kind: activeItem.is_group ? "group" : "individual",
        group_name: activeItem.is_group ? groupName.trim() || cand.full_name : null,
        code_letter: null,
        checkin_status: "registered",
        is_verified: false,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-entries", activeItemId] });
      setGroupName("");
      setMsg({ ok: "Program entry registered." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const checkinMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: CheckinStatus }) =>
      updateEntry(id, { checkin_status: status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-entries", activeItemId] });
    },
  });

  const assignCodesMut = useMutation({
    mutationFn: () => autoAssignCodeLetters(activeItemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-entries", activeItemId] });
      setMsg({ ok: "Blind code letters assigned randomly." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const delEntryMut = useMutation({
    mutationFn: deleteEntry,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-entries", activeItemId] });
    },
  });

  const teamMap = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const catMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );
  const candMap = useMemo(
    () => new Map(candidates.map((c) => [c.id, c])),
    [candidates]
  );

  return (
    <View className="gap-5">
      <FeedbackBanner error={msg.err} success={msg.ok} />

      {showChestCards && (
        <CandidateChestCardsPrint
          candidates={candidates}
          teams={teams}
          categories={categories}
          onClose={() => setShowChestCards(false)}
        />
      )}

      {/* Candidates Roster & Tools */}
      <SectionCard
        hideOnPrint
        title={`Candidates Roster (${candidates.length})`}
        subtitle="Add, search, filter, bulk CSV import, assign/lock chest numbers & print QR chest cards"
        right={
          <View className="flex-row flex-wrap gap-2">
            <ActionButton
              small
              variant={showCsvWizard ? "secondary" : "outline"}
              label={showCsvWizard ? "Hide CSV Importer" : "Bulk CSV / Excel Import"}
              onPress={() => setShowCsvWizard((p) => !p)}
            />
            <ActionButton
              small
              variant={showChestCards ? "secondary" : "amber"}
              label="Printable QR Chest Cards"
              onPress={() => setShowChestCards((p) => !p)}
            />
          </View>
        }
      >
        {showCsvWizard && (
          <View className="mb-5">
            <CandidateCsvImporter
              festivalId={festivalId}
              teams={teams}
              categories={categories}
              onDone={(m) => {
                setMsg({ ok: m });
                setShowCsvWizard(false);
              }}
              onError={(err) => setMsg({ err })}
            />
          </View>
        )}

        {/* Chest Number Manager & Lock/Unlock */}
        <View className="mb-5 rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-4 gap-3">
          <View className="flex-row flex-wrap items-center justify-between gap-2">
            <Text className="text-xs font-extrabold uppercase tracking-wider text-[#0038FF]">
              Chest Number Manager ({chestLocked ? "LOCKED" : "UNLOCKED"})
            </Text>
            <ActionButton
              small
              variant={chestLocked ? "danger" : "outline"}
              label={chestLocked ? "Unlock Chest Numbers" : "Final Lock Chest Numbers"}
              onPress={() => toggleChestLockMut.mutate()}
              loading={toggleChestLockMut.isPending}
            />
          </View>
          <View className="flex-row flex-wrap items-end gap-3">
            <ChipSelect
              label="Assignment Mode"
              value={chestMode}
              onChange={setChestMode}
              options={[
                { value: "grouped", label: "Grouped by Category & Team" },
                { value: "sequential", label: "Sequential Alphabetical" },
              ]}
            />
            <FieldInput
              label="Start #"
              value={chestStart}
              onChangeText={setChestStart}
              keyboardType="numeric"
            />
            <ActionButton
              small
              variant="secondary"
              disabled={chestLocked}
              label="Auto-Assign Chest #s"
              onPress={() => autoChestMut.mutate()}
              loading={autoChestMut.isPending}
            />
          </View>
        </View>

        {/* Add Candidate Form */}
        <View className="gap-3 mb-5 border-b border-slate-200/70 pb-5">
          <View className="flex-row flex-wrap gap-3">
            <FieldInput
              label="Chest #"
              value={chestNo}
              onChangeText={setChestNo}
              placeholder="401"
            />
            <FieldInput
              label="Full Name"
              value={fullName}
              onChangeText={setFullName}
              placeholder="Muhammad Ameen"
            />
            <FieldInput
              label="Phone"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
          </View>
          {teams.length > 0 && (
            <ChipSelect
              label="Team"
              value={candTeamId || teams[0].id}
              onChange={setCandTeamId}
              options={teams.map((t) => ({ value: t.id, label: t.name }))}
            />
          )}
          {categories.length > 0 && (
            <ChipSelect
              label="Category"
              value={candCatId || categories[0].id}
              onChange={setCandCatId}
              options={categories.map((c) => ({ value: c.id, label: c.name }))}
            />
          )}
          <View className="self-start">
            <ActionButton
              label="Add Candidate"
              onPress={() => addCandMut.mutate()}
              loading={addCandMut.isPending}
            />
          </View>
        </View>

        {/* Search & Filter */}
        <View className="gap-3 mb-4">
          <AdminSearchBar
            value={search}
            onChangeText={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Search candidate by chest #, name, or phone..."
          />
          <View className="flex-row flex-wrap gap-3">
            <ChipSelect
              label="Filter Team"
              value={filterTeamId}
              onChange={(v) => {
                setFilterTeamId(v);
                setPage(1);
              }}
              options={[
                { value: "all", label: "All Teams" },
                ...teams.map((t) => ({ value: t.id, label: t.name })),
              ]}
            />
            <ChipSelect
              label="Filter Category"
              value={filterCatId}
              onChange={(v) => {
                setFilterCatId(v);
                setPage(1);
              }}
              options={[
                { value: "all", label: "All Categories" },
                ...categories.map((c) => ({ value: c.id, label: c.name })),
              ]}
            />
          </View>
        </View>

        {/* Candidates List (25/page) */}
        <View className="gap-2">
          {pagedItems.map((c) => {
            const isEditing = editingCandId === c.id;
            return (
              <View
                key={c.id}
                className="rounded-xl border border-slate-200/70 bg-[#F8FAFC] px-4 py-2.5 gap-2.5"
              >
                <View className="flex-row items-center justify-between gap-2">
                  <View className="flex-1">
                    <Text className="text-xs font-extrabold text-[#0F172A]">
                      #{c.chest_number} • {c.full_name}
                    </Text>
                    <Text className="text-[11px] text-[#475569]">
                      {teamMap.get(c.team_id)?.name ?? ""} •{" "}
                      {catMap.get(c.category_id)?.name ?? ""} • /{c.slug}
                    </Text>
                  </View>
                  <View className="flex-row gap-2">
                    <ActionButton
                      small
                      variant="outline"
                      label={isEditing ? "Cancel" : "Edit"}
                      onPress={() => {
                        if (isEditing) {
                          setEditingCandId(null);
                        } else {
                          setEditingCandId(c.id);
                          setEditCandChest(c.chest_number);
                          setEditCandName(c.full_name);
                          setEditCandPhone(c.phone ?? "");
                          setEditCandTeamId(c.team_id);
                          setEditCandCatId(c.category_id);
                        }
                      }}
                    />
                    <ActionButton
                      small
                      variant="danger"
                      label="Delete"
                      onPress={() => delCandMut.mutate(c.id)}
                    />
                  </View>
                </View>

                {isEditing && (
                  <View className="rounded-xl border border-slate-200 bg-white p-3 gap-2.5">
                    <View className="flex-row flex-wrap gap-2">
                      <FieldInput
                        label="Chest #"
                        value={editCandChest}
                        editable={!chestLocked}
                        onChangeText={setEditCandChest}
                      />
                      <FieldInput
                        label="Full Name (Auto-Updates Slug)"
                        value={editCandName}
                        onChangeText={setEditCandName}
                      />
                      <FieldInput
                        label="Phone"
                        value={editCandPhone}
                        onChangeText={setEditCandPhone}
                      />
                    </View>
                    {teams.length > 0 && (
                      <ChipSelect
                        label="Team"
                        value={editCandTeamId}
                        onChange={setEditCandTeamId}
                        options={teams.map((t) => ({ value: t.id, label: t.name }))}
                      />
                    )}
                    {categories.length > 0 && (
                      <ChipSelect
                        label="Category"
                        value={editCandCatId}
                        onChange={setEditCandCatId}
                        options={categories.map((cat) => ({
                          value: cat.id,
                          label: cat.name,
                        }))}
                      />
                    )}
                    <View className="self-start">
                      <ActionButton
                        small
                        label="Save Candidate"
                        onPress={() => editCandMut.mutate()}
                        loading={editCandMut.isPending}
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

        {/* Bulk Unit Transfer & Rollback */}
        {teams.length > 0 && (
          <View className="mt-5 rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-4 gap-3">
            <Text className="text-xs font-extrabold uppercase tracking-wider text-[#0038FF]">
              Bulk Unit Transfer &amp; Rollback ({filteredCandidates.length} filtered)
            </Text>
            <ChipSelect
              label="Target Team"
              value={transferTargetTeamId || teams[0].id}
              onChange={setTransferTargetTeamId}
              options={teams.map((t) => ({ value: t.id, label: t.name }))}
            />
            <View className="flex-row flex-wrap items-end gap-2">
              <FieldInput
                label="Transfer Reason"
                value={transferReason}
                onChangeText={setTransferReason}
                placeholder="e.g. House rebalancing for Senior group"
              />
              <ActionButton
                small
                variant="amber"
                label={`Transfer ${filteredCandidates.length} Filtered`}
                onPress={() => transferMut.mutate()}
                loading={transferMut.isPending}
              />
            </View>

            {transferLogs.length > 0 && (
              <View className="gap-1.5 pt-2 border-t border-slate-200/70">
                {transferLogs.slice(0, 5).map((tl) => (
                  <View
                    key={tl.id}
                    className="flex-row items-center justify-between rounded-xl border border-slate-200/70 bg-white px-3 py-2 gap-2"
                  >
                    <Text className="text-[11px] text-[#0F172A] flex-1">
                      Moved {tl.candidate_snapshots.length} candidate(s) →{" "}
                      {teamMap.get(tl.to_team_id)?.name ?? tl.to_team_id} ({tl.reason})
                    </Text>
                    {tl.rolled_back ? (
                      <Text className="text-[10px] font-bold text-[#64748B]">
                        ROLLED BACK
                      </Text>
                    ) : (
                      <ActionButton
                        small
                        variant="outline"
                        label="Rollback"
                        onPress={() => rollbackMut.mutate(tl)}
                        loading={rollbackMut.isPending}
                      />
                    )}
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </SectionCard>

      {/* Stage Check-In & Program Entries */}
      <SectionCard
        hideOnPrint
        title="Program Entries, Check-In & Blind Code Letters"
        subtitle="Register participants into items, mark stage check-ins, and generate blind code letters for judges"
        right={
          activeItemId ? (
            <ActionButton
              small
              variant="secondary"
              label="Assign Code Letters"
              onPress={() => assignCodesMut.mutate()}
              loading={assignCodesMut.isPending}
            />
          ) : null
        }
      >
        {items.length > 0 && (
          <View className="gap-3 mb-4">
            <ChipSelect
              label="Program Item"
              value={activeItemId}
              onChange={setSelectedItemId}
              options={items.map((i) => ({
                value: i.id,
                label: `${i.code} ${i.name}`,
              }))}
            />

            {candidates.length > 0 && (
              <ChipSelect
                label={
                  activeItem?.is_group
                    ? "Team Representative Candidate"
                    : "Candidate"
                }
                value={entryCandId || candidates[0].id}
                onChange={setEntryCandId}
                options={candidates.map((c) => ({
                  value: c.id,
                  label: `#${c.chest_number} ${c.full_name}`,
                }))}
              />
            )}

            {activeItem?.is_group && (
              <FieldInput
                label="Group / Team Label"
                value={groupName}
                onChangeText={setGroupName}
                placeholder="Al-Qalam Burda Squad"
              />
            )}

            <View className="self-start">
              <ActionButton
                label="Register Entry"
                onPress={() => addEntryMut.mutate()}
                loading={addEntryMut.isPending}
              />
            </View>
          </View>
        )}

        <View className="gap-2.5">
          {entries.length === 0 ? (
            <Text className="text-xs text-[#64748B]">
              No entries registered yet for this item.
            </Text>
          ) : (
            entries.map((entry) => {
              const cand = entry.candidate_id
                ? candMap.get(entry.candidate_id)
                : null;
              const team = teamMap.get(entry.team_id);
              return (
                <View
                  key={entry.id}
                  className="rounded-2xl border border-slate-200/70 bg-[#F8FAFC] p-3.5 gap-2"
                >
                  <View className="flex-row items-center justify-between">
                    <View>
                      <Text className="text-xs font-extrabold text-[#0F172A]">
                        {cand
                          ? `#${cand.chest_number} ${cand.full_name}`
                          : entry.group_name || "Group Entry"}{" "}
                        ({team?.code})
                      </Text>
                      <Text className="text-[11px] text-[#64748B]">
                        Code Letter:{" "}
                        <Text className="font-extrabold text-[#0038FF]">
                          {entry.code_letter || "Unassigned"}
                        </Text>{" "}
                        • Status: {entry.checkin_status}
                      </Text>
                    </View>
                    <ActionButton
                      small
                      variant="danger"
                      label="Remove"
                      onPress={() => delEntryMut.mutate(entry.id)}
                    />
                  </View>

                  <View className="flex-row flex-wrap gap-1.5">
                    {(
                      [
                        "registered",
                        "checked_in",
                        "performed",
                        "absent",
                      ] as CheckinStatus[]
                    ).map((st) => (
                      <ActionButton
                        key={st}
                        small
                        variant={entry.checkin_status === st ? "primary" : "outline"}
                        label={st}
                        onPress={() => checkinMut.mutate({ id: entry.id, status: st })}
                      />
                    ))}
                  </View>
                </View>
              );
            })
          )}
        </View>
      </SectionCard>
    </View>
  );
}
