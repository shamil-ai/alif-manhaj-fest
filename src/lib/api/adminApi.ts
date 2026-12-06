import { FESTIVAL_CONFIG } from "@/config/festival";
import { supabase } from "@/lib/supabase";
import {
  Candidate,
  CandidateTransferLog,
  Category,
  CompetitionItem,
  Entry,
  Festival,
  GalleryItem,
  GraceMark,
  Judge,
  JudgeApprovalStatus,
  JudgeToken,
  MarkEntry,
  NotificationItem,
  Profile,
  ResultEntry,
  ResultHeader,
  RoleKey,
  Schedule,
  ScheduleConflictsPreview,
  ScheduleJudgeAssignment,
  ScoringCriterion,
  ScoringRule,
  ScoringRuleRevision,
  Stage,
  SystemEvent,
  Team,
  TeamLeaderAssignment,
  Tenant,
} from "@/types/database";

const TENANT_ID = FESTIVAL_CONFIG.defaultTenantId;

export async function logSystemEvent(
  eventType: string,
  payload: Record<string, unknown> = {}
): Promise<void> {
  const { data: userData } = await supabase.auth.getUser();
  await supabase.from("system_events").insert({
    tenant_id: TENANT_ID,
    actor_id: userData.user?.id ?? null,
    event_type: eventType,
    payload_json: payload,
  });
}

export async function bumpSnapshotRevision(): Promise<void> {
  await supabase.rpc("bump_tenant_snapshot_revision", {
    p_tenant_id: TENANT_ID,
  });
}

// ============================================================================
// Tenant & Festivals
// ============================================================================
export async function updateTenant(
  patch: Partial<Pick<Tenant, "name" | "slug" | "domain" | "modules_json" | "branding_json">>
): Promise<Tenant> {
  const { data, error } = await supabase
    .from("tenants")
    .update(patch)
    .eq("id", TENANT_ID)
    .select("*")
    .single();
  if (error) throw error;
  await logSystemEvent("tenant.updated", patch);
  return data as Tenant;
}

export async function getAdminFestivals(): Promise<Festival[]> {
  const { data, error } = await supabase
    .from("festivals")
    .select("*")
    .eq("tenant_id", TENANT_ID)
    .order("start_at", { ascending: false });
  if (error) throw error;
  return (data as Festival[]) ?? [];
}

export async function createFestival(
  payload: Omit<Festival, "id" | "tenant_id">
): Promise<Festival> {
  const { data, error } = await supabase
    .from("festivals")
    .insert({ ...payload, tenant_id: TENANT_ID })
    .select("*")
    .single();
  if (error) throw error;
  await logSystemEvent("festival.created", { name: payload.name });
  return data as Festival;
}

export async function updateFestival(
  id: string,
  patch: Partial<Omit<Festival, "id" | "tenant_id">>
): Promise<Festival> {
  const { data, error } = await supabase
    .from("festivals")
    .update(patch)
    .eq("id", id)
    .eq("tenant_id", TENANT_ID)
    .select("*")
    .single();
  if (error) throw error;
  await logSystemEvent("festival.updated", { id, ...patch });
  return data as Festival;
}

export async function deleteFestival(id: string): Promise<void> {
  const { error } = await supabase
    .from("festivals")
    .delete()
    .eq("id", id)
    .eq("tenant_id", TENANT_ID);
  if (error) throw error;
}

// ============================================================================
// Categories & Items & Scoring
// ============================================================================
export async function createCategory(
  payload: Omit<Category, "id" | "tenant_id">
): Promise<Category> {
  const { data, error } = await supabase
    .from("categories")
    .insert({ ...payload, tenant_id: TENANT_ID })
    .select("*")
    .single();
  if (error) throw error;
  return data as Category;
}

export async function updateCategory(
  id: string,
  patch: Partial<Omit<Category, "id" | "tenant_id" | "festival_id">>
): Promise<Category> {
  const { data, error } = await supabase
    .from("categories")
    .update(patch)
    .eq("id", id)
    .eq("tenant_id", TENANT_ID)
    .select("*")
    .single();
  if (error) throw error;
  return data as Category;
}

export async function deleteCategory(id: string): Promise<void> {
  const { error } = await supabase
    .from("categories")
    .delete()
    .eq("id", id)
    .eq("tenant_id", TENANT_ID);
  if (error) throw error;
}

export async function createItem(
  payload: Omit<CompetitionItem, "id" | "tenant_id">
): Promise<CompetitionItem> {
  const { data, error } = await supabase
    .from("items")
    .insert({ ...payload, tenant_id: TENANT_ID })
    .select("*")
    .single();
  if (error) throw error;
  return data as CompetitionItem;
}

export async function updateItem(
  id: string,
  patch: Partial<Omit<CompetitionItem, "id" | "tenant_id" | "festival_id">>
): Promise<CompetitionItem> {
  const { data, error } = await supabase
    .from("items")
    .update(patch)
    .eq("id", id)
    .eq("tenant_id", TENANT_ID)
    .select("*")
    .single();
  if (error) throw error;
  return data as CompetitionItem;
}

export async function deleteItem(id: string): Promise<void> {
  const { error } = await supabase
    .from("items")
    .delete()
    .eq("id", id)
    .eq("tenant_id", TENANT_ID);
  if (error) throw error;
}

export async function getScoringRules(): Promise<ScoringRule[]> {
  const { data, error } = await supabase
    .from("scoring_rules")
    .select("*")
    .eq("tenant_id", TENANT_ID)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data as ScoringRule[]) ?? [];
}

