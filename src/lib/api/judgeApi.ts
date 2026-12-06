import { FESTIVAL_CONFIG } from "@/config/festival";
import { supabase } from "@/lib/supabase";
import {
  Judge,
  JudgeTokenStatusResult,
  JudgeWorkspace,
  MarkEntry,
  ScheduleJudgeAssignment,
  ScoringCriterion,
} from "@/types/database";

const TENANT_ID = FESTIVAL_CONFIG.defaultTenantId;

export async function checkJudgeTokenStatus(
  tokenCode: string
): Promise<JudgeTokenStatusResult | null> {
  const { data, error } = await supabase.rpc("check_judge_token_status", {
    p_token_code: tokenCode.trim(),
  });
  if (error) throw error;
  return (data as JudgeTokenStatusResult | null) ?? null;
}

export async function getJudgeWorkspaceByToken(
  tokenCode: string
): Promise<JudgeWorkspace> {
  const { data, error } = await supabase.rpc("get_judge_workspace_by_token", {
    p_token_code: tokenCode.trim(),
  });
  if (error) throw error;
  return data as JudgeWorkspace;
}

export async function upsertJudgeMarkByToken(params: {
  tokenCode: string;
  scheduleId: string;
  entryId: string;
  criteriaScores: Record<string, number>;
  totalMarks: number;
}): Promise<MarkEntry> {
  const { data, error } = await supabase.rpc("upsert_judge_mark_by_token", {
    p_token_code: params.tokenCode.trim(),
    p_schedule_id: params.scheduleId,
    p_entry_id: params.entryId,
    p_criteria_scores: params.criteriaScores,
    p_total_marks: params.totalMarks,
  });
  if (error) throw error;
  return data as MarkEntry;
}

export async function submitJudgeScheduleByToken(
  tokenCode: string,
  scheduleId: string
): Promise<boolean> {
  const { data, error } = await supabase.rpc("submit_judge_schedule_by_token", {
    p_token_code: tokenCode.trim(),
    p_schedule_id: scheduleId,
  });
  if (error) throw error;
  return Boolean(data);
}

// ============================================================================
// Authenticated Judge / Admin Workspace Helpers
// ============================================================================
export async function getJudgesForAuthPortal(): Promise<Judge[]> {
  const { data, error } = await supabase
    .from("judges")
    .select("*")
    .eq("tenant_id", TENANT_ID)
    .order("full_name", { ascending: true });
  if (error) throw error;
  return (data as Judge[]) ?? [];
}

export async function getAuthJudgeWorkspace(
  judgeId: string
): Promise<JudgeWorkspace | null> {
  const [judgeRes, assignRes, criteriaRes, entriesRes, marksRes, schedRes, itemsRes, catsRes, stagesRes] =
    await Promise.all([
      supabase.from("judges").select("*").eq("id", judgeId).maybeSingle(),
      supabase
        .from("schedule_judge_assignments")
        .select("*")
        .eq("judge_id", judgeId),
      supabase.from("scoring_criteria").select("*").eq("tenant_id", TENANT_ID),
      supabase.from("entries").select("id,item_id,entry_kind,code_letter,checkin_status").eq("tenant_id", TENANT_ID),
      supabase.from("mark_entries").select("*").eq("judge_id", judgeId),
      supabase.from("schedules").select("*").eq("tenant_id", TENANT_ID),
      supabase.from("items").select("*").eq("tenant_id", TENANT_ID),
      supabase.from("categories").select("*").eq("tenant_id", TENANT_ID),
      supabase.from("stages").select("*").eq("tenant_id", TENANT_ID),
    ]);

  if (judgeRes.error) throw judgeRes.error;
  if (!judgeRes.data) return null;

  const judge = judgeRes.data as Judge;
  const assigns = (assignRes.data as ScheduleJudgeAssignment[]) ?? [];
  const schedMap = new Map(
    ((schedRes.data as Array<Record<string, unknown>>) ?? []).map((s) => [
      s.id as string,
      s,
    ])
  );
  const itemMap = new Map(
    ((itemsRes.data as Array<Record<string, unknown>>) ?? []).map((i) => [
      i.id as string,
      i,
    ])
  );
  const catMap = new Map(
    ((catsRes.data as Array<Record<string, unknown>>) ?? []).map((c) => [
      c.id as string,
      c,
    ])
  );
  const stageMap = new Map(
    ((stagesRes.data as Array<Record<string, unknown>>) ?? []).map((st) => [
      st.id as string,
      st,
    ])
  );

  const assignments = assigns
    .map((a) => {
      const s = schedMap.get(a.schedule_id);
      if (!s) return null;
      const item = itemMap.get(s.item_id as string);
      if (!item) return null;
      const cat = catMap.get(item.category_id as string);
      const stage = stageMap.get(s.stage_id as string);
      return {
        assignment_id: a.id,
        schedule_id: a.schedule_id,
        day_label: String(s.day_label),
        start_time: String(s.start_time),
        end_time: String(s.end_time),
        status: s.status as JudgeWorkspace["assignments"][number]["status"],
        is_submitted: a.is_submitted,
        submitted_at: a.submitted_at,
        item_id: String(item.id),
        item_name: String(item.name),
        item_name_ml: (item.name_ml as string | null) ?? null,
        item_code: String(item.code),
        is_group: Boolean(item.is_group),
        category_name: String(cat?.name ?? ""),
        stage_name: String(stage?.name ?? ""),
      };
    })
    .filter(Boolean) as JudgeWorkspace["assignments"];

  return {
    judge: {
      id: judge.id,
      tenant_id: judge.tenant_id,
      festival_id: judge.festival_id,
      full_name: judge.full_name,
      specialization: judge.specialization,
    },
    assignments,
    criteria: ((criteriaRes.data as ScoringCriterion[]) ?? []).map((c) => ({
      ...c,
      max_marks: Number(c.max_marks),
    })),
    entries:
      (entriesRes.data as JudgeWorkspace["entries"]) ?? [],
    marks: ((marksRes.data as MarkEntry[]) ?? []).map((m) => ({
      ...m,
      total_marks: Number(m.total_marks),
    })),
  };
}

export async function upsertAuthJudgeMark(params: {
  scheduleId: string;
  judgeId: string;
  entryId: string;
  criteriaScores: Record<string, number>;
  totalMarks: number;
}): Promise<MarkEntry> {
  const { data, error } = await supabase
    .from("mark_entries")
    .upsert(
      {
        tenant_id: TENANT_ID,
        schedule_id: params.scheduleId,
        judge_id: params.judgeId,
        entry_id: params.entryId,
        criteria_scores_json: params.criteriaScores,
        total_marks: params.totalMarks,
        is_locked: false,
      },
      { onConflict: "schedule_id,judge_id,entry_id" }
    )
    .select("*")
    .single();
  if (error) throw error;
  return data as MarkEntry;
}

export async function submitAuthJudgeSchedule(
  scheduleId: string,
  judgeId: string
): Promise<boolean> {
  const { data, error } = await supabase.rpc("submit_auth_judge_schedule", {
    p_schedule_id: scheduleId,
    p_judge_id: judgeId,
  });
  if (error) throw error;
  return Boolean(data);
}
