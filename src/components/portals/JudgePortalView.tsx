import React, { useEffect, useMemo, useState } from "react";
import { View, Text, ScrollView, TextInput } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  checkJudgeTokenStatus,
  getAuthJudgeWorkspace,
  getJudgesForAuthPortal,
  getJudgeWorkspaceByToken,
  submitAuthJudgeSchedule,
  submitJudgeScheduleByToken,
  upsertAuthJudgeMark,
  upsertJudgeMarkByToken,
} from "@/lib/api/judgeApi";
import { useSupabaseRealtime } from "@/lib/realtime";
import { isAdminRole, useAuthStore } from "@/stores/useAuthStore";
import { PortalShell } from "@/components/layout/PortalShell";
import {
  ActionButton,
  ChipSelect,
  FeedbackBanner,
  SectionCard,
} from "@/components/admin/AdminPrimitives";

export default function JudgePortalView() {
  const params = useLocalSearchParams<{ token?: string }>();
  const queryClient = useQueryClient();
  const profile = useAuthStore((s) => s.profile);
  const isAuthJudgeOrAdmin =
    profile?.role_key === "judge" || isAdminRole(profile?.role_key);

  const [tokenInput, setTokenInput] = useState("");
  const [activeToken, setActiveToken] = useState<string | null>(null);
  const [selectedAuthJudgeId, setSelectedAuthJudgeId] = useState("");
  const [selectedScheduleId, setSelectedScheduleId] = useState("");
  const [scoreDrafts, setScoreDrafts] = useState<
    Record<string, Record<string, string>>
  >({});
  const [msg, setMsg] = useState<{ err?: string; ok?: string }>({});

  useEffect(() => {
    if (params.token && !activeToken) {
      const cleaned = String(params.token).trim().toUpperCase();
      setTokenInput(cleaned);
      setActiveToken(cleaned);
    }
  }, [params.token, activeToken]);

  const { data: tokenStatus, refetch: refetchToken } = useQuery({
    queryKey: ["judge-token-status", activeToken],
    queryFn: () =>
      activeToken ? checkJudgeTokenStatus(activeToken) : Promise.resolve(null),
    enabled: Boolean(activeToken),
  });

  useSupabaseRealtime(
    "judge-token-rt",
    ["judge_tokens"],
    () => {
      refetchToken();
    },
    Boolean(activeToken)
  );

  const { data: tokenWorkspace, refetch: refetchTokenWorkspace } = useQuery({
    queryKey: ["judge-token-workspace", activeToken],
    queryFn: () => getJudgeWorkspaceByToken(activeToken!),
    enabled: Boolean(
      activeToken && tokenStatus?.approval_status === "approved"
    ),
  });

  const { data: authJudges = [] } = useQuery({
    queryKey: ["auth-judges-list"],
    queryFn: getJudgesForAuthPortal,
    enabled: Boolean(isAuthJudgeOrAdmin && !activeToken),
  });

  const activeAuthJudgeId = selectedAuthJudgeId || authJudges[0]?.id || "";
  const { data: authWorkspace, refetch: refetchAuthWorkspace } = useQuery({
    queryKey: ["auth-judge-workspace", activeAuthJudgeId],
    queryFn: () => getAuthJudgeWorkspace(activeAuthJudgeId),
    enabled: Boolean(
      isAuthJudgeOrAdmin && !activeToken && activeAuthJudgeId
    ),
  });

  const workspace = activeToken ? tokenWorkspace : authWorkspace;

  useEffect(() => {
    if (
      workspace?.assignments?.length &&
      !workspace.assignments.some((a) => a.schedule_id === selectedScheduleId)
    ) {
      setSelectedScheduleId(workspace.assignments[0].schedule_id);
    }
  }, [workspace, selectedScheduleId]);

  const activeAssignment = useMemo(
    () =>
      workspace?.assignments.find((a) => a.schedule_id === selectedScheduleId) ??
      null,
    [workspace, selectedScheduleId]
  );

  const itemCriteria = useMemo(
    () =>
      (workspace?.criteria ?? []).filter(
        (c) => c.item_id === activeAssignment?.item_id
      ),
    [workspace, activeAssignment]
  );

  const itemEntries = useMemo(
    () =>
      (workspace?.entries ?? []).filter(
        (e) => e.item_id === activeAssignment?.item_id
      ),
    [workspace, activeAssignment]
  );

  const existingMarksMap = useMemo(() => {
    const map = new Map<
      string,
      { total: number; locked: boolean; scores: Record<string, number> }
    >();
    (workspace?.marks ?? [])
      .filter((m) => m.schedule_id === selectedScheduleId)
      .forEach((m) => {
        map.set(m.entry_id, {
          total: Number(m.total_marks),
          locked: m.is_locked,
          scores: m.criteria_scores_json ?? {},
        });
      });
    return map;
  }, [workspace, selectedScheduleId]);

  const saveMarkMut = useMutation({
    mutationFn: async (entryId: string) => {
      if (!activeAssignment) throw new Error("No schedule selected.");
      const draft = scoreDrafts[entryId] ?? {};
      const existing = existingMarksMap.get(entryId);
      const criteriaScores: Record<string, number> = {};
      let total = 0;

      if (itemCriteria.length > 0) {
        itemCriteria.forEach((c) => {
          const raw =
            draft[c.id] !== undefined
              ? Number(draft[c.id])
              : Number(existing?.scores?.[c.id] ?? 0);
          const clamped = Math.max(0, Math.min(Number(c.max_marks), raw || 0));
          criteriaScores[c.id] = clamped;
          total += clamped;
        });
      } else {
        const raw =
          draft.__total !== undefined
            ? Number(draft.__total)
            : Number(existing?.total ?? 0);
        total = Math.max(0, Math.min(100, raw || 0));
      }

      if (activeToken) {
        return upsertJudgeMarkByToken({
          tokenCode: activeToken,
          scheduleId: activeAssignment.schedule_id,
          entryId,
          criteriaScores,
          totalMarks: Number(total.toFixed(2)),
        });
      }
      if (!workspace?.judge.id) throw new Error("Judge profile missing.");
      return upsertAuthJudgeMark({
        scheduleId: activeAssignment.schedule_id,
        judgeId: workspace.judge.id,
        entryId,
        criteriaScores,
        totalMarks: Number(total.toFixed(2)),
      });
    },
    onSuccess: () => {
      if (activeToken) refetchTokenWorkspace();
      else refetchAuthWorkspace();
      setMsg({ ok: "Marks saved." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const submitSchedMut = useMutation({
    mutationFn: async () => {
      if (!activeAssignment) throw new Error("No schedule selected.");
      if (activeToken) {
        return submitJudgeScheduleByToken(
          activeToken,
          activeAssignment.schedule_id
        );
      }
      if (!workspace?.judge.id) throw new Error("Judge profile missing.");
      return submitAuthJudgeSchedule(
        activeAssignment.schedule_id,
        workspace.judge.id
      );
    },
    onSuccess: () => {
      if (activeToken) refetchTokenWorkspace();
      else refetchAuthWorkspace();
      queryClient.invalidateQueries({ queryKey: ["admin-judge-assignments"] });
      setMsg({ ok: "Schedule marks locked & submitted!" });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const updateDraft = (entryId: string, key: string, val: string) => {
    setScoreDrafts((prev) => ({
      ...prev,
      [entryId]: { ...(prev[entryId] ?? {}), [key]: val },
    }));
  };

  return (
    <PortalShell title="Judge Scoring Portal" allowAnonymous>
      <ScrollView className="flex-1">
        <View className="mx-auto w-full max-w-5xl px-4 py-6 gap-5">
          <FeedbackBanner error={msg.err} success={msg.ok} />

          <SectionCard
            title="Judge Token Access"
            subtitle="Enter an admin-issued Judge Token (e.g. JDG-XXXX-123) for blind scoring"
          >
            <View className="flex-row flex-wrap gap-3 items-center">
              <TextInput
                value={tokenInput}
                onChangeText={setTokenInput}
                autoCapitalize="characters"
                placeholder="JDG-XXXX-123"
                placeholderTextColor="#94A3B8"
                className="flex-1 min-w-[200px] rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-bold text-[#0F172A] outline-none"
              />
              <ActionButton
                label="Connect Token"
                onPress={() => {
                  setMsg({});
                  setActiveToken(tokenInput.trim().toUpperCase());
                }}
              />
              {activeToken && (
                <ActionButton
                  variant="outline"
                  label="Disconnect"
                  onPress={() => {
                    setActiveToken(null);
                    setTokenInput("");
                  }}
                />
              )}
            </View>

            {activeToken && tokenStatus && (
              <View className="mt-3 rounded-xl border border-[#0038FF]/15 bg-[#F8FAFC] p-3">
                <Text className="text-xs font-extrabold text-[#0F172A]">
                  Judge: {tokenStatus.judge_name || "Unknown"} • Token:{" "}
                  {tokenStatus.token_code}
                </Text>
                <Text className="text-xs text-[#475569] mt-0.5">
                  Status:{" "}
                  <Text className="font-extrabold uppercase text-[#0038FF]">
                    {tokenStatus.approval_status}
                  </Text>{" "}
                  • Expires: {new Date(tokenStatus.expires_at).toLocaleString()}
                </Text>
              </View>
            )}
          </SectionCard>

          {!activeToken && isAuthJudgeOrAdmin && authJudges.length > 0 && (
            <SectionCard title="Authenticated Judge Workspace">
              <ChipSelect
                label="Select Judge Profile"
                value={activeAuthJudgeId}
                onChange={setSelectedAuthJudgeId}
                options={authJudges.map((j) => ({
                  value: j.id,
                  label: j.full_name,
                }))}
              />
            </SectionCard>
          )}

          {workspace && (
            <>
              <SectionCard
                title={`Assigned Events — ${workspace.judge.full_name}`}
                subtitle="Blind scoring mode: participants are identified strictly by Code Letter"
              >
                {workspace.assignments.length === 0 ? (
                  <Text className="text-xs text-[#64748B]">
                    No competition schedules assigned to this judge yet.
                  </Text>
                ) : (
                  <ChipSelect
                    label="Select Assigned Event"
                    value={selectedScheduleId}
                    onChange={setSelectedScheduleId}
                    options={workspace.assignments.map((a) => ({
                      value: a.schedule_id,
                      label: `${a.item_code} ${a.item_name}${
                        a.is_submitted ? " (Submitted)" : ""
                      }`,
                    }))}
                  />
                )}
              </SectionCard>

              {activeAssignment && (
                <SectionCard
                  title={`${activeAssignment.item_name} (${activeAssignment.category_name})`}
                  subtitle={`${activeAssignment.day_label} • ${activeAssignment.stage_name}`}
                  right={
                    !activeAssignment.is_submitted ? (
                      <ActionButton
                        variant="secondary"
                        label="Lock & Submit Final Marks"
                        onPress={() => submitSchedMut.mutate()}
                        loading={submitSchedMut.isPending}
                      />
                    ) : null
                  }
                >
                  {itemEntries.length === 0 ? (
                    <Text className="text-xs text-[#64748B]">
                      No entries registered for this item yet.
                    </Text>
                  ) : (
                    <View className="gap-4">
                      {itemEntries.map((entry, idx) => {
                        const existing = existingMarksMap.get(entry.id);
                        const locked =
                          Boolean(existing?.locked) ||
                          activeAssignment.is_submitted;
                        const draft = scoreDrafts[entry.id] ?? {};

                        const computedTotal =
                          itemCriteria.length > 0
                            ? itemCriteria.reduce((sum, c) => {
                                const val =
                                  draft[c.id] !== undefined
                                    ? Number(draft[c.id])
                                    : Number(existing?.scores?.[c.id] ?? 0);
                                return sum + (Number.isFinite(val) ? val : 0);
                              }, 0)
                            : draft.__total !== undefined
                            ? Number(draft.__total)
                            : Number(existing?.total ?? 0);

                        return (
                          <View
                            key={entry.id}
                            className="rounded-2xl border border-slate-200 bg-white p-4 gap-3 shadow-sm"
                          >
                            <View className="flex-row items-center justify-between">
                              <View className="flex-row items-center gap-2.5">
                                <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#0038FF]">
                                  <Text className="text-sm font-black text-white">
                                    {entry.code_letter || `#${idx + 1}`}
                                  </Text>
                                </View>
                                <View>
                                  <Text className="text-sm font-extrabold text-[#0F172A]">
                                    Code{" "}
                                    {entry.code_letter || `Entry ${idx + 1}`}
                                  </Text>
                                  <Text className="text-[11px] text-[#64748B]">
                                    {entry.entry_kind} • {entry.checkin_status}
                                  </Text>
                                </View>
                              </View>
                              <Text className="text-lg font-black text-[#00A878] tabular-nums">
                                {Number.isFinite(computedTotal)
                                  ? computedTotal.toFixed(1)
                                  : "0.0"}{" "}
                                pts
                              </Text>
                            </View>

                            {itemCriteria.length > 0 ? (
                              <View className="flex-row flex-wrap gap-3">
                                {itemCriteria.map((c) => {
                                  const val =
                                    draft[c.id] !== undefined
                                      ? draft[c.id]
                                      : String(existing?.scores?.[c.id] ?? "");
                                  return (
                                    <View
                                      key={c.id}
                                      className="flex-1 min-w-[140px]"
                                    >
                                      <Text className="mb-1 text-[11px] font-bold text-[#475569]">
                                        {c.label} (/{c.max_marks})
                                      </Text>
                                      <TextInput
                                        value={val}
                                        editable={!locked}
                                        keyboardType="numeric"
                                        onChangeText={(v) =>
                                          updateDraft(entry.id, c.id, v)
                                        }
                                        placeholder="0"
                                        placeholderTextColor="#94A3B8"
                                        className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] outline-none"
                                      />
                                    </View>
                                  );
                                })}
                              </View>
                            ) : (
                              <View>
                                <Text className="mb-1 text-[11px] font-bold text-[#475569]">
                                  Total Marks (0 – 100)
                                </Text>
                                <TextInput
                                  value={
                                    draft.__total !== undefined
                                      ? draft.__total
                                      : existing
                                      ? String(existing.total)
                                      : ""
                                  }
                                  editable={!locked}
                                  keyboardType="numeric"
                                  onChangeText={(v) =>
                                    updateDraft(entry.id, "__total", v)
                                  }
                                  placeholder="0 - 100"
                                  placeholderTextColor="#94A3B8"
                                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] outline-none"
                                />
                              </View>
                            )}

                            {!locked ? (
                              <View className="self-start">
                                <ActionButton
                                  small
                                  label="Save Mark"
                                  onPress={() => saveMarkMut.mutate(entry.id)}
                                  loading={saveMarkMut.isPending}
                                />
                              </View>
                            ) : (
                              <Text className="text-[11px] font-bold text-[#00A878]">
                                ✓ Locked &amp; Submitted
                              </Text>
                            )}
                          </View>
                        );
                      })}
                    </View>
                  )}
                </SectionCard>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </PortalShell>
  );
}