export async function upsertScoringRule(
  payload: Partial<ScoringRule> & { festival_id: string; name: string },
  reason?: string
): Promise<ScoringRule> {
  const { id, ...rest } = payload;
  let saved: ScoringRule;
  if (id) {
    const { data, error } = await supabase
      .from("scoring_rules")
      .update(rest)
      .eq("id", id)
      .eq("tenant_id", TENANT_ID)
      .select("*")
      .single();
    if (error) throw error;
    saved = data as ScoringRule;
  } else {
    const { data, error } = await supabase
      .from("scoring_rules")
      .insert({ ...rest, tenant_id: TENANT_ID })
      .select("*")
      .single();
    if (error) throw error;
    saved = data as ScoringRule;
  }

  const { data: userData } = await supabase.auth.getUser();
  await supabase
    .from("scoring_rule_revisions")
    .insert({
      tenant_id: TENANT_ID,
      festival_id: payload.festival_id,
      rule_id: saved.id,
      actor_id: userData.user?.id ?? null,
      reason: reason?.trim() || "Updated scoring & grading rules",
      snapshot_json: saved as unknown as Record<string, unknown>,
    })
    .then(() => {});

  return saved;
}

export async function getScoringRuleRevisions(): Promise<ScoringRuleRevision[]> {
  const { data, error } = await supabase
    .from("scoring_rule_revisions")
    .select("*")
    .eq("tenant_id", TENANT_ID)
    .order("created_at", { ascending: false })
    .limit(40);
  if (error) throw error;
  return (data as ScoringRuleRevision[]) ?? [];
}

export async function getScoringCriteria(
  itemId?: string
): Promise<ScoringCriterion[]> {
  let req = supabase
    .from("scoring_criteria")
    .select("*")
    .eq("tenant_id", TENANT_ID)
    .order("sort_order", { ascending: true });
  if (itemId) req = req.eq("item_id", itemId);
  const { data, error } = await req;
  if (error) throw error;
  return ((data as ScoringCriterion[]) ?? []).map((c) => ({
    ...c,
    max_marks: Number(c.max_marks),
  }));
}

export async function createScoringCriterion(
  payload: Omit<ScoringCriterion, "id" | "tenant_id">
): Promise<ScoringCriterion> {
  const { data, error } = await supabase
    .from("scoring_criteria")
    .insert({ ...payload, tenant_id: TENANT_ID })
    .select("*")
    .single();
  if (error) throw error;
  return data as ScoringCriterion;
}

export async function deleteScoringCriterion(id: string): Promise<void> {
  const { error } = await supabase
    .from("scoring_criteria")
    .delete()
    .eq("id", id)
    .eq("tenant_id", TENANT_ID);
  if (error) throw error;
}

// ============================================================================
// Teams & Team Leader Assignments
// ============================================================================
export async function createTeam(
  payload: Omit<Team, "id" | "tenant_id">
): Promise<Team> {
  const { data, error } = await supabase
    .from("teams")
    .insert({ ...payload, tenant_id: TENANT_ID })
    .select("*")
    .single();
  if (error) throw error;
  return data as Team;
}

export async function updateTeam(
  id: string,
  patch: Partial<Omit<Team, "id" | "tenant_id" | "festival_id">>
): Promise<Team> {
  const { data, error } = await supabase
    .from("teams")
    .update(patch)
    .eq("id", id)
    .eq("tenant_id", TENANT_ID)
    .select("*")
    .single();
  if (error) throw error;
  return data as Team;
}

export async function deleteTeam(id: string): Promise<void> {
  const { error } = await supabase
    .from("teams")
    .delete()
    .eq("id", id)
    .eq("tenant_id", TENANT_ID);
  if (error) throw error;
}

export async function getTeamLeaderAssignments(): Promise<
  TeamLeaderAssignment[]
> {
  const { data, error } = await supabase
    .from("team_leader_assignments")
    .select("*")
    .eq("tenant_id", TENANT_ID);
  if (error) throw error;
  return (data as TeamLeaderAssignment[]) ?? [];
}

export async function assignTeamLeader(params: {
  festival_id: string;
  team_id: string;
  profile_id: string;
}): Promise<TeamLeaderAssignment> {
  const { data, error } = await supabase
    .from("team_leader_assignments")
    .upsert(
      {
        tenant_id: TENANT_ID,
        festival_id: params.festival_id,
        team_id: params.team_id,
        profile_id: params.profile_id,
      },
      { onConflict: "festival_id,profile_id" }
    )
    .select("*")
    .single();
  if (error) throw error;
  return data as TeamLeaderAssignment;
}

export async function removeTeamLeaderAssignment(id: string): Promise<void> {
  const { error } = await supabase
    .from("team_leader_assignments")
    .delete()
    .eq("id", id)
    .eq("tenant_id", TENANT_ID);
  if (error) throw error;
}

// ============================================================================
// Stages & Schedules
// ============================================================================
export async function createStage(
  payload: Omit<Stage, "id" | "tenant_id">
): Promise<Stage> {
  const { data, error } = await supabase
    .from("stages")
    .insert({ ...payload, tenant_id: TENANT_ID })
    .select("*")
    .single();
  if (error) throw error;
  return data as Stage;
}

export async function updateStage(
  id: string,
  patch: Partial<Omit<Stage, "id" | "tenant_id" | "festival_id">>
): Promise<Stage> {
  const { data, error } = await supabase
    .from("stages")
    .update(patch)
    .eq("id", id)
    .eq("tenant_id", TENANT_ID)
    .select("*")
    .single();
  if (error) throw error;
  return data as Stage;
}

