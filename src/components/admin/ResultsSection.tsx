import React, { useMemo, useState } from "react";
import { View, Text } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createGraceMark,
  deleteGraceMark,
  deleteResult,
  getAdminCandidates,
  getAdminResultEntries,
  getAdminResults,
  getAdminSchedules,
  getGraceMarks,
  getMarkEntries,
  setResultPublished,
  submitAllGraceMarks,
  tabulateScheduleMarksToResult,
  updateResultEntry,
  upsertResultWithEntries,
} from "@/lib/api/adminApi";
import { getCategories, getItems, getTeams } from "@/lib/api/publicApi";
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

export function ResultsSection({ festivalId }: { festivalId: string }) {
  const queryClient = useQueryClient();
  const [msg, setMsg] = useState<{ err?: string; ok?: string }>({});

  const { data: categories = [] } = useQuery({
    queryKey: ["public-categories"],
    queryFn: getCategories,
  });
  const { data: items = [] } = useQuery({
    queryKey: ["public-items"],
    queryFn: () => getItems(),
  });
  const { data: schedules = [] } = useQuery({
    queryKey: ["admin-schedules"],
    queryFn: getAdminSchedules,
  });
  const { data: teams = [] } = useQuery({
    queryKey: ["public-teams"],
    queryFn: getTeams,
  });
  const { data: candidates = [] } = useQuery({
    queryKey: ["admin-candidates"],
    queryFn: getAdminCandidates,
  });
  const { data: results = [] } = useQuery({
    queryKey: ["admin-results"],
    queryFn: getAdminResults,
  });
  const { data: resultEntries = [] } = useQuery({
    queryKey: ["admin-result-entries"],
    queryFn: () => getAdminResultEntries(),
  });
  const { data: allMarks = [] } = useQuery({
    queryKey: ["admin-all-marks"],
    queryFn: () => getMarkEntries(),
  });
  const { data: graceMarks = [] } = useQuery({
    queryKey: ["admin-grace-marks"],
    queryFn: getGraceMarks,
  });

  // Search & Filter for Results
  const [search, setSearch] = useState("");
  const [filterCatId, setFilterCatId] = useState("all");
  const [filterPub, setFilterPub] = useState<"all" | "published" | "draft">("all");

  // Tabulate state
  const [tabScheduleId, setTabScheduleId] = useState("");

  // Quick manual result state
  const [manualItemId, setManualItemId] = useState("");
  const [firstCandId, setFirstCandId] = useState("");
  const [firstPoints, setFirstPoints] = useState("10");
  const [secondCandId, setSecondCandId] = useState("");
  const [secondPoints, setSecondPoints] = useState("8");
  const [thirdCandId, setThirdCandId] = useState("");
  const [thirdPoints, setThirdPoints] = useState("5");

  // Inline winner entry edit state
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editPos, setEditPos] = useState("1");
  const [editGrade, setEditGrade] = useState<"A+" | "A" | "B" | "C" | "D">("A");
  const [editMarks, setEditMarks] = useState("");
  const [editPoints, setEditPoints] = useState("10");
  const [editCandId, setEditCandId] = useState("");
  const [editTeamId, setEditTeamId] = useState("");

  // Grace Marks Workspace state
  const [graceTeamId, setGraceTeamId] = useState("");
  const [graceCandId, setGraceCandId] = useState("");
  const [gracePoints, setGracePoints] = useState("5");
  const [graceReason, setGraceReason] = useState("");

  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const teamMap = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const candMap = useMemo(
    () => new Map(candidates.map((c) => [c.id, c])),
    [candidates]
  );

  const filteredResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    return results.filter((res) => {
      const item = itemMap.get(res.item_id);
      if (filterCatId !== "all" && item?.category_id !== filterCatId) return false;
      if (filterPub === "published" && !res.is_published) return false;
      if (filterPub === "draft" && res.is_published) return false;
      if (q) {
        const entries = resultEntries.filter((re) => re.result_id === res.id);
        const hay = `${item?.name ?? ""} ${item?.code ?? ""} ${entries
          .map((e) => {
            const c = e.candidate_id ? candMap.get(e.candidate_id) : null;
            const t = teamMap.get(e.team_id);
            return `${c?.full_name ?? ""} ${c?.chest_number ?? ""} ${t?.name ?? ""}`;
          })
          .join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    results,
    filterCatId,
    filterPub,
    search,
    itemMap,
    resultEntries,
    candMap,
    teamMap,
  ]);

  const { page, setPage, totalPages, pagedItems, totalCount } = usePagination(
    filteredResults,
    25
  );

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-results"] });
    queryClient.invalidateQueries({ queryKey: ["admin-result-entries"] });
    queryClient.invalidateQueries({ queryKey: ["admin-grace-marks"] });
    queryClient.invalidateQueries({ queryKey: ["public-results"] });
    queryClient.invalidateQueries({ queryKey: ["public-leaderboard"] });
    queryClient.invalidateQueries({ queryKey: ["public-festival"] });
    queryClient.invalidateQueries({ queryKey: ["public-snapshot"] });
  };

  const editEntryMut = useMutation({
    mutationFn: () => {
      if (!editingEntryId) throw new Error("No entry selected.");
      const parsedPos = Number(editPos);
      const parsedPts = Number(editPoints);
      const parsedMarks = editMarks.trim() === "" ? null : Number(editMarks);
      return updateResultEntry(editingEntryId, {
        position: Number.isFinite(parsedPos) && parsedPos > 0 ? parsedPos : null,
        grade: editGrade,
        total_marks:
          parsedMarks !== null && Number.isFinite(parsedMarks)
            ? parsedMarks
            : null,
        points_awarded: Number.isFinite(parsedPts) ? parsedPts : 0,
        candidate_id: editCandId || null,
        team_id: editTeamId,
      });
    },
    onSuccess: () => {
      invalidateAll();
      setEditingEntryId(null);
      setMsg({ ok: "Winner entry marks & details updated." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const tabulateMut = useMutation({
    mutationFn: () => {
      const sId = tabScheduleId || schedules[0]?.id;
      const sched = schedules.find((s) => s.id === sId);
      const item = sched ? items.find((i) => i.id === sched.item_id) : null;
      if (!sched || !item) throw new Error("Select a valid schedule.");
      return tabulateScheduleMarksToResult({
        festival_id: festivalId,
        schedule_id: sched.id,
        item,
        publishImmediately: false,
      });
    },
    onSuccess: () => {
      invalidateAll();
      setMsg({ ok: "Tabulated judge marks into draft result!" });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const saveManualMut = useMutation({
    mutationFn: () => {
      const itemId = manualItemId || items[0]?.id;
      if (!itemId) throw new Error("Select an item.");
      const picks = [
        { pos: 1, cid: firstCandId || candidates[0]?.id, pts: Number(firstPoints) || 10 },
        { pos: 2, cid: secondCandId, pts: Number(secondPoints) || 8 },
        { pos: 3, cid: thirdCandId, pts: Number(thirdPoints) || 5 },
      ].filter((p) => Boolean(p.cid));

      const entries = picks.map((p) => {
        const cand = candidates.find((c) => c.id === p.cid)!;
        return {
          candidate_id: cand.id,
          team_id: cand.team_id,
          position: p.pos,
          grade: "A" as const,
          total_marks: null,
          points_awarded: p.pts,
        };
      });

      return upsertResultWithEntries({
        festival_id: festivalId,
        item_id: itemId,
        is_published: false,
        entries,
      });
    },
    onSuccess: () => {
      invalidateAll();
      setMsg({ ok: "Saved draft result." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const publishMut = useMutation({
    mutationFn: ({ id, pub }: { id: string; pub: boolean }) =>
      setResultPublished(id, pub),
    onSuccess: () => {
      invalidateAll();
      setMsg({ ok: "Public visibility updated." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const delMut = useMutation({
    mutationFn: deleteResult,
    onSuccess: invalidateAll,
  });

  const saveDraftGraceMut = useMutation({
    mutationFn: () => {
      const tId = graceTeamId || teams[0]?.id;
      if (!tId) throw new Error("Select a team.");
      const pts = Number(gracePoints);
      if (!Number.isFinite(pts) || pts === 0) {
        throw new Error("Enter valid non-zero grace points.");
      }
      return createGraceMark({
        festival_id: festivalId,
        team_id: tId,
        candidate_id: graceCandId || null,
        reason: graceReason.trim() || "Festival grace points",
        points: pts,
      });
    },
    onSuccess: () => {
      invalidateAll();
      setGraceReason("");
      setMsg({ ok: "Grace mark saved as draft. Click 'All Submit' to finalize." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const allSubmitGraceMut = useMutation({
    mutationFn: () => submitAllGraceMarks(festivalId),
    onSuccess: (cnt) => {
      invalidateAll();
      setMsg({
        ok: `Finalized ${cnt} draft grace mark(s) — championship totals updated!`,
      });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const draftGraceCount = graceMarks.filter((g) => g.status === "draft").length;

  return (
    <View className="gap-5">
      <FeedbackBanner error={msg.err} success={msg.ok} />

      {/* Grace Marks Workspace */}
      <SectionCard
        title={`Grace Marks Workspace (${graceMarks.length})`}
        subtitle="Enter draft grace marks per team/candidate (Save Draft), then click All Submit to add to championship totals"
        right={
          <ActionButton
            small
            variant="amber"
            disabled={draftGraceCount === 0}
            label={`All Submit (${draftGraceCount} Drafts)`}
            onPress={() => allSubmitGraceMut.mutate()}
            loading={allSubmitGraceMut.isPending}
          />
        }
      >
        <View className="gap-3 mb-4">
          {teams.length > 0 && (
            <ChipSelect
              label="Team"
              value={graceTeamId || teams[0].id}
              onChange={setGraceTeamId}
              options={teams.map((t) => ({ value: t.id, label: t.name }))}
            />
          )}
          {candidates.length > 0 && (
            <ChipSelect
              label="Candidate (Optional)"
              value={graceCandId}
              onChange={setGraceCandId}
              options={[
                { value: "", label: "Team-Wide Grace" },
                ...candidates.map((c) => ({
                  value: c.id,
                  label: `#${c.chest_number} ${c.full_name}`,
                })),
              ]}
            />
          )}
          <View className="flex-row flex-wrap gap-3 items-end">
            <FieldInput
              label="Grace Points"
              value={gracePoints}
              onChangeText={setGracePoints}
              keyboardType="numeric"
            />
            <FieldInput
              label="Reason"
              value={graceReason}
              onChangeText={setGraceReason}
              placeholder="e.g. Cultural Parade / Discipline Bonus"
            />
            <ActionButton
              label="Save Draft"
              onPress={() => saveDraftGraceMut.mutate()}
              loading={saveDraftGraceMut.isPending}
            />
          </View>
        </View>

        {graceMarks.length > 0 && (
          <View className="gap-2">
            {graceMarks.map((g) => {
              const team = teamMap.get(g.team_id);
              const cand = g.candidate_id ? candMap.get(g.candidate_id) : null;
              return (
                <View
                  key={g.id}
                  className="flex-row flex-wrap items-center justify-between rounded-xl border border-slate-200/70 bg-[#F8FAFC] px-3.5 py-2.5 gap-2"
                >
                  <View className="flex-1">
                    <Text className="text-xs font-extrabold text-[#0F172A]">
                      {team?.name ?? g.team_id}
                      {cand ? ` • #${cand.chest_number} ${cand.full_name}` : ""} •{" "}
                      <Text className="text-[#00A878]">+{g.points} pts</Text>
                    </Text>
                    <Text className="text-[11px] text-[#64748B]">
                      {g.reason} •{" "}
                      <Text
                        className={`font-extrabold uppercase ${
                          g.status === "submitted" ? "text-[#0038FF]" : "text-[#FF5500]"
                        }`}
                      >
                        {g.status}
                      </Text>
                    </Text>
                  </View>
                  <ActionButton
                    small
                    variant="danger"
                    label="Delete"
                    onPress={() =>
                      deleteGraceMark(g.id).then(() => invalidateAll())
                    }
                  />
                </View>
              );
            })}
          </View>
        )}
      </SectionCard>

      {/* Auto-Tabulate from Judge Marks */}
      <SectionCard
        title="Auto-Tabulate from Judge Marks"
        subtitle={`Total mark entries recorded: ${allMarks.length} (respects A+ thresholds & boost items)`}
      >
        {schedules.length > 0 ? (
          <View className="gap-3">
            <ChipSelect
              label="Schedule to Tabulate"
              value={tabScheduleId || schedules[0].id}
              onChange={setTabScheduleId}
              options={schedules.map((s) => ({
                value: s.id,
                label: `${s.day_label}: ${itemMap.get(s.item_id)?.name ?? s.item_id}`,
              }))}
            />
            <View className="self-start">
              <ActionButton
                label="Tabulate Marks → Draft Result"
                onPress={() => tabulateMut.mutate()}
                loading={tabulateMut.isPending}
              />
            </View>
          </View>
        ) : (
          <Text className="text-xs text-[#64748B]">No schedules found.</Text>
        )}
      </SectionCard>

      {/* Manual Result Entry */}
      <SectionCard
        title="Manual Result Entry (Draft)"
        subtitle="Select winners directly and toggle Public Show/Hide when ready"
      >
        {items.length > 0 && candidates.length > 0 && (
          <View className="gap-3">
            <ChipSelect
              label="Competition Item"
              value={manualItemId || items[0].id}
              onChange={setManualItemId}
              options={items.map((i) => ({
                value: i.id,
                label: `${i.code} ${i.name}`,
              }))}
            />
            <ChipSelect
              label="1st Place Candidate"
              value={firstCandId || candidates[0].id}
              onChange={setFirstCandId}
              options={candidates.map((c) => ({
                value: c.id,
                label: `#${c.chest_number} ${c.full_name}`,
              }))}
            />
            <View className="flex-row flex-wrap gap-3">
              <FieldInput
                label="1st Points"
                value={firstPoints}
                onChangeText={setFirstPoints}
                keyboardType="numeric"
              />
              <FieldInput
                label="2nd Points"
                value={secondPoints}
                onChangeText={setSecondPoints}
                keyboardType="numeric"
              />
              <FieldInput
                label="3rd Points"
                value={thirdPoints}
                onChangeText={setThirdPoints}
                keyboardType="numeric"
              />
            </View>
            <ChipSelect
              label="2nd Place Candidate (optional)"
              value={secondCandId}
              onChange={setSecondCandId}
              options={[
                { value: "", label: "None" },
                ...candidates.map((c) => ({
                  value: c.id,
                  label: `#${c.chest_number} ${c.full_name}`,
                })),
              ]}
            />
            <ChipSelect
              label="3rd Place Candidate (optional)"
              value={thirdCandId}
              onChange={setThirdCandId}
              options={[
                { value: "", label: "None" },
                ...candidates.map((c) => ({
                  value: c.id,
                  label: `#${c.chest_number} ${c.full_name}`,
                })),
              ]}
            />
            <View className="self-start">
              <ActionButton
                label="Save Draft Result"
                onPress={() => saveManualMut.mutate()}
                loading={saveManualMut.isPending}
              />
            </View>
          </View>
        )}
      </SectionCard>

      {/* All Results List with Search, Filter, Pagination & Public Show/Hide */}
      <SectionCard title={`All Results (${results.length})`}>
        <View className="gap-3 mb-4">
          <AdminSearchBar
            value={search}
            onChangeText={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Search results by item, winner, chest #, or team..."
          />
          <View className="flex-row flex-wrap gap-3">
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
            <ChipSelect
              label="Visibility"
              value={filterPub}
              onChange={(v) => {
                setFilterPub(v);
                setPage(1);
              }}
              options={[
                { value: "all", label: "All" },
                { value: "published", label: "Public (Visible)" },
                { value: "draft", label: "Hidden (Draft)" },
              ]}
            />
          </View>
        </View>

        <View className="gap-3">
          {pagedItems.map((res) => {
            const item = itemMap.get(res.item_id);
            const entries = resultEntries
              .filter((re) => re.result_id === res.id)
              .sort((a, b) => (a.position ?? 99) - (b.position ?? 99));
            return (
              <View
                key={res.id}
                className="rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-4 gap-2.5"
              >
                <View className="flex-row flex-wrap items-center justify-between gap-2">
                  <View>
                    <Text className="text-sm font-extrabold text-[#0F172A]">
                      {item?.name ?? res.item_id}
                    </Text>
                    <Text
                      className={`text-[11px] font-bold ${
                        res.is_published ? "text-[#00A878]" : "text-[#FF5500]"
                      }`}
                    >
                      {res.is_published ? "PUBLIC • VISIBLE" : "HIDDEN • DRAFT"}
                    </Text>
                  </View>
                  <View className="flex-row gap-2">
                    <ActionButton
                      small
                      variant={res.is_published ? "outline" : "primary"}
                      label={res.is_published ? "Hide from Public" : "Show on Public"}
                      onPress={() =>
                        publishMut.mutate({ id: res.id, pub: !res.is_published })
                      }
                    />
                    <ActionButton
                      small
                      variant="danger"
                      label="Delete"
                      onPress={() => delMut.mutate(res.id)}
                    />
                  </View>
                </View>

                <View className="gap-2">
                  {entries.map((re) => {
                    const cand = re.candidate_id
                      ? candMap.get(re.candidate_id)
                      : null;
                    const team = teamMap.get(re.team_id);
                    const isEditing = editingEntryId === re.id;
                    return (
                      <View
                        key={re.id}
                        className="rounded-xl border border-slate-200/70 bg-white px-3 py-2.5 gap-2"
                      >
                        <View className="flex-row flex-wrap items-center justify-between gap-2">
                          <Text className="text-xs text-[#334155] flex-1">
                            #{re.position ?? "—"} •{" "}
                            {cand
                              ? `${cand.full_name} (#${cand.chest_number})`
                              : "Group Entry"}{" "}
                            • {team?.name} • +{re.points_awarded} pts • Grade{" "}
                            {re.grade || "—"}
                            {re.total_marks !== null
                              ? ` • Marks ${re.total_marks}`
                              : ""}
                          </Text>
                          <ActionButton
                            small
                            variant="outline"
                            label={isEditing ? "Cancel" : "Edit Marks"}
                            onPress={() => {
                              if (isEditing) {
                                setEditingEntryId(null);
                              } else {
                                setEditingEntryId(re.id);
                                setEditPos(String(re.position ?? 1));
                                setEditGrade(
                                  (re.grade as "A+" | "A" | "B" | "C" | "D") || "A"
                                );
                                setEditMarks(
                                  re.total_marks !== null
                                    ? String(re.total_marks)
                                    : ""
                                );
                                setEditPoints(String(re.points_awarded));
                                setEditCandId(re.candidate_id ?? "");
                                setEditTeamId(re.team_id);
                              }
                            }}
                          />
                        </View>

                        {isEditing && (
                          <View className="border-t border-slate-200/70 pt-2.5 gap-2.5">
                            <View className="flex-row flex-wrap gap-2">
                              <FieldInput
                                label="Position"
                                value={editPos}
                                onChangeText={setEditPos}
                                keyboardType="numeric"
                              />
                              <FieldInput
                                label="Marks"
                                value={editMarks}
                                onChangeText={setEditMarks}
                                placeholder="e.g. 92"
                                keyboardType="numeric"
                              />
                              <FieldInput
                                label="Points"
                                value={editPoints}
                                onChangeText={setEditPoints}
                                keyboardType="numeric"
                              />
                            </View>
                            <ChipSelect
                              label="Grade"
                              value={editGrade}
                              onChange={setEditGrade}
                              options={[
                                { value: "A+", label: "Grade A+" },
                                { value: "A", label: "Grade A" },
                                { value: "B", label: "Grade B" },
                                { value: "C", label: "Grade C" },
                                { value: "D", label: "Grade D" },
                              ]}
                            />
                            {candidates.length > 0 && (
                              <ChipSelect
                                label="Winner Candidate"
                                value={editCandId}
                                onChange={(cid) => {
                                  setEditCandId(cid);
                                  const matched = candMap.get(cid);
                                  if (matched) setEditTeamId(matched.team_id);
                                }}
                                options={[
                                  { value: "", label: "Group / No Candidate" },
                                  ...candidates.map((c) => ({
                                    value: c.id,
                                    label: `#${c.chest_number} ${c.full_name}`,
                                  })),
                                ]}
                              />
                            )}
                            {teams.length > 0 && (
                              <ChipSelect
                                label="Team"
                                value={editTeamId}
                                onChange={setEditTeamId}
                                options={teams.map((t) => ({
                                  value: t.id,
                                  label: t.name,
                                }))}
                              />
                            )}
                            <View className="self-start">
                              <ActionButton
                                small
                                label="Save Winner Marks"
                                onPress={() => editEntryMut.mutate()}
                                loading={editEntryMut.isPending}
                              />
                            </View>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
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
    </View>
  );
}
