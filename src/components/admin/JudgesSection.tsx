import React, { useMemo, useState } from "react";
import { View, Text, Image, Linking, Platform } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  assignJudgeToSchedule,
  createJudge,
  createJudgeToken,
  deleteJudge,
  deleteJudgeToken,
  getAdminEntries,
  getAdminJudges,
  getAdminSchedules,
  getJudgeTokens,
  getScheduleJudgeAssignments,
  getScoringCriteria,
  getSystemEvents,
  removeScheduleJudgeAssignment,
  updateJudge,
  updateJudgeTokenStatus,
} from "@/lib/api/adminApi";
import { getCategories, getItems, getStages } from "@/lib/api/publicApi";
import { useSupabaseRealtime } from "@/lib/realtime";
import {
  ActionButton,
  ChipSelect,
  FeedbackBanner,
  FieldInput,
  SectionCard,
  triggerWebPrint,
} from "./AdminPrimitives";

export function JudgesSection({ festivalId }: { festivalId: string }) {
  const queryClient = useQueryClient();
  const [msg, setMsg] = useState<{ err?: string; ok?: string }>({});

  const { data: judges = [] } = useQuery({
    queryKey: ["admin-judges"],
    queryFn: getAdminJudges,
  });
  const { data: schedules = [] } = useQuery({
    queryKey: ["admin-schedules"],
    queryFn: getAdminSchedules,
  });
  const { data: items = [] } = useQuery({
    queryKey: ["public-items"],
    queryFn: () => getItems(),
  });
  const { data: categories = [] } = useQuery({
    queryKey: ["public-categories"],
    queryFn: getCategories,
  });
  const { data: stages = [] } = useQuery({
    queryKey: ["public-stages"],
    queryFn: getStages,
  });
  const { data: assignments = [] } = useQuery({
    queryKey: ["admin-judge-assignments"],
    queryFn: getScheduleJudgeAssignments,
  });
  const { data: tokens = [] } = useQuery({
    queryKey: ["admin-judge-tokens"],
    queryFn: getJudgeTokens,
  });
  const { data: events = [] } = useQuery({
    queryKey: ["admin-events"],
    queryFn: getSystemEvents,
  });

  useSupabaseRealtime(
    "admin-judges-rt",
    ["judge_tokens", "schedule_judge_assignments"],
    () => {
      queryClient.invalidateQueries({ queryKey: ["admin-judge-tokens"] });
      queryClient.invalidateQueries({ queryKey: ["admin-judge-assignments"] });
    }
  );

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [spec, setSpec] = useState("");

  const [editingJudgeId, setEditingJudgeId] = useState<string | null>(null);
  const [editJudgeName, setEditJudgeName] = useState("");
  const [editJudgeSpec, setEditJudgeSpec] = useState("");
  const [editJudgePhone, setEditJudgePhone] = useState("");

  const [assignSchedId, setAssignSchedId] = useState("");
  const [assignJudgeId, setAssignJudgeId] = useState("");
  const [tokenJudgeId, setTokenJudgeId] = useState("");

  // Printable Evaluation Sheet
  const [evalSheetOpen, setEvalSheetOpen] = useState(false);
  const [evalSchedId, setEvalSchedId] = useState("");

  const activeEvalSchedId = evalSchedId || schedules[0]?.id || "";
  const activeEvalSched = schedules.find((s) => s.id === activeEvalSchedId);
  const { data: evalEntries = [] } = useQuery({
    queryKey: ["admin-entries", activeEvalSched?.item_id],
    queryFn: () => getAdminEntries(activeEvalSched!.item_id),
    enabled: Boolean(evalSheetOpen && activeEvalSched?.item_id),
  });
  const { data: evalCriteria = [] } = useQuery({
    queryKey: ["admin-criteria", activeEvalSched?.item_id],
    queryFn: () => getScoringCriteria(activeEvalSched!.item_id),
    enabled: Boolean(evalSheetOpen && activeEvalSched?.item_id),
  });

  const addJudgeMut = useMutation({
    mutationFn: () => {
      if (!fullName.trim()) throw new Error("Judge name is required.");
      return createJudge({
        festival_id: festivalId,
        full_name: fullName.trim(),
        phone: phone.trim() || null,
        specialization: spec.trim() || null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-judges"] });
      setFullName("");
      setPhone("");
      setSpec("");
      setMsg({ ok: "Judge added." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const delJudgeMut = useMutation({
    mutationFn: deleteJudge,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-judges"] });
    },
  });

  const editJudgeMut = useMutation({
    mutationFn: () => {
      if (!editingJudgeId || !editJudgeName.trim()) {
        throw new Error("Judge full name is required.");
      }
      return updateJudge(editingJudgeId, {
        full_name: editJudgeName.trim(),
        specialization: editJudgeSpec.trim() || null,
        phone: editJudgePhone.trim() || null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-judges"] });
      setEditingJudgeId(null);
      setMsg({ ok: "Judge details updated." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const assignMut = useMutation({
    mutationFn: () => {
      const sId = assignSchedId || schedules[0]?.id;
      const jId = assignJudgeId || judges[0]?.id;
      if (!sId || !jId) throw new Error("Select schedule and judge.");
      return assignJudgeToSchedule(sId, jId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-judge-assignments"] });
      setMsg({ ok: "Judge assigned to schedule." });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const issueTokenMut = useMutation({
    mutationFn: () => {
      const jId = tokenJudgeId || judges[0]?.id;
      if (!jId) throw new Error("Select a judge first.");
      return createJudgeToken({
        festival_id: festivalId,
        judge_id: jId,
        approval_status: "approved",
        hoursValid: 24,
      });
    },
    onSuccess: (tok) => {
      queryClient.invalidateQueries({ queryKey: ["admin-judge-tokens"] });
      setMsg({ ok: `Issued approved 1-time access token: ${tok.token_code}` });
    },
    onError: (e: Error) => setMsg({ err: e.message }),
  });

  const tokenStatusMut = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: "approved" | "rejected" | "expired";
    }) => updateJudgeTokenStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-judge-tokens"] });
    },
  });

  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const catMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );
  const stageMap = useMemo(() => new Map(stages.map((s) => [s.id, s])), [stages]);
  const schedMap = useMemo(
    () => new Map(schedules.map((s) => [s.id, s])),
    [schedules]
  );
  const judgeMap = useMemo(() => new Map(judges.map((j) => [j.id, j])), [judges]);

  const judgeAuditLogs = useMemo(
    () =>
      events.filter(
        (ev) =>
          ev.event_type.includes("judge") || ev.event_type.includes("mark")
      ),
    [events]
  );

  const origin =
    Platform.OS === "web" && typeof window !== "undefined"
      ? window.location.origin
      : "https://alif2k26.vercel.app";

  const shareWhatsApp = (tokenCode: string, judgeName: string, phoneNum?: string | null) => {
    const portalLink = `${origin}/judge?token=${encodeURIComponent(tokenCode)}`;
    const text = `Assalamu Alaikum ${judgeName},\n\nYour Alif 2k26 Judge Portal Access Code: *${tokenCode}*\nDirect Judge Link: ${portalLink}\n\nValid for 24 hours.`;
    const digits = (phoneNum || "").replace(/[^0-9]/g, "");
    const url = digits
      ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    Linking.openURL(url).catch(() => {});
  };

  return (
    <View className="gap-5">
      <FeedbackBanner error={msg.err} success={msg.ok} />

      {/* Printable Blind Judge Evaluation Sheet */}
      {evalSheetOpen && activeEvalSched && (
        <View className="rounded-3xl border border-[#0038FF]/20 bg-white p-5 gap-4 print-surface">
          <View className="flex-row flex-wrap items-center justify-between gap-3 print:hidden">
            <View>
              <Text className="text-base font-extrabold text-[#0F172A]">
                Printable Blind Judge Evaluation Sheet
              </Text>
              <Text className="text-xs text-[#475569]">
                Blind judging sheet (Code Letters only, no candidate names or team info)
              </Text>
            </View>
            <View className="flex-row gap-2">
              <ActionButton
                small
                variant="secondary"
                label="Print Sheet"
                onPress={triggerWebPrint}
              />
              <ActionButton
                small
                variant="outline"
                label="Close"
                onPress={() => setEvalSheetOpen(false)}
              />
            </View>
          </View>

          <View className="print:hidden">
            <ChipSelect
              label="Select Schedule for Evaluation Sheet"
              value={activeEvalSchedId}
              onChange={setEvalSchedId}
              options={schedules.map((s) => ({
                value: s.id,
                label: `${s.day_label}: ${itemMap.get(s.item_id)?.name ?? s.item_id}`,
              }))}
            />
          </View>

          <View className="rounded-2xl border-2 border-slate-700 bg-white p-5 gap-4">
            <View className="border-b-2 border-black pb-3">
              <Text className="text-[11px] font-extrabold uppercase tracking-widest text-slate-700">
                ALIF 2K26 — MANHAJ ART FIESTA • OFFICIAL BLIND EVALUATION SHEET
              </Text>
              <Text className="mt-1 text-lg font-extrabold text-black">
                {itemMap.get(activeEvalSched.item_id)?.name ?? "Competition Item"} (
                {catMap.get(itemMap.get(activeEvalSched.item_id)?.category_id ?? "")?.name ??
                  "Category"}
                )
              </Text>
              <Text className="text-xs font-bold text-slate-700">
                {activeEvalSched.day_label} •{" "}
                {stageMap.get(activeEvalSched.stage_id)?.name ?? "Stage"} • Judge Name:
                __________________________
              </Text>
            </View>

            <View className="border border-black">
              <View className="flex-row bg-slate-200 border-b border-black">
                <Text className="w-20 p-2 text-xs font-extrabold text-black border-r border-black">
                  Code
                </Text>
                {evalCriteria.length > 0 ? (
                  evalCriteria.map((c) => (
                    <Text
                      key={c.id}
                      className="flex-1 p-2 text-[11px] font-extrabold text-black border-r border-black"
                    >
                      {c.label} (/{c.max_marks})
                    </Text>
                  ))
                ) : (
                  <Text className="flex-1 p-2 text-xs font-extrabold text-black border-r border-black">
                    Criteria / Remarks
                  </Text>
                )}
                <Text className="w-24 p-2 text-xs font-extrabold text-black">
                  Total (/100)
                </Text>
              </View>

              {(evalEntries.length > 0
                ? [...evalEntries].sort((a, b) =>
                    (a.code_letter || "ZZZ").localeCompare(b.code_letter || "ZZZ")
                  )
                : Array.from({ length: 8 }).map((_, i) => ({
                    id: `blank-${i}`,
                    code_letter: String.fromCharCode(65 + i),
                  }))
              ).map((entry, idx) => (
                <View key={entry.id} className="flex-row border-b border-black min-h-[38px]">
                  <Text className="w-20 p-2 text-sm font-extrabold text-black border-r border-black">
                    {entry.code_letter || `#${idx + 1}`}
                  </Text>
                  {evalCriteria.length > 0 ? (
                    evalCriteria.map((c) => (
                      <View key={c.id} className="flex-1 p-2 border-r border-black" />
                    ))
                  ) : (
                    <View className="flex-1 p-2 border-r border-black" />
                  )}
                  <View className="w-24 p-2" />
                </View>
              ))}
            </View>

            <View className="pt-4 flex-row justify-between">
              <Text className="text-xs font-bold text-black">
                Date &amp; Time: ____________________
              </Text>
              <Text className="text-xs font-bold text-black">
                Judge Signature: ________________________
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Judges Directory */}
      <SectionCard
        hideOnPrint
        title={`Judges Directory (${judges.length})`}
        right={
          schedules.length > 0 ? (
            <ActionButton
              small
              variant={evalSheetOpen ? "secondary" : "amber"}
              label={evalSheetOpen ? "Hide Evaluation Sheet" : "Printable Evaluation Sheet"}
              onPress={() => setEvalSheetOpen((p) => !p)}
            />
          ) : null
        }
      >
        <View className="flex-row flex-wrap gap-3 mb-4">
          <FieldInput
            label="Full Name"
            value={fullName}
            onChangeText={setFullName}
            placeholder="Usthad Kareem"
          />
          <FieldInput
            label="Specialization"
            value={spec}
            onChangeText={setSpec}
            placeholder="Arabic Literature"
          />
          <FieldInput
            label="Phone"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
        </View>
        <ActionButton
          label="Add Judge"
          onPress={() => addJudgeMut.mutate()}
          loading={addJudgeMut.isPending}
        />

        <View className="mt-4 gap-2">
          {judges.map((j) => {
            const isEditing = editingJudgeId === j.id;
            return (
              <View
                key={j.id}
                className="rounded-xl border border-slate-200/70 bg-[#F8FAFC] px-4 py-2.5 gap-2"
              >
                <View className="flex-row items-center justify-between gap-2">
                  <View className="flex-1">
                    <Text className="text-xs font-extrabold text-[#0F172A]">
                      {j.full_name}
                    </Text>
                    <Text className="text-[11px] text-[#64748B]">
                      {j.specialization || "General Judge"}
                      {j.phone ? ` • ${j.phone}` : ""}
                    </Text>
                  </View>
                  <View className="flex-row gap-2">
                    <ActionButton
                      small
                      variant="outline"
                      label={isEditing ? "Cancel" : "Edit"}
                      onPress={() => {
                        if (isEditing) {
                          setEditingJudgeId(null);
                        } else {
                          setEditingJudgeId(j.id);
                          setEditJudgeName(j.full_name);
                          setEditJudgeSpec(j.specialization ?? "");
                          setEditJudgePhone(j.phone ?? "");
                        }
                      }}
                    />
                    <ActionButton
                      small
                      variant="danger"
                      label="Delete"
                      onPress={() => delJudgeMut.mutate(j.id)}
                    />
                  </View>
                </View>

                {isEditing && (
                  <View className="rounded-xl border border-slate-200 bg-white p-3 gap-2">
                    <View className="flex-row flex-wrap gap-2">
                      <FieldInput
                        label="Full Name"
                        value={editJudgeName}
                        onChangeText={setEditJudgeName}
                      />
                      <FieldInput
                        label="Specialization"
                        value={editJudgeSpec}
                        onChangeText={setEditJudgeSpec}
                      />
                      <FieldInput
                        label="Phone"
                        value={editJudgePhone}
                        onChangeText={setEditJudgePhone}
                      />
                    </View>
                    <View className="self-start">
                      <ActionButton
                        small
                        label="Save Judge"
                        onPress={() => editJudgeMut.mutate()}
                        loading={editJudgeMut.isPending}
                      />
                    </View>
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </SectionCard>

      {/* Schedule Assignments */}
      <SectionCard
        hideOnPrint
        title={`Schedule ↔ Judge Assignments (${assignments.length})`}
      >
        {schedules.length > 0 && judges.length > 0 && (
          <View className="gap-3 mb-4">
            <ChipSelect
              label="Schedule"
              value={assignSchedId || schedules[0].id}
              onChange={setAssignSchedId}
              options={schedules.map((s) => ({
                value: s.id,
                label: `${s.day_label}: ${itemMap.get(s.item_id)?.name ?? s.item_id}`,
              }))}
            />
            <ChipSelect
              label="Judge"
              value={assignJudgeId || judges[0].id}
              onChange={setAssignJudgeId}
              options={judges.map((j) => ({ value: j.id, label: j.full_name }))}
            />
            <View className="self-start">
              <ActionButton
                label="Assign Judge to Schedule"
                onPress={() => assignMut.mutate()}
                loading={assignMut.isPending}
              />
            </View>
          </View>
        )}

        <View className="gap-2">
          {assignments.map((a) => {
            const sched = schedMap.get(a.schedule_id);
            const item = sched ? itemMap.get(sched.item_id) : null;
            const judge = judgeMap.get(a.judge_id);
            return (
              <View
                key={a.id}
                className="flex-row items-center justify-between rounded-xl border border-slate-200/70 bg-[#F8FAFC] px-4 py-2.5"
              >
                <View>
                  <Text className="text-xs font-extrabold text-[#0F172A]">
                    {judge?.full_name ?? a.judge_id} →{" "}
                    {item?.name ?? a.schedule_id}
                  </Text>
                  <Text className="text-[11px] text-[#475569]">
                    {a.is_submitted ? "Submitted & Locked" : "Pending Scoring"}
                  </Text>
                </View>
                <ActionButton
                  small
                  variant="danger"
                  label="Remove"
                  onPress={() =>
                    removeScheduleJudgeAssignment(a.id).then(() =>
                      queryClient.invalidateQueries({
                        queryKey: ["admin-judge-assignments"],
                      })
                    )
                  }
                />
              </View>
            );
          })}
        </View>
      </SectionCard>

      {/* Judge Access Tokens + QR + WhatsApp Share + Realtime Approval Queue */}
      <SectionCard
        hideOnPrint
        title={`Judge Access Tokens & Realtime Approval Queue (${tokens.length})`}
        subtitle="Issue 1-time tablet codes with QR & WhatsApp share, or approve/reject live device requests"
      >
        {judges.length > 0 && (
          <View className="gap-3 mb-4">
            <ChipSelect
              label="Select Judge"
              value={tokenJudgeId || judges[0].id}
              onChange={setTokenJudgeId}
              options={judges.map((j) => ({ value: j.id, label: j.full_name }))}
            />
            <View className="self-start">
              <ActionButton
                label="Generate Approved 24h Token + QR"
                onPress={() => issueTokenMut.mutate()}
                loading={issueTokenMut.isPending}
              />
            </View>
          </View>
        )}

        <View className="gap-3">
          {tokens.map((tok) => {
            const judge = judgeMap.get(tok.judge_id);
            const portalUrl = `${origin}/judge?token=${encodeURIComponent(
              tok.token_code
            )}`;
            const qrUrl = `https://quickchart.io/qr?size=140&text=${encodeURIComponent(
              portalUrl
            )}`;
            return (
              <View
                key={tok.id}
                className="flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-3.5"
              >
                <View className="flex-row items-center gap-3 flex-1">
                  <View className="rounded-xl bg-white p-1">
                    <Image
                      source={{ uri: qrUrl }}
                      style={{ width: 64, height: 64 }}
                      resizeMode="contain"
                    />
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm font-extrabold text-[#0038FF]">
                      {tok.token_code}
                    </Text>
                    <Text className="text-xs text-[#0F172A]">
                      {judge?.full_name ?? tok.judge_id}
                    </Text>
                    <Text className="text-[11px] font-bold uppercase text-[#00A878]">
                      {tok.approval_status} • Expires{" "}
                      {new Date(tok.expires_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </Text>
                  </View>
                </View>

                <View className="flex-row flex-wrap gap-1.5">
                  <ActionButton
                    small
                    variant="secondary"
                    label="WhatsApp"
                    onPress={() =>
                      shareWhatsApp(
                        tok.token_code,
                        judge?.full_name ?? "Judge",
                        judge?.phone
                      )
                    }
                  />
                  <ActionButton
                    small
                    variant="primary"
                    label="Approve"
                    onPress={() =>
                      tokenStatusMut.mutate({ id: tok.id, status: "approved" })
                    }
                  />
                  <ActionButton
                    small
                    variant="outline"
                    label="Expire"
                    onPress={() =>
                      tokenStatusMut.mutate({ id: tok.id, status: "expired" })
                    }
                  />
                  <ActionButton
                    small
                    variant="danger"
                    label="Delete"
                    onPress={() =>
                      deleteJudgeToken(tok.id).then(() =>
                        queryClient.invalidateQueries({
                          queryKey: ["admin-judge-tokens"],
                        })
                      )
                    }
                  />
                </View>
              </View>
            );
          })}
        </View>
      </SectionCard>

      {/* Judge Activity Audit Log */}
      <SectionCard
        hideOnPrint
        title={`Judge Activity Audit Log (${judgeAuditLogs.length})`}
      >
        {judgeAuditLogs.length === 0 ? (
          <Text className="text-xs text-[#64748B]">
            No judge token or scoring events recorded yet.
          </Text>
        ) : (
          <View className="gap-2">
            {judgeAuditLogs.slice(0, 12).map((ev) => (
              <View
                key={ev.id}
                className="flex-row items-center justify-between rounded-xl border border-slate-200/70 bg-[#F8FAFC] px-3.5 py-2"
              >
                <Text className="text-xs font-bold text-[#0038FF]">
                  {ev.event_type}
                </Text>
                <Text className="text-[11px] text-[#64748B] tabular-nums">
                  {new Date(ev.created_at).toLocaleString()}
                </Text>
              </View>
            ))}
          </View>
        )}
      </SectionCard>
    </View>
  );
}