export async function deleteStage(id: string): Promise<void> {
  const { error } = await supabase
    .from("stages")
    .delete()
    .eq("id", id)
    .eq("tenant_id", TENANT_ID);
  if (error) throw error;
}

export async function getAdminSchedules(): Promise<Schedule[]> {
  const { data, error } = await supabase
    .from("schedules")
    .select("*")
    .eq("tenant_id", TENANT_ID)
    .order("start_time", { ascending: true });
  if (error) throw error;
  return (data as Schedule[]) ?? [];
}

export async function createSchedule(
  payload: Omit<Schedule, "id" | "tenant_id">
): Promise<Schedule> {
  const { data, error } = await supabase
    .from("schedules")
    .insert({ ...payload, tenant_id: TENANT_ID })
    .select("*")
    .single();
  if (error) throw error;
  await bumpSnapshotRevision().catch(() => {});
  return data as Schedule;
}

export async function updateSchedule(
  id: string,
  patch: Partial<Omit<Schedule, "id" | "tenant_id" | "festival_id">>
): Promise<Schedule> {
  const { data, error } = await supabase
    .from("schedules")
    .update(patch)
    .eq("id", id)
    .eq("tenant_id", TENANT_ID)
    .select("*")
    .single();
  if (error) throw error;
  await bumpSnapshotRevision().catch(() => {});
  return data as Schedule;
}

export async function deleteSchedule(id: string): Promise<void> {
  const { error } = await supabase
    .from("schedules")
    .delete()
    .eq("id", id)
    .eq("tenant_id", TENANT_ID);
  if (error) throw error;
  await bumpSnapshotRevision().catch(() => {});
}

export async function previewScheduleConflicts(params: {
  festival_id: string;
  schedule_id?: string | null;
  stage_id: string;
  item_id: string;
  start_time: string;
  end_time: string;
}): Promise<ScheduleConflictsPreview> {
  const { data, error } = await supabase.rpc("preview_schedule_conflicts", {
    p_tenant_id: TENANT_ID,
    p_festival_id: params.festival_id,
    p_schedule_id: params.schedule_id ?? null,
    p_stage_id: params.stage_id,
    p_item_id: params.item_id,
    p_start_time: params.start_time,
    p_end_time: params.end_time,
  });
  if (error) throw error;
  return (
    (data as ScheduleConflictsPreview) ?? {
      venue_conflicts: [],
      candidate_conflicts: [],
    }
  );
}

// ============================================================================
// Candidates & Entries
// ============================================================================
export async function getAdminCandidates(): Promise<Candidate[]> {
  const { data, error } = await supabase
    .from("candidates")
    .select("*")
    .eq("tenant_id", TENANT_ID)
    .order("chest_number", { ascending: true });
  if (error) throw error;
  return (data as Candidate[]) ?? [];
}

