import React, { useMemo, useState } from "react";
import { View, Text, Pressable } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  autoAssignCodeLetters,
  createSchedule,
  createStage,
  deleteSchedule,
  deleteStage,
  getAdminCandidates,
  getAdminEntries,
  getAdminSchedules,
  previewScheduleConflicts,
  updateEntry,
  updateSchedule,
  updateStage,
} from "@/lib/api/adminApi";
import { getItems, getStages } from "@/lib/api/publicApi";
import {
  CheckinStatus,
  Schedule,
  ScheduleConflictsPreview,
  ScheduleStatus,
} from "@/types/database";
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
import { AlertTriangle, Lock, Shuffle, Unlock } from "@/components/ui/Icons";

function StageOpsDrawer({
  schedule,
  itemName,
  onFeedback,
}: {
  schedule: Schedule;
  itemName: string;
  onFeedback: (msg: { err?: string; ok?: string }) => void;
}) {
  const queryClient = useQueryClient();
  const [scanChest, setScanChest] = useState("");
  const [codeDrafts, setCodeDrafts] = useState<Record<string, string>>({});
  const [newTopic, setNewTopic] = useState("");

  const { data: entries = [] } = useQuery({
    queryKey: ["admin-entries", schedule.item_id],
    queryFn: () => getAdminEntries(schedule.item_id),
  });
  const { data: candidates = [] } = useQuery({
    queryKey: ["admin-candidates"],
    queryFn: getAdminCandidates,
  });

  const candMap = useMemo(
    () => new Map(candidates.map((c) => [c.id, c])),
    [candidates]
  );

  const topics: string[] = Array.isArray(schedule.topics_json)
    ? schedule.topics_json
    : [];

  const checkinMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: CheckinStatus }) =>
      updateEntry(id, { checkin_status: status }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["admin-entries", schedule.item_id],
      });
    },
    onError: (e: Error) => onFeedback({ err: e.message }),
  });

  const qrCheckinMut = useMutation({
    mutationFn: async () => {
      const cleaned = scanChest.replace(/^#/, "").trim().toLowerCase();
      if (!cleaned) throw new Error("Enter or scan a chest number.");
      const match = entries.find((e) => {
        const c = e.candidate_id ? candMap.get(e.candidate_id) : null;
        return c?.chest_number.toLowerCase() === cleaned;
      });
      if (!match) {
        throw new Error(`No entry for chest #${scanChest} in ${itemName}.`);
      }
      return updateEntry(match.id, { checkin_status: "checked_in" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["admin-entries", schedule.item_id],
      });
      onFeedback({ ok: `Chest #${scanChest} checked in!` });
      setScanChest("");
    },
    onError: (e: Error) => onFeedback({ err: e.message }),
  });

  const shuffleCodesMut = useMutation({
    mutationFn: () => {
      if (schedule.code_letters_locked) {
        throw new Error("Code letters are locked for this schedule.");
      }
      return autoAssignCodeLetters(schedule.item_id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["admin-entries", schedule.item_id],
      });
      onFeedback({ ok: "Blind code letters randomly drawn (A, B, C...)." });
    },
    onError: (e: Error) => onFeedback({ err: e.message }),
  });

  const saveManualCodeMut = useMutation({
    mutationFn: async ({ entryId, letter }: { entryId: string; letter: string }) => {
      if (schedule.code_letters_locked) {
        throw new Error("Unlock code letters before editing.");
      }
      return updateEntry(entryId, {
        code_letter: letter.trim().toUpperCase() || null,
        is_verified: true,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["admin-entries", schedule.item_id],
      });
      onFeedback({ ok: "Code letter updated." });
    },
    onError: (e: Error) => onFeedback({ err: e.message }),
  });

  const toggleLockCodesMut = useMutation({
    mutationFn: () =>
      updateSchedule(schedule.id, {
        code_letters_locked: !schedule.code_letters_locked,
      }),
    onSuccess: (upd) => {
      queryClient.invalidateQueries({ queryKey: ["admin-schedules"] });
      onFeedback({
        ok: upd.code_letters_locked
          ? "Blind code letters locked."
          : "Blind code letters unlocked.",
      });
    },
    onError: (e: Error) => onFeedback({ err: e.message }),
  });

  const addTopicMut = useMutation({
    mutationFn: () => {
      if (!newTopic.trim()) throw new Error("Enter a topic text.");
      const next = [...topics, newTopic.trim()];
      return updateSchedule(schedule.id, { topics_json: next });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-schedules"] });
      setNewTopic("");
      onFeedback({ ok: "Stage topic added." });
    },
    onError: (e: Error) => onFeedback({ err: e.message }),
  });

  const drawTopicMut = useMutation({
    mutationFn: () => {
      if (topics.length === 0) throw new Error("Add at least one topic first.");
      const picked = topics[Math.floor(Math.random() * topics.length)];
      return updateSchedule(schedule.id, { selected_topic: picked });
    },
    onSuccess: (upd) => {
      queryClient.invalidateQueries({ queryKey: ["admin-schedules"] });
      onFeedback({ ok: `Drawn Stage Topic: "${upd.selected_topic}"` });
    },
    onError: (e: Error) => onFeedback({ err: e.message }),
  });

  return (
    <View className="mt-2 rounded-2xl border border-[#0038FF]/20 bg-white p-4 gap-4">
      <View className="flex-row flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-2.5">
        <Text className="text-xs font-extrabold uppercase tracking-wider text-[#0038FF]">
          Stage Operations • {itemName} ({entries.length} Entries)
        </Text>
        <View className="flex-row flex-wrap gap-2">
          <Pressable
            onPress={() => shuffleCodesMut.mutate()}
            disabled={Boolean(schedule.code_letters_locked || shuffleCodesMut.isPending)}
            className={`flex-row items-center gap-1.5 rounded-xl bg-[#FFD100] px-3 py-1.5 ${
              schedule.code_letters_locked ? "opacity-45" : ""
            }`}
          >
            <Shuffle size={12} color="#0038FF" />
            <Text className="text-[11px] font-extrabold text-[#0038FF]">
              Random Code Draw
            </Text>
          </Pressable>
          <Pressable
            onPress={() => toggleLockCodesMut.mutate()}
            className={`flex-row items-center gap-1.5 rounded-xl px-3 py-1.5 border ${
              schedule.code_letters_locked
                ? "bg-[#E6007E]/12 border-[#E6007E]/30"
                : "bg-[#F8FAFC] border-slate-200"
            }`}
          >
            {schedule.code_letters_locked ? (
              <Lock size={12} color="#E6007E" />
            ) : (
              <Unlock size={12} color="#00A878" />
            )}
            <Text className="text-[11px] font-extrabold text-[#0F172A]">
              {schedule.code_letters_locked ? "Unlock Codes" : "Lock Codes"}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* QR / Chest Number Quick Check-In */}
      <View className="flex-row flex-wrap items-end gap-2">
        <FieldInput
          label="QR / Chest # Quick Check-In"
          value={scanChest}
          onChangeText={setScanChest}
          placeholder="Scan or type chest # (e.g. 101)"
        />
        <ActionButton
          small
          variant="secondary"
          label="Check In Chest #"
          onPress={() => qrCheckinMut.mutate()}
          loading={qrCheckinMut.isPending}
        />
      </View>

      {/* Entries Check-In & Blind Code Letter Controls */}
      {entries.length === 0 ? (
        <Text className="text-xs text-[#64748B]">
          No entries registered for this program item yet.
        </Text>
      ) : (
        <View className="gap-2">
          {entries.map((e) => {
            const cand = e.candidate_id ? candMap.get(e.candidate_id) : null;
            const draftLetter =
              codeDrafts[e.id] !== undefined ? codeDrafts[e.id] : e.code_letter ?? "";
            return (
              <View
                key={e.id}
                className="rounded-xl border border-slate-200/70 bg-[#F8FAFC] p-3 gap-2"
              >
                <View className="flex-row flex-wrap items-center justify-between gap-2">
                  <View className="flex-1 min-w-[160px]">
                    <Text className="text-xs font-extrabold text-[#0F172A]">
                      {cand
                        ? `#${cand.chest_number} ${cand.full_name}`
                        : e.group_name || "Group Entry"}
                    </Text>
                    <Text className="text-[11px] text-[#475569]">
                      Blind Code: {e.code_letter || "—"} • Status: {e.checkin_status}
                    </Text>
                  </View>

                  <View className="flex-row items-center gap-1.5">
                    <FieldInput
                      label=""
                      value={draftLetter}
                      editable={!schedule.code_letters_locked}
                      onChangeText={(v) =>
                        setCodeDrafts((prev) => ({ ...prev, [e.id]: v }))
                      }
                      placeholder="A"
                    />
                    <ActionButton
                      small
                      variant="outline"
                      disabled={Boolean(schedule.code_letters_locked)}
                      label="Set"
                      onPress={() =>
                        saveManualCodeMut.mutate({ entryId: e.id, letter: draftLetter })
                      }
                    />
                  </View>
                </View>

                <View className="flex-row flex-wrap gap-1.5">
                  {(
                    ["registered", "checked_in", "performed", "absent"] as CheckinStatus[]
                  ).map((st) => (
                    <ActionButton
                      key={st}
                      small
                      variant={e.checkin_status === st ? "primary" : "outline"}
                      label={st}
                      onPress={() => checkinMut.mutate({ id: e.id, status: st })}
                    />
                  ))}
                </View>
              </View>
            );
          })}
        </View>
      )}

      {/* Stage Topic Draw */}
      <View className="border-t border-slate-200/70 pt-3 gap-2.5">
        <View className="flex-row flex-wrap items-center justify-between gap-2">
          <Text className="text-xs font-bold text-[#0F172A]">
            Stage Topic Draw:{" "}
            <Text className="text-[#0038FF]">
              {schedule.selected_topic || "Not drawn yet"}
            </Text>
          </Text>
          <ActionButton
            small
            variant="secondary"
            label="Draw Random Topic"
            onPress={() => drawTopicMut.mutate()}
            loading={drawTopicMut.isPending}
          />
        </View>
        <View className="flex-row flex-wrap items-end gap-2">
          <FieldInput
            label="Add Topic Pool Option"
            value={newTopic}
            onChangeText={setNewTopic}
            placeholder="e.g. Role of Youth in Knowledge Revival"
          />
          <ActionButton
            small
            label="+ Add Topic"
            onPress={() => addTopicMut.mutate()}
            loading={addTopicMut.isPending}
          />
        </View>
        {topics.length > 0 && (
          <View className="flex-row flex-wrap gap-1.5">
            {topics.map((tp, idx) => (
              <Pressable
                key={`${tp}-${idx}`}
                onPress={() =>
                  updateSchedule(schedule.id, { selected_topic: tp }).then(() =>
                    queryClient.invalidateQueries({ queryKey: ["admin-schedules"] })
                  )
                }
                className={`rounded-full px-3 py-1 border ${
                  schedule.selected_topic === tp
                    ? "bg-[#0038FF] border-[#0038FF]"
                    : "bg-[#F8FAFC] border-slate-200/80"
                }`}
              >
                <Text
                  className={`text-[11px] font-bold ${
                    schedule.selected_topic === tp ? "text-white" : "text-[#334155]"
                  }`}
                >
                  {tp}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

export function SchedulesSection({ festivalId }: { festivalId: string }) {
  const queryClient = useQueryClient();
  const [msg, setMsg] = useState<{ err?: string; ok?: string }>({});

  const { data: stages = [] } = useQuery({
    queryKey: ["public-stages"],
    queryFn: getStages,
  });
  const { data: items = [] } = useQuery({
    queryKey: ["public-items"],
    queryFn: () => getItems(),
  });
  const { data: schedules = [] } = useQuery({
    queryKey: ["admin-schedules"],
    queryFn: getAdminSchedules,
  });

  // Search & filters
  const [search, setSearch] = useState("");
  const [filterDay, setFilterDay] = useState("all");
  const [filterStatus, setFilterStatus] = useState<"all" | ScheduleStatus>("all");

  // Stage form
  const [stageName, setStageName] = useState("");
  const [stageLocation, setStageLocation] = useState("");
  const [stageCapacity, setStageCapacity] = useState("200");

  // Schedule form + conflict preview
  const [schedItemId, setSchedItemId] = useState("");
  const [schedStageId, setSchedStageId] = useState("");
  const [dayLabel, setDayLabel] = useState("Day 1");
  const [startTime, setStartTime] = useState("2026-12-20T10:00:00+05:30");
  const [endTime, setEndTime] = useState("2026-12-20T11:30:00+05:30");
  const [conflicts, setConflicts] = useState<ScheduleConflictsPreview | null>(null);

  // Edit stage & schedule & stage ops drawer
  const [editingStageId, setEditingStageId] = useState<string | null>(null);
  const [editStageName, setEditStageName] = useState("");
  const [editStageLoc, setEditStageLoc] = useState("");
  const [editStageCap, setEditStageCap] = useState("");

  const [editingSchedId, setEditingSchedId] = useState<string | null>(null);
  const [editSchedStageId, setEditSchedStageId] = useState("");
  const [editSchedDay, setEditSchedDay] = useState("");
  const [editSchedStart, setEditSchedStart] = useState("");
  const [editSchedEnd, setEditSchedEnd] = useState("");
  const [opsSchedId, setOpsSchedId] = useState<string | null>(null);

  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const stageMap = useMemo(() => new Map(stages.map((s) => [s.id, s])), [stages]);

  const days = useMemo(
    () => Array.from(new Set(schedules.map((s) => s.day_label))),
    [schedules]
  );

  const filteredSchedules = useMemo(() => {
    const q = search.trim().toLowerCase();
    return schedules.filter((sc) => {
      if (filterDay !== "all" && sc.day_label !== filterDay) return false;
      if (filterStatus !== "all" && sc.status !== filterStatus) return false;
      if (q) {
        const it = itemMap.get(sc.item_id);
        const st = stageMap.get(sc.stage_id);
        const hay = `${it?.name ?? ""} ${it?.code ?? ""} ${st?.name ?? ""} ${sc.day_label}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [schedules, filterDay, filterStatus, search, itemMap, stageMap]);

  const { page, setPage, totalPages, pagedItems, totalCount } = usePagination(
    filteredSchedules,
    25
  );

  const addStageMut = useMutation({
    mutationFn: () => {
      if (!stageName.trim()) throw new Error("Stage name is required.");
      return createStage({
        festival_id: festivalId,
        name: stageName.trim(),
        name_ml: null,
        location: stageLocation.trim() || null,
        capacity: Number(stageCapacity) || null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["public-stages"] });
      setStageName("");
      setStageLocation("");
      setMsg({ ok: "Stage added." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const delStageMut = useMutation({
    mutationFn: deleteStage,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["public-stages"] });
      setMsg({ ok: "Stage deleted." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const checkConflictsMut = useMutation({
    mutationFn: () => {
      const itemId = schedItemId || items[0]?.id;
      const stageId = schedStageId || stages[0]?.id;
      if (!itemId || !stageId) throw new Error("Select item and stage first.");
      return previewScheduleConflicts({
        festival_id: festivalId,
        stage_id: stageId,
        item_id: itemId,
        start_time: startTime,
        end_time: endTime,
      });
    },
    onSuccess: (res) => {
      setConflicts(res);
      if (res.venue_conflicts.length === 0 && res.candidate_conflicts.length === 0) {
        setMsg({ ok: "Zero venue or candidate time clashes detected!" });
      }
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const addSchedMut = useMutation({
    mutationFn: async () => {
      const itemId = schedItemId || items[0]?.id;
      const stageId = schedStageId || stages[0]?.id;
      if (!itemId || !stageId) {
        throw new Error("Select both a program item and a stage.");
      }
      const preview = await previewScheduleConflicts({
        festival_id: festivalId,
        stage_id: stageId,
        item_id: itemId,
        start_time: startTime,
        end_time: endTime,
      });
      setConflicts(preview);
      return createSchedule({
        festival_id: festivalId,
        item_id: itemId,
        stage_id: stageId,
        day_label: dayLabel.trim() || "Day 1",
        start_time: startTime,
        end_time: endTime,
        status: "scheduled",
        is_locked: false,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-schedules"] });
      queryClient.invalidateQueries({ queryKey: ["public-schedule"] });
      setMsg({ ok: "Schedule slot created." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const statusMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ScheduleStatus }) =>
      updateSchedule(id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-schedules"] });
      queryClient.invalidateQueries({ queryKey: ["public-schedule"] });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const delSchedMut = useMutation({
    mutationFn: deleteSchedule,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-schedules"] });
      queryClient.invalidateQueries({ queryKey: ["public-schedule"] });
    },
  });

  const editStageMut = useMutation({
    mutationFn: () => {
      if (!editingStageId || !editStageName.trim()) {
        throw new Error("Stage name is required.");
      }
      return updateStage(editingStageId, {
        name: editStageName.trim(),
        location: editStageLoc.trim() || null,
        capacity: Number(editStageCap) || null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["public-stages"] });
      queryClient.invalidateQueries({ queryKey: ["public-schedule"] });
      setEditingStageId(null);
      setMsg({ ok: "Stage updated." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const editSchedMut = useMutation({
    mutationFn: async () => {
      if (!editingSchedId) throw new Error("No schedule selected.");
      const target = schedules.find((s) => s.id === editingSchedId);
      if (target) {
        const preview = await previewScheduleConflicts({
          festival_id: festivalId,
          schedule_id: editingSchedId,
          stage_id: editSchedStageId,
          item_id: target.item_id,
          start_time: editSchedStart,
          end_time: editSchedEnd,
        });
        setConflicts(preview);
      }
      return updateSchedule(editingSchedId, {
        stage_id: editSchedStageId,
        day_label: editSchedDay.trim() || "Day 1",
        start_time: editSchedStart,
        end_time: editSchedEnd,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-schedules"] });
      queryClient.invalidateQueries({ queryKey: ["public-schedule"] });
      setEditingSchedId(null);
      setMsg({ ok: "Schedule slot updated." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  return (
    <View className="gap-5">
      <FeedbackBanner error={msg.err} success={msg.ok} />

      <SectionCard title={`Stages / Venues (${stages.length})`}>
        <View className="flex-row flex-wrap gap-3 mb-4">
          <FieldInput
            label="Stage Name"
            value={stageName}
            onChangeText={setStageName}
            placeholder="Stage 5"
          />
          <FieldInput
            label="Location"
            value={stageLocation}
            onChangeText={setStageLocation}
            placeholder="North Wing"
          />
          <FieldInput
            label="Capacity"
            value={stageCapacity}
            onChangeText={setStageCapacity}
            keyboardType="numeric"
          />
        </View>
        <ActionButton
          label="Add Stage"
          onPress={() => addStageMut.mutate()}
          loading={addStageMut.isPending}
        />

        <View className="mt-4 gap-2">
          {stages.map((st) => {
            const isEditing = editingStageId === st.id;
            return (
              <View
                key={st.id}
                className="rounded-xl border border-slate-200/70 bg-[#F8FAFC] px-4 py-2.5 gap-2"
              >
                <View className="flex-row items-center justify-between gap-2">
                  <Text className="text-xs font-bold text-[#0F172A] flex-1">
                    {st.name} • {st.location || "Campus"} (Cap:{" "}
                    {st.capacity ?? "—"})
                  </Text>
                  <View className="flex-row gap-2">
                    <ActionButton
                      small
                      variant="outline"
                      label={isEditing ? "Cancel" : "Edit"}
                      onPress={() => {
                        if (isEditing) {
                          setEditingStageId(null);
                        } else {
                          setEditingStageId(st.id);
                          setEditStageName(st.name);
                          setEditStageLoc(st.location ?? "");
                          setEditStageCap(
                            st.capacity !== null ? String(st.capacity) : ""
                          );
                        }
                      }}
                    />
                    <ActionButton
                      small
                      variant="danger"
                      label="Delete"
                      onPress={() => delStageMut.mutate(st.id)}
                    />
                  </View>
                </View>

                {isEditing && (
                  <View className="rounded-xl border border-slate-200 bg-white p-3 gap-2">
                    <View className="flex-row flex-wrap gap-2">
                      <FieldInput
                        label="Stage Name"
                        value={editStageName}
                        onChangeText={setEditStageName}
                      />
                      <FieldInput
                        label="Location"
                        value={editStageLoc}
                        onChangeText={setEditStageLoc}
                      />
                      <FieldInput
                        label="Capacity"
                        value={editStageCap}
                        onChangeText={setEditStageCap}
                        keyboardType="numeric"
                      />
                    </View>
                    <View className="self-start">
                      <ActionButton
                        small
                        label="Save Stage"
                        onPress={() => editStageMut.mutate()}
                        loading={editStageMut.isPending}
                      />
                    </View>
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </SectionCard>

      <SectionCard
        title={`Timetable, Clash Warnings & Stage Ops (${schedules.length})`}
        subtitle="Check venue/candidate clashes, run green-room check-in, shuffle blind code letters & draw stage topics"
      >
        {items.length > 0 && stages.length > 0 && (
          <View className="gap-3 mb-5 border-b border-slate-200/70 pb-5">
            <ChipSelect
              label="Program Item"
              value={schedItemId || items[0].id}
              onChange={setSchedItemId}
              options={items.map((i) => ({
                value: i.id,
                label: `${i.code} ${i.name}`,
              }))}
            />
            <ChipSelect
              label="Stage"
              value={schedStageId || stages[0].id}
              onChange={setSchedStageId}
              options={stages.map((s) => ({ value: s.id, label: s.name }))}
            />
            <View className="flex-row flex-wrap gap-3">
              <FieldInput
                label="Day Label"
                value={dayLabel}
                onChangeText={setDayLabel}
              />
              <FieldInput
                label="Start Time ISO"
                value={startTime}
                onChangeText={setStartTime}
              />
              <FieldInput
                label="End Time ISO"
                value={endTime}
                onChangeText={setEndTime}
              />
            </View>
            <View className="flex-row flex-wrap gap-2">
              <ActionButton
                variant="secondary"
                label="Check Clashes"
                onPress={() => checkConflictsMut.mutate()}
                loading={checkConflictsMut.isPending}
              />
              <ActionButton
                label="Create Schedule Slot"
                onPress={() => addSchedMut.mutate()}
                loading={addSchedMut.isPending}
              />
            </View>

            {conflicts &&
              (conflicts.venue_conflicts.length > 0 ||
                conflicts.candidate_conflicts.length > 0) && (
                <View className="rounded-2xl border border-[#FFD100] bg-[#FFD100]/25 p-3.5 gap-1.5">
                  <View className="flex-row items-center gap-2">
                    <AlertTriangle size={15} color="#FBBF24" />
                    <Text className="text-xs font-extrabold text-[#FF5500]">
                      Schedule Clash Warning
                    </Text>
                  </View>
                  {conflicts.venue_conflicts.map((vc) => (
                    <Text key={vc.schedule_id} className="text-xs text-[#FF5500]">
                      • Venue clash on {vc.stage_name}: {vc.item_name} (
                      {new Date(vc.start_time).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                      )
                    </Text>
                  ))}
                  {conflicts.candidate_conflicts.map((cc, i) => (
                    <Text
                      key={`${cc.candidate_id}-${i}`}
                      className="text-xs text-[#FF5500]"
                    >
                      • Candidate clash: #{cc.chest_number} {cc.full_name} is also in{" "}
                      {cc.conflicting_item} ({cc.conflicting_stage})
                    </Text>
                  ))}
                </View>
              )}
          </View>
        )}

        {/* Search & Filter */}
        <View className="gap-3 mb-4">
          <AdminSearchBar
            value={search}
            onChangeText={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Search schedule by item, stage, or day..."
          />
          <View className="flex-row flex-wrap gap-3">
            <ChipSelect
              label="Filter Day"
              value={filterDay}
              onChange={(v) => {
                setFilterDay(v);
                setPage(1);
              }}
              options={[
                { value: "all", label: "All Days" },
                ...days.map((d) => ({ value: d, label: d })),
              ]}
            />
            <ChipSelect
              label="Filter Status"
              value={filterStatus}
              onChange={(v) => {
                setFilterStatus(v);
                setPage(1);
              }}
              options={[
                { value: "all", label: "All Statuses" },
                { value: "scheduled", label: "Scheduled" },
                { value: "live", label: "Live" },
                { value: "completed", label: "Completed" },
                { value: "postponed", label: "Postponed" },
              ]}
            />
          </View>
        </View>

        <View className="gap-3">
          {pagedItems.map((sc) => {
            const item = itemMap.get(sc.item_id);
            const stage = stageMap.get(sc.stage_id);
            const opsOpen = opsSchedId === sc.id;
            return (
              <View
                key={sc.id}
                className="rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-4 gap-2.5"
              >
                <View className="flex-row flex-wrap items-center justify-between gap-2">
                  <View className="flex-1 min-w-[180px]">
                    <Text className="text-sm font-extrabold text-[#0F172A]">
                      {item?.name ?? sc.item_id}
                    </Text>
                    <Text className="text-[11px] text-[#475569]">
                      {sc.day_label} • {stage?.name ?? sc.stage_id} •{" "}
                      {new Date(sc.start_time).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                      {sc.selected_topic ? ` • Topic: ${sc.selected_topic}` : ""}
                    </Text>
                  </View>
                  <Text className="text-[11px] font-extrabold uppercase text-[#0038FF]">
                    {sc.status}
                  </Text>
                </View>

                <View className="flex-row flex-wrap gap-1.5">
                  <ActionButton
                    small
                    variant={opsOpen ? "secondary" : "amber"}
                    label={opsOpen ? "Close Stage Ops" : "Stage Ops"}
                    onPress={() => setOpsSchedId(opsOpen ? null : sc.id)}
                  />
                  <ActionButton
                    small
                    variant="outline"
                    label={editingSchedId === sc.id ? "Cancel Edit" : "Edit Time"}
                    onPress={() => {
                      if (editingSchedId === sc.id) {
                        setEditingSchedId(null);
                      } else {
                        setEditingSchedId(sc.id);
                        setEditSchedStageId(sc.stage_id);
                        setEditSchedDay(sc.day_label);
                        setEditSchedStart(sc.start_time);
                        setEditSchedEnd(sc.end_time);
                      }
                    }}
                  />
                  {(
                    ["scheduled", "live", "completed", "postponed"] as ScheduleStatus[]
                  ).map((st) => (
                    <ActionButton
                      key={st}
                      small
                      variant={sc.status === st ? "primary" : "outline"}
                      label={st}
                      onPress={() => statusMut.mutate({ id: sc.id, status: st })}
                    />
                  ))}
                  <ActionButton
                    small
                    variant="danger"
                    label="Delete"
                    onPress={() => delSchedMut.mutate(sc.id)}
                  />
                </View>

                {editingSchedId === sc.id && (
                  <View className="rounded-xl border border-slate-200 bg-white p-3 gap-2">
                    {stages.length > 0 && (
                      <ChipSelect
                        label="Stage"
                        value={editSchedStageId}
                        onChange={setEditSchedStageId}
                        options={stages.map((s) => ({
                          value: s.id,
                          label: s.name,
                        }))}
                      />
                    )}
                    <View className="flex-row flex-wrap gap-2">
                      <FieldInput
                        label="Day Label"
                        value={editSchedDay}
                        onChangeText={setEditSchedDay}
                      />
                      <FieldInput
                        label="Start Time ISO"
                        value={editSchedStart}
                        onChangeText={setEditSchedStart}
                      />
                      <FieldInput
                        label="End Time ISO"
                        value={editSchedEnd}
                        onChangeText={setEditSchedEnd}
                      />
                    </View>
                    <View className="self-start">
                      <ActionButton
                        small
                        label="Save Schedule"
                        onPress={() => editSchedMut.mutate()}
                        loading={editSchedMut.isPending}
                      />
                    </View>
                  </View>
                )}

                {opsOpen && (
                  <StageOpsDrawer
                    schedule={sc}
                    itemName={item?.name ?? "Item"}
                    onFeedback={setMsg}
                  />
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
    </View>
  );
}