export function buildCandidateSlug(fullName: string, chestNumber: string): string {
  const base = fullName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${base || "candidate"}-${chestNumber.trim().toLowerCase()}`;
}

export async function createCandidate(
  payload: Omit<Candidate, "id" | "tenant_id" | "slug"> & { slug?: string }
): Promise<Candidate> {
  const slug =
    payload.slug?.trim() ||
    buildCandidateSlug(payload.full_name, payload.chest_number);
  const { data, error } = await supabase
    .from("candidates")
    .insert({ ...payload, slug, tenant_id: TENANT_ID })
    .select("*")
    .single();
  if (error) throw error;
  return data as Candidate;
}

export async function updateCandidate(
  id: string,
  patch: Partial<Omit<Candidate, "id" | "tenant_id" | "festival_id">>
): Promise<Candidate> {
  const finalPatch: Record<string, unknown> = { ...patch };
  if (patch.full_name !== undefined || patch.chest_number !== undefined) {
    const { data: existing } = await supabase
      .from("candidates")
      .select("full_name, chest_number")
      .eq("id", id)
      .eq("tenant_id", TENANT_ID)
      .maybeSingle();
    const nextName =
      patch.full_name ?? (existing?.full_name as string | undefined) ?? "candidate";
    const nextChest =
      patch.chest_number ?? (existing?.chest_number as string | undefined) ?? "0";
    finalPatch.slug = buildCandidateSlug(nextName, nextChest);
  }
  const { data, error } = await supabase
    .from("candidates")
    .update(finalPatch)
    .eq("id", id)
    .eq("tenant_id", TENANT_ID)
    .select("*")
    .single();
  if (error) throw error;
  return data as Candidate;
}

export async function batchUpsertCandidates(
  festivalId: string,
  rows: Array<{
    full_name: string;
    chest_number: string;
    team_id: string;
    category_id: string;
    phone?: string | null;
  }>
): Promise<Candidate[]> {
  if (rows.length === 0) return [];
  const prepared = rows.map((r) => ({
    tenant_id: TENANT_ID,
    festival_id: festivalId,
    team_id: r.team_id,
    category_id: r.category_id,
    chest_number: r.chest_number.trim(),
    slug: buildCandidateSlug(r.full_name, r.chest_number),
    full_name: r.full_name.trim(),
    phone: r.phone?.trim() || null,
    is_terminated: false,
  }));
  const { data, error } = await supabase
    .from("candidates")
    .upsert(prepared, { onConflict: "festival_id,chest_number" })
    .select("*");
  if (error) throw error;
  await logSystemEvent("candidates.bulk_imported", { count: prepared.length });
  return (data as Candidate[]) ?? [];
}

export async function getCandidateTransferLogs(): Promise<CandidateTransferLog[]> {
  const { data, error } = await supabase
    .from("candidate_transfer_logs")
    .select("*")
    .eq("tenant_id", TENANT_ID)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) throw error;
  return (data as CandidateTransferLog[]) ?? [];
}

export async function bulkTransferCandidates(params: {
  festival_id: string;
  candidates: Candidate[];
  to_team_id: string;
  reason: string;
}): Promise<CandidateTransferLog> {
  if (params.candidates.length === 0) {
    throw new Error("No candidates selected for transfer.");
  }
  const snapshots = params.candidates.map((c) => ({
    id: c.id,
    previous_team_id: c.team_id,
    full_name: c.full_name,
    chest_number: c.chest_number,
  }));
  const ids = params.candidates.map((c) => c.id);
  const { error: updErr } = await supabase
    .from("candidates")
    .update({ team_id: params.to_team_id })
    .in("id", ids)
    .eq("tenant_id", TENANT_ID);
  if (updErr) throw updErr;

  const { data: userData } = await supabase.auth.getUser();
  const { data: logRow, error: logErr } = await supabase
    .from("candidate_transfer_logs")
    .insert({
      tenant_id: TENANT_ID,
      festival_id: params.festival_id,
      actor_id: userData.user?.id ?? null,
      from_team_id: params.candidates[0]?.team_id ?? null,
      to_team_id: params.to_team_id,
      candidate_snapshots: snapshots,
      reason: params.reason.trim() || "Unit transfer",
    })
    .select("*")
    .single();
  if (logErr) throw logErr;

  await logSystemEvent("candidates.unit_transferred", {
    count: ids.length,
    to_team_id: params.to_team_id,
  });
  return logRow as CandidateTransferLog;
}

export async function rollbackCandidateTransfer(
  log: CandidateTransferLog
): Promise<void> {
  if (log.rolled_back) throw new Error("This transfer was already rolled back.");
  const byPrevTeam = new Map<string, string[]>();
  log.candidate_snapshots.forEach((snap) => {
    const arr = byPrevTeam.get(snap.previous_team_id) ?? [];
    arr.push(snap.id);
    byPrevTeam.set(snap.previous_team_id, arr);
  });

  for (const [prevTeamId, ids] of byPrevTeam.entries()) {
    const { error } = await supabase
      .from("candidates")
      .update({ team_id: prevTeamId })
      .in("id", ids)
      .eq("tenant_id", TENANT_ID);
    if (error) throw error;
  }

  const { error: markErr } = await supabase
    .from("candidate_transfer_logs")
    .update({ rolled_back: true, rolled_back_at: new Date().toISOString() })
    .eq("id", log.id)
    .eq("tenant_id", TENANT_ID);
  if (markErr) throw markErr;

  await logSystemEvent("candidates.unit_transfer_rollback", {
    log_id: log.id,
    count: log.candidate_snapshots.length,
  });
}

export async function deleteCandidate(id: string): Promise<void> {
  const { error } = await supabase
    .from("candidates")
    .delete()
    .eq("id", id)
    .eq("tenant_id", TENANT_ID);
  if (error) throw error;
}

export async function getAdminEntries(itemId?: string): Promise<Entry[]> {
  let req = supabase
    .from("entries")
    .select("*")
    .eq("tenant_id", TENANT_ID)
    .order("created_at", { ascending: true });
  if (itemId) req = req.eq("item_id", itemId);
  const { data, error } = await req;
  if (error) throw error;
  return (data as Entry[]) ?? [];
}

export async function createEntry(
  payload: Omit<Entry, "id" | "tenant_id" | "created_at">
): Promise<Entry> {
  const { data, error } = await supabase
    .from("entries")
    .insert({ ...payload, tenant_id: TENANT_ID })
    .select("*")
    .single();
  if (error) throw error;
  return data as Entry;
}

export async function updateEntry(
  id: string,
  patch: Partial<Omit<Entry, "id" | "tenant_id" | "festival_id">>
): Promise<Entry> {
  const { data, error } = await supabase
    .from("entries")
    .update(patch)
    .eq("id", id)
    .eq("tenant_id", TENANT_ID)
    .select("*")
    .single();
  if (error) throw error;
  return data as Entry;
}

export async function deleteEntry(id: string): Promise<void> {
  const { error } = await supabase
    .from("entries")
    .delete()
    .eq("id", id)
    .eq("tenant_id", TENANT_ID);
  if (error) throw error;
}

export async function autoAssignCodeLetters(itemId: string): Promise<Entry[]> {
  const entries = await getAdminEntries(itemId);
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const shuffled = [...entries].sort(() => Math.random() - 0.5);
  const updated: Entry[] = [];
  for (let i = 0; i < shuffled.length; i++) {
    const code =
      i < letters.length
        ? letters[i]
        : `${letters[Math.floor(i / letters.length) - 1]}${
            letters[i % letters.length]
          }`;
    const res = await updateEntry(shuffled[i].id, {
      code_letter: code,
      is_verified: true,
    });
    updated.push(res);
  }
  return updated;
}

// ============================================================================
// Judges, Assignments & Tokens
// ============================================================================
export async function getAdminJudges(): Promise<Judge[]> {
  const { data, error } = await supabase
    .from("judges")
    .select("*")
    .eq("tenant_id", TENANT_ID)
    .order("full_name", { ascending: true });
  if (error) throw error;
  return (data as Judge[]) ?? [];
}

export async function createJudge(
  payload: Omit<Judge, "id" | "tenant_id" | "created_at">
): Promise<Judge> {
  const { data, error } = await supabase
    .from("judges")
    .insert({ ...payload, tenant_id: TENANT_ID })
    .select("*")
    .single();
  if (error) throw error;
  return data as Judge;
}

export async function updateJudge(
  id: string,
  patch: Partial<Omit<Judge, "id" | "tenant_id" | "festival_id">>
): Promise<Judge> {
  const { data, error } = await supabase
    .from("judges")
    .update(patch)
    .eq("id", id)
    .eq("tenant_id", TENANT_ID)
    .select("*")
    .single();
  if (error) throw error;
  return data as Judge;
}

export async function deleteJudge(id: string): Promise<void> {
  const { error } = await supabase
    .from("judges")
    .delete()
    .eq("id", id)
    .eq("tenant_id", TENANT_ID);
  if (error) throw error;
}

export async function getJudgeTokens(): Promise<JudgeToken[]> {
  const { data, error } = await supabase
    .from("judge_tokens")
    .select("*")
    .eq("tenant_id", TENANT_ID)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data as JudgeToken[]) ?? [];
}

export async function createJudgeToken(params: {
  festival_id: string;
  judge_id: string;
  approval_status?: JudgeApprovalStatus;
  hoursValid?: number;
  device_info?: string;
}): Promise<JudgeToken> {
  const code = `JDG-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.floor(
    100 + Math.random() * 900
  )}`;
  const expiresAt = new Date(
    Date.now() + (params.hoursValid ?? 12) * 3600 * 1000
  ).toISOString();

  const { data, error } = await supabase
    .from("judge_tokens")
    .insert({
      tenant_id: TENANT_ID,
      festival_id: params.festival_id,
      judge_id: params.judge_id,
      token_code: code,
      approval_status: params.approval_status ?? "approved",
      device_info: params.device_info ?? "Admin Issued",
      expires_at: expiresAt,
    })
    .select("*")
    .single();
  if (error) throw error;
  await logSystemEvent("judge_token.created", { judge_id: params.judge_id, code });
  return data as JudgeToken;
}

export async function updateJudgeTokenStatus(
  id: string,
  approval_status: JudgeApprovalStatus
): Promise<JudgeToken> {
  const { data, error } = await supabase
    .from("judge_tokens")
    .update({ approval_status })
    .eq("id", id)
    .eq("tenant_id", TENANT_ID)
    .select("*")
    .single();
  if (error) throw error;
  await logSystemEvent("judge_token.status", { id, approval_status });
  return data as JudgeToken;
}

export async function deleteJudgeToken(id: string): Promise<void> {
  const { error } = await supabase
    .from("judge_tokens")
    .delete()
    .eq("id", id)
    .eq("tenant_id", TENANT_ID);
  if (error) throw error;
}

export async function getScheduleJudgeAssignments(): Promise<
  ScheduleJudgeAssignment[]
> {
  const { data, error } = await supabase
    .from("schedule_judge_assignments")
    .select("*")
    .eq("tenant_id", TENANT_ID);
  if (error) throw error;
  return (data as ScheduleJudgeAssignment[]) ?? [];
}

export async function assignJudgeToSchedule(
  schedule_id: string,
  judge_id: string
): Promise<ScheduleJudgeAssignment> {
  const { data, error } = await supabase
    .from("schedule_judge_assignments")
    .upsert(
      { tenant_id: TENANT_ID, schedule_id, judge_id, is_submitted: false },
      { onConflict: "schedule_id,judge_id" }
    )
    .select("*")
    .single();
  if (error) throw error;
  return data as ScheduleJudgeAssignment;
}

export async function removeScheduleJudgeAssignment(id: string): Promise<void> {
  const { error } = await supabase
    .from("schedule_judge_assignments")
    .delete()
    .eq("id", id)
    .eq("tenant_id", TENANT_ID);
  if (error) throw error;
}

// ============================================================================
// Marks & Results Tabulation / Publishing
// ============================================================================
export async function getMarkEntries(scheduleId?: string): Promise<MarkEntry[]> {
  let req = supabase
    .from("mark_entries")
    .select("*")
    .eq("tenant_id", TENANT_ID);
  if (scheduleId) req = req.eq("schedule_id", scheduleId);
  const { data, error } = await req;
  if (error) throw error;
  return ((data as MarkEntry[]) ?? []).map((m) => ({
    ...m,
    total_marks: Number(m.total_marks),
  }));
}

export async function getAdminResults(): Promise<ResultHeader[]> {
  const { data, error } = await supabase
    .from("results")
    .select("*")
    .eq("tenant_id", TENANT_ID)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data as ResultHeader[]) ?? [];
}

export async function getAdminResultEntries(
  resultId?: string
): Promise<ResultEntry[]> {
  let req = supabase
    .from("result_entries")
    .select("*")
    .eq("tenant_id", TENANT_ID);
  if (resultId) req = req.eq("result_id", resultId);
  const { data, error } = await req;
  if (error) throw error;
  return ((data as ResultEntry[]) ?? []).map((r) => ({
    ...r,
    total_marks: r.total_marks !== null ? Number(r.total_marks) : null,
    points_awarded: Number(r.points_awarded),
  }));
}

export async function upsertResultWithEntries(params: {
  festival_id: string;
  item_id: string;
  schedule_id?: string | null;
  is_published: boolean;
  entries: Array<{
    entry_id?: string | null;
    candidate_id?: string | null;
    team_id: string;
    position: number | null;
    grade: "A+" | "A" | "B" | "C" | "D" | null;
    total_marks: number | null;
    points_awarded: number;
  }>;
}): Promise<ResultHeader> {
  const { data: userData } = await supabase.auth.getUser();
  const { data: header, error: headErr } = await supabase
    .from("results")
    .upsert(
      {
        tenant_id: TENANT_ID,
        festival_id: params.festival_id,
        item_id: params.item_id,
        schedule_id: params.schedule_id ?? null,
        is_published: params.is_published,
        published_at: params.is_published ? new Date().toISOString() : null,
        published_by: params.is_published ? userData.user?.id ?? null : null,
      },
      { onConflict: "festival_id,item_id" }
    )
    .select("*")
    .single();
  if (headErr) throw headErr;

  const resultId = (header as ResultHeader).id;

  const { error: delErr } = await supabase
    .from("result_entries")
    .delete()
    .eq("result_id", resultId)
    .eq("tenant_id", TENANT_ID);
  if (delErr) throw delErr;

  if (params.entries.length > 0) {
    const rows = params.entries.map((e) => ({
      tenant_id: TENANT_ID,
      result_id: resultId,
      entry_id: e.entry_id ?? null,
      candidate_id: e.candidate_id ?? null,
      team_id: e.team_id,
      position: e.position,
      grade: e.grade,
      total_marks: e.total_marks,
      points_awarded: e.points_awarded,
    }));
    const { error: insErr } = await supabase.from("result_entries").insert(rows);
    if (insErr) throw insErr;
  }

  await bumpSnapshotRevision().catch(() => {});
  await logSystemEvent("results.upserted", {
    item_id: params.item_id,
    is_published: params.is_published,
  });

  return header as ResultHeader;
}

export async function updateResultEntry(
  id: string,
  patch: Partial<
    Pick<
      ResultEntry,
      "position" | "grade" | "total_marks" | "points_awarded" | "candidate_id" | "team_id"
    >
  >
): Promise<ResultEntry> {
  const { data, error } = await supabase
    .from("result_entries")
    .update(patch)
    .eq("id", id)
    .eq("tenant_id", TENANT_ID)
    .select("*")
    .single();
  if (error) throw error;
  await bumpSnapshotRevision().catch(() => {});
  const row = data as ResultEntry;
  return {
    ...row,
    total_marks: row.total_marks !== null ? Number(row.total_marks) : null,
    points_awarded: Number(row.points_awarded),
  };
}

export async function setResultPublished(
  resultId: string,
  isPublished: boolean
): Promise<ResultHeader> {
  const { data: userData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("results")
    .update({
      is_published: isPublished,
      published_at: isPublished ? new Date().toISOString() : null,
      published_by: isPublished ? userData.user?.id ?? null : null,
    })
    .eq("id", resultId)
    .eq("tenant_id", TENANT_ID)
    .select("*")
    .single();
  if (error) throw error;
  await bumpSnapshotRevision().catch(() => {});
  await logSystemEvent("results.publish_toggled", {
    result_id: resultId,
    is_published: isPublished,
  });
  return data as ResultHeader;
}

export async function deleteResult(resultId: string): Promise<void> {
  const { error } = await supabase
    .from("results")
    .delete()
    .eq("id", resultId)
    .eq("tenant_id", TENANT_ID);
  if (error) throw error;
  await bumpSnapshotRevision().catch(() => {});
}

export async function tabulateScheduleMarksToResult(params: {
  festival_id: string;
  schedule_id: string;
  item: CompetitionItem;
  publishImmediately?: boolean;
}): Promise<ResultHeader> {
  const [marks, entries, criteria, rules] = await Promise.all([
    getMarkEntries(params.schedule_id),
    getAdminEntries(params.item.id),
    getScoringCriteria(params.item.id),
    getScoringRules(),
  ]);

  if (marks.length === 0) {
    throw new Error("No judge marks recorded yet for this schedule.");
  }

  const maxTotal =
    criteria.length > 0
      ? criteria.reduce((sum, c) => sum + Number(c.max_marks), 0)
      : 100;

  const rule =
    rules.find((r) => r.is_group_rule === params.item.is_group) ?? rules[0];

  const byEntry = new Map<string, number[]>();
  marks.forEach((m) => {
    const arr = byEntry.get(m.entry_id) ?? [];
    arr.push(Number(m.total_marks));
    byEntry.set(m.entry_id, arr);
  });

  const entryMap = new Map(entries.map((e) => [e.id, e]));

  const ranked = Array.from(byEntry.entries())
    .map(([entryId, scores]) => {
      const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
      return {
        entryId,
        entry: entryMap.get(entryId),
        avgMarks: Number(avg.toFixed(2)),
      };
    })
    .filter((r) => r.entry)
    .sort((a, b) => b.avgMarks - a.avgMarks);

  const computedEntries = ranked.slice(0, 3).map((r, idx) => {
    const pos = idx + 1;
    const pct = maxTotal > 0 ? (r.avgMarks / maxTotal) * 100 : 0;
    const sortedThresholds = [...(rule?.grade_thresholds_json ?? [])].sort(
      (a, b) => b.min_percent - a.min_percent
    );
    const matchedGrade = sortedThresholds.find((t) => pct >= t.min_percent);
    const grade = matchedGrade?.grade ?? (pct >= 40 ? "C" : "D");
    const gradePts = Number(matchedGrade?.points ?? 0);
    const posPts = Number(rule?.position_points_json?.[String(pos)] ?? 0);
    const isBoosted = (rule?.boost_item_ids ?? []).includes(params.item.id);
    const multiplier = isBoosted ? Number(rule?.boost_multiplier ?? 1.5) : 1;

    return {
      entry_id: r.entryId,
      candidate_id: r.entry!.candidate_id,
      team_id: r.entry!.team_id,
      position: pos,
      grade: grade as "A+" | "A" | "B" | "C" | "D",
      total_marks: r.avgMarks,
      points_awarded: Number(((posPts + gradePts) * multiplier).toFixed(2)),
    };
  });

  return upsertResultWithEntries({
    festival_id: params.festival_id,
    item_id: params.item.id,
    schedule_id: params.schedule_id,
    is_published: Boolean(params.publishImmediately),
    entries: computedEntries,
  });
}

// ============================================================================
// Gallery (Supabase Storage 'gallery' bucket) & Notifications
// ============================================================================
export async function getAdminGallery(): Promise<GalleryItem[]> {
  const { data, error } = await supabase
    .from("gallery")
    .select("*")
    .eq("tenant_id", TENANT_ID)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data as GalleryItem[]) ?? [];
}

export async function uploadGalleryImage(params: {
  festival_id: string;
  file: Blob;
  fileName: string;
  contentType?: string;
  title: string;
  title_ml?: string;
  day_label?: string;
  is_public?: boolean;
}): Promise<GalleryItem> {
  const ext = params.fileName.split(".").pop()?.toLowerCase() || "jpg";
  const safeSlug = params.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const objectKey = `${TENANT_ID}/${Date.now()}-${safeSlug || "photo"}.${ext}`;

  const { error: uploadErr } = await supabase.storage
    .from("gallery")
    .upload(objectKey, params.file, {
      contentType: params.contentType || "image/jpeg",
      upsert: false,
    });
  if (uploadErr) throw uploadErr;

  const { data: urlData } = supabase.storage
    .from("gallery")
    .getPublicUrl(objectKey);

  const { data, error } = await supabase
    .from("gallery")
    .insert({
      tenant_id: TENANT_ID,
      festival_id: params.festival_id,
      day_label: params.day_label?.trim() || "Day 1",
      title: params.title.trim(),
      title_ml: params.title_ml?.trim() || null,
      object_key: objectKey,
      public_url: urlData.publicUrl,
      fingerprint_hash: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      is_public: params.is_public ?? true,
    })
    .select("*")
    .single();
  if (error) throw error;
  await logSystemEvent("gallery.uploaded", { objectKey, title: params.title });
  return data as GalleryItem;
}

export async function createGalleryLinkItem(params: {
  festival_id: string;
  public_url: string;
  title: string;
  title_ml?: string;
  day_label?: string;
  is_public?: boolean;
}): Promise<GalleryItem> {
  const { data, error } = await supabase
    .from("gallery")
    .insert({
      tenant_id: TENANT_ID,
      festival_id: params.festival_id,
      day_label: params.day_label?.trim() || "Day 1",
      title: params.title.trim(),
      title_ml: params.title_ml?.trim() || null,
      object_key: `external/${Date.now()}`,
      public_url: params.public_url.trim(),
      fingerprint_hash: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      is_public: params.is_public ?? true,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as GalleryItem;
}

export async function updateGalleryItem(
  id: string,
  patch: Partial<Pick<GalleryItem, "is_public" | "title" | "title_ml" | "day_label">>
): Promise<GalleryItem> {
  const { data, error } = await supabase
    .from("gallery")
    .update(patch)
    .eq("id", id)
    .eq("tenant_id", TENANT_ID)
    .select("*")
    .single();
  if (error) throw error;
  return data as GalleryItem;
}

export async function deleteGalleryItem(item: GalleryItem): Promise<void> {
  if (item.object_key && !item.object_key.startsWith("external/") && !item.object_key.startsWith("demo/")) {
    await supabase.storage.from("gallery").remove([item.object_key]).catch(() => {});
  }
  const { error } = await supabase
    .from("gallery")
    .delete()
    .eq("id", item.id)
    .eq("tenant_id", TENANT_ID);
  if (error) throw error;
}

export async function getAdminNotifications(): Promise<NotificationItem[]> {
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("tenant_id", TENANT_ID)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data as NotificationItem[]) ?? [];
}

export async function createNotification(
  payload: Omit<NotificationItem, "id" | "tenant_id" | "created_at">
): Promise<NotificationItem> {
  const { data, error } = await supabase
    .from("notifications")
    .insert({ ...payload, tenant_id: TENANT_ID })
    .select("*")
    .single();
  if (error) throw error;
  return data as NotificationItem;
}

export async function deleteNotification(id: string): Promise<void> {
  const { error } = await supabase
    .from("notifications")
    .delete()
    .eq("id", id)
    .eq("tenant_id", TENANT_ID);
  if (error) throw error;
}

// ============================================================================
// Users, Roles & System Events
// ============================================================================
export async function getTenantProfiles(): Promise<Profile[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("tenant_id", TENANT_ID)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data as Profile[]) ?? [];
}

export async function updateProfileAdmin(
  id: string,
  patch: Partial<Pick<Profile, "role_key" | "is_active" | "full_name" | "team_id">>
): Promise<Profile> {
  const { data, error } = await supabase
    .from("profiles")
    .update(patch)
    .eq("id", id)
    .eq("tenant_id", TENANT_ID)
    .select("*")
    .single();
  if (error) throw error;
  await logSystemEvent("profile.updated", { id, ...patch });
  return data as Profile;
}

export async function adminCreatePortalUser(params: {
  email: string;
  password: string;
  full_name: string;
  role_key:
    | "super_admin"
    | "festival_admin"
    | "team_leader"
    | "judge"
    | "candidate"
    | "stage_manager"
    | "announcer";
  team_id?: string | null;
}): Promise<Profile> {
  const { data, error } = await supabase.rpc("admin_create_portal_user", {
    p_tenant_id: TENANT_ID,
    p_email: params.email.trim().toLowerCase(),
    p_password: params.password,
    p_full_name: params.full_name.trim(),
    p_role_key: params.role_key,
    p_team_id: params.team_id || null,
  });
  if (error) throw error;
  await logSystemEvent("profile.created_by_admin", {
    email: params.email.trim().toLowerCase(),
    role_key: params.role_key,
  });
  return data as Profile;
}

export async function adminUpdatePortalUser(params: {
  user_id: string;
  full_name: string;
  email?: string | null;
  role_key?: RoleKey | null;
  team_id?: string | null;
  is_active?: boolean;
  new_password?: string | null;
}): Promise<Profile> {
  const { data, error } = await supabase.rpc("admin_update_portal_user", {
    p_tenant_id: TENANT_ID,
    p_user_id: params.user_id,
    p_full_name: params.full_name.trim(),
    p_email: params.email?.trim().toLowerCase() || null,
    p_role_key: params.role_key || null,
    p_team_id: params.team_id || null,
    p_is_active: params.is_active ?? true,
    p_new_password: params.new_password?.trim() || null,
  });
  if (error) throw error;
  await logSystemEvent("profile.updated_by_admin", {
    user_id: params.user_id,
    full_name: params.full_name.trim(),
    role_key: params.role_key ?? undefined,
  });
  return data as Profile;
}

export async function getRolesLookup(): Promise<
  Array<{ key: RoleKey; label: string; description: string | null }>
> {
  const { data, error } = await supabase.from("roles").select("*");
  if (error) throw error;
  return (
    (data as Array<{ key: RoleKey; label: string; description: string | null }>) ??
    []
  );
}

export async function getSystemEvents(): Promise<SystemEvent[]> {
  const { data, error } = await supabase
    .from("system_events")
    .select("*")
    .eq("tenant_id", TENANT_ID)
    .order("created_at", { ascending: false })
    .limit(80);
  if (error) throw error;
  return (data as SystemEvent[]) ?? [];
}

// ============================================================================
// Grace Marks & Chest Number Auto-Assignment
// ============================================================================
export async function getGraceMarks(): Promise<GraceMark[]> {
  const { data, error } = await supabase
    .from("grace_marks")
    .select("*")
    .eq("tenant_id", TENANT_ID)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return ((data as GraceMark[]) ?? []).map((g) => ({
    ...g,
    points: Number(g.points),
  }));
}

export async function createGraceMark(params: {
  festival_id: string;
  team_id: string;
  candidate_id?: string | null;
  reason: string;
  points: number;
}): Promise<GraceMark> {
  const { data: userData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("grace_marks")
    .insert({
      tenant_id: TENANT_ID,
      festival_id: params.festival_id,
      team_id: params.team_id,
      candidate_id: params.candidate_id ?? null,
      reason: params.reason.trim(),
      points: params.points,
      status: "draft",
      created_by: userData.user?.id ?? null,
    })
    .select("*")
    .single();
  if (error) throw error;
  return { ...(data as GraceMark), points: Number((data as GraceMark).points) };
}

export async function deleteGraceMark(id: string): Promise<void> {
  const { error } = await supabase
    .from("grace_marks")
    .delete()
    .eq("id", id)
    .eq("tenant_id", TENANT_ID);
  if (error) throw error;
  await bumpSnapshotRevision().catch(() => {});
}

export async function submitAllGraceMarks(festivalId: string): Promise<number> {
  const { data, error } = await supabase.rpc("submit_all_grace_marks", {
    p_tenant_id: TENANT_ID,
    p_festival_id: festivalId,
  });
  if (error) throw error;
  await logSystemEvent("grace_marks.all_submitted", { count: Number(data ?? 0) });
  return Number(data ?? 0);
}

export async function autoAssignChestNumbers(params: {
  candidates: Candidate[];
  categories: Category[];
  teams: Team[];
  mode: "sequential" | "grouped";
  startNumber?: number;
}): Promise<number> {
  const start = params.startNumber ?? 101;
  const catOrder = new Map(params.categories.map((c, idx) => [c.id, c.sort_order ?? idx]));
  const teamCode = new Map(params.teams.map((t) => [t.id, t.code]));

  const ordered = [...params.candidates].sort((a, b) => {
    if (params.mode === "grouped") {
      const catDiff = (catOrder.get(a.category_id) ?? 99) - (catOrder.get(b.category_id) ?? 99);
      if (catDiff !== 0) return catDiff;
      const tA = teamCode.get(a.team_id) ?? "";
      const tB = teamCode.get(b.team_id) ?? "";
      if (tA !== tB) return tA.localeCompare(tB);
    }
    return a.full_name.localeCompare(b.full_name);
  });

  // First pass: assign temporary unique chest numbers so unique constraint (festival_id, chest_number) never collides
  const stamp = Date.now().toString().slice(-4);
  for (let i = 0; i < ordered.length; i += 1) {
    const tmpChest = `TMP-${stamp}-${i + 1}`;
    const { error } = await supabase
      .from("candidates")
      .update({ chest_number: tmpChest })
      .eq("id", ordered[i].id)
      .eq("tenant_id", TENANT_ID);
    if (error) throw error;
  }

  for (let i = 0; i < ordered.length; i += 1) {
    const chest = String(start + i);
    const slug = buildCandidateSlug(ordered[i].full_name, chest);
    const { error } = await supabase
      .from("candidates")
      .update({ chest_number: chest, slug })
      .eq("id", ordered[i].id)
      .eq("tenant_id", TENANT_ID);
    if (error) throw error;
  }

  await logSystemEvent("candidates.chest_numbers_assigned", {
    mode: params.mode,
    count: ordered.length,
    start,
  });
  return ordered.length;
}
