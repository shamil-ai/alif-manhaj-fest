import { FESTIVAL_CONFIG } from "@/config/festival";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import {
  Category,
  CompetitionItem,
  Festival,
  GalleryItem,
  NotificationItem,
  PublicCandidateDetail,
  PublicCandidateSearchRow,
  PublicLeaderboardRow,
  PublicResultRow,
  PublicScheduleRow,
  Stage,
  Team,
  Tenant,
} from "@/types/database";

const TENANT_ID = FESTIVAL_CONFIG.defaultTenantId;
const SNAPSHOT_STORAGE_KEY = "fest_public_snapshot_v1";

export interface PublicSnapshotPayload {
  tenant_id: string;
  revision: string;
  features: Record<string, boolean>;
  branding: Record<string, string>;
  festival: Festival;
  leaderboard: PublicLeaderboardRow[];
  results: PublicResultRow[];
  schedules: PublicScheduleRow[];
}

export interface PublicHomeStats {
  stagesCount: number;
  itemsCount: number;
  teamsCount: number;
  candidatesCount: number;
  publishedResultsCount: number;
}

function ensureSupabase(): void {
  if (!isSupabaseConfigured) {
    throw new Error(
      "Supabase environment variables are not configured. Check .env."
    );
  }
}

export async function getPublicSnapshot(): Promise<PublicSnapshotPayload | null> {
  ensureSupabase();
  const { data, error } = await supabase.rpc("get_public_snapshot", {
    p_tenant_id: TENANT_ID,
  });
  if (error) throw error;
  if (!data) return null;
  const raw = data as PublicSnapshotPayload;
  return {
    ...raw,
    leaderboard: (raw.leaderboard ?? []).map((row) => ({
      ...row,
      total_points: Number(row.total_points ?? 0),
      first_count: Number(row.first_count ?? 0),
      second_count: Number(row.second_count ?? 0),
      third_count: Number(row.third_count ?? 0),
    })),
    results: (raw.results ?? []).map((row) => ({
      ...row,
      points_awarded: Number(row.points_awarded ?? 0),
      total_marks: row.total_marks !== null ? Number(row.total_marks) : null,
    })),
    schedules: raw.schedules ?? [],
  };
}

export async function getPublicHomeStats(): Promise<PublicHomeStats> {
  ensureSupabase();
  const [stagesRes, itemsRes, teamsRes, candsRes, resultsRes] = await Promise.all([
    supabase
      .from("stages")
      .select("id", { count: "exact", head: true })
      .eq("tenant_id", TENANT_ID),
    supabase
      .from("items")
      .select("id", { count: "exact", head: true })
      .eq("tenant_id", TENANT_ID),
    supabase
      .from("teams")
      .select("id", { count: "exact", head: true })
      .eq("tenant_id", TENANT_ID),
    supabase
      .from("vw_public_participants")
      .select("id", { count: "exact", head: true })
      .eq("tenant_id", TENANT_ID),
    supabase
      .from("results")
      .select("id", { count: "exact", head: true })
      .eq("tenant_id", TENANT_ID)
      .eq("is_published", true),
  ]);
  return {
    stagesCount: stagesRes.count ?? 0,
    itemsCount: itemsRes.count ?? 0,
    teamsCount: teamsRes.count ?? 0,
    candidatesCount: candsRes.count ?? 0,
    publishedResultsCount: resultsRes.count ?? 0,
  };
}

export async function getPublicParticipants(): Promise<PublicCandidateSearchRow[]> {
  ensureSupabase();
  const { data, error } = await supabase
    .from("vw_public_participants")
    .select(
      "id,chest_number,slug,full_name,full_name_ml,full_name_ar,team_name,team_code,team_color,category_name,category_name_ml"
    )
    .eq("tenant_id", TENANT_ID)
    .order("chest_number", { ascending: true });
  if (error) throw error;
  return (data as PublicCandidateSearchRow[]) ?? [];
}

export async function getTenant(): Promise<Tenant | null> {
  ensureSupabase();
  const { data, error } = await supabase
    .from("tenants")
    .select(
      "id,slug,name,domain,modules_json,branding_json,snapshot_revision,is_active,created_at"
    )
    .eq("id", TENANT_ID)
    .maybeSingle();
  if (error) throw error;
  return (data as Tenant | null) ?? null;
}

export async function getActiveFestival(): Promise<Festival | null> {
  ensureSupabase();
  const { data, error } = await supabase
    .from("festivals")
    .select(
      "id,tenant_id,name,name_ml,year,tagline,tagline_ml,start_at,end_at,venue_address,contact_json,is_active"
    )
    .eq("tenant_id", TENANT_ID)
    .eq("is_active", true)
    .order("start_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return (data as Festival | null) ?? null;
}

export async function hasTenantAdmin(): Promise<boolean> {
  ensureSupabase();
  const { data, error } = await supabase.rpc("has_tenant_admin", {
    p_tenant_id: TENANT_ID,
  });
  if (error) throw error;
  return Boolean(data);
}

export async function getCategories(): Promise<Category[]> {
  ensureSupabase();
  const { data, error } = await supabase
    .from("categories")
    .select("id,tenant_id,festival_id,name,name_ml,name_ar,code,sort_order")
    .eq("tenant_id", TENANT_ID)
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return (data as Category[]) ?? [];
}

export async function getTeams(): Promise<Team[]> {
  ensureSupabase();
  const { data, error } = await supabase
    .from("teams")
    .select("id,tenant_id,festival_id,name,name_ml,code,color_hex,logo_url")
    .eq("tenant_id", TENANT_ID)
    .order("name", { ascending: true });
  if (error) throw error;
  return (data as Team[]) ?? [];
}

export async function getStages(): Promise<Stage[]> {
  ensureSupabase();
  const { data, error } = await supabase
    .from("stages")
    .select("id,tenant_id,festival_id,name,name_ml,location,capacity")
    .eq("tenant_id", TENANT_ID)
    .order("name", { ascending: true });
  if (error) throw error;
  return (data as Stage[]) ?? [];
}

export async function getItems(filters?: {
  categoryId?: string;
  itemType?: "stage" | "off_stage";
}): Promise<CompetitionItem[]> {
  ensureSupabase();
  let req = supabase
    .from("items")
    .select(
      "id,tenant_id,festival_id,category_id,name,name_ml,name_ar,item_type,is_group,max_participants,code"
    )
    .eq("tenant_id", TENANT_ID)
    .order("code", { ascending: true });

  if (filters?.categoryId) {
    req = req.eq("category_id", filters.categoryId);
  }
  if (filters?.itemType) {
    req = req.eq("item_type", filters.itemType);
  }

  const { data, error } = await req;
  if (error) throw error;
  return (data as CompetitionItem[]) ?? [];
}

export async function getLeaderboard(): Promise<PublicLeaderboardRow[]> {
  ensureSupabase();
  const { data, error } = await supabase.rpc("get_public_leaderboard", {
    p_tenant_id: TENANT_ID,
    p_festival_id: null,
  });
  if (error) throw error;
  return ((data as PublicLeaderboardRow[]) ?? []).map((row) => ({
    ...row,
    total_points: Number(row.total_points ?? 0),
    first_count: Number(row.first_count ?? 0),
    second_count: Number(row.second_count ?? 0),
    third_count: Number(row.third_count ?? 0),
  }));
}

export async function getResults(filters?: {
  categoryId?: string;
  itemId?: string;
  query?: string;
}): Promise<PublicResultRow[]> {
  ensureSupabase();
  let rawRows: PublicResultRow[] = [];

  const { data, error } = await supabase.rpc("get_public_published_results", {
    p_tenant_id: TENANT_ID,
    p_festival_id: null,
    p_category_id: filters?.categoryId || null,
    p_item_id: filters?.itemId || null,
  });

  if (error) {
    // Fallback to direct view query in case RPC signature or overload mismatches
    let fallbackReq = supabase
      .from("vw_public_results")
      .select(
        "tenant_id,festival_id,result_id,item_id,item_name,item_name_ml,item_type,category_id,category_name,category_name_ml,published_at,candidate_id,candidate_name,candidate_name_ml,chest_number,team_id,team_name,team_code,team_color,position,grade,total_marks,points_awarded"
      )
      .eq("tenant_id", TENANT_ID)
      .order("published_at", { ascending: false });

    if (filters?.categoryId) {
      fallbackReq = fallbackReq.eq("category_id", filters.categoryId);
    }
    if (filters?.itemId) {
      fallbackReq = fallbackReq.eq("item_id", filters.itemId);
    }
    const { data: viewData, error: viewErr } = await fallbackReq;
    if (viewErr) throw error;
    rawRows = (viewData as PublicResultRow[]) ?? [];
  } else {
    rawRows = (data as PublicResultRow[]) ?? [];
  }

  const rows = rawRows.map((row) => ({
    ...row,
    points_awarded: Number(row.points_awarded ?? 0),
    total_marks: row.total_marks !== null ? Number(row.total_marks) : null,
  }));

  const q = filters?.query?.trim().toLowerCase() ?? "";
  if (!q) return rows;

  return rows.filter((row) => {
    const haystack = `${row.candidate_name} ${row.candidate_name_ml ?? ""} ${
      row.chest_number ?? ""
    } ${row.team_name} ${row.item_name}`.toLowerCase();
    return haystack.includes(q);
  });
}

export async function getSchedule(filters?: {
  dayLabel?: string;
  stageId?: string;
}): Promise<PublicScheduleRow[]> {
  ensureSupabase();
  const { data, error } = await supabase.rpc("get_public_schedules_scoped", {
    p_tenant_id: TENANT_ID,
    p_festival_id: null,
    p_day_label: filters?.dayLabel || null,
    p_stage_id: filters?.stageId || null,
  });
  if (error) throw error;
  return (data as PublicScheduleRow[]) ?? [];
}

export async function getGallery(filters?: {
  dayLabel?: string;
  limit?: number;
  offset?: number;
}): Promise<GalleryItem[]> {
  ensureSupabase();
  let req = supabase
    .from("gallery")
    .select(
      "id,tenant_id,festival_id,schedule_id,day_label,title,title_ml,object_key,public_url,thumbnail_url,fingerprint_hash,is_public,created_at"
    )
    .eq("tenant_id", TENANT_ID)
    .eq("is_public", true)
    .order("created_at", { ascending: false });

  if (filters?.dayLabel) {
    req = req.eq("day_label", filters.dayLabel);
  }
  if (typeof filters?.limit === "number") {
    const start = filters.offset ?? 0;
    req = req.range(start, start + filters.limit - 1);
  }

  const { data, error } = await req;
  if (error) throw error;
  return (data as GalleryItem[]) ?? [];
}

export async function searchCandidates(
  query: string
): Promise<PublicCandidateSearchRow[]> {
  ensureSupabase();
  const { data, error } = await supabase.rpc("search_public_candidate_profiles", {
    p_tenant_id: TENANT_ID,
    p_query: query.trim(),
  });
  if (error) throw error;
  return (data as PublicCandidateSearchRow[]) ?? [];
}

export async function getCandidateProfile(
  slug: string
): Promise<PublicCandidateDetail | null> {
  ensureSupabase();
  const { data, error } = await supabase.rpc("get_public_candidate_profile", {
    p_tenant_id: TENANT_ID,
    p_slug: slug,
  });
  if (error) throw error;
  return (data as PublicCandidateDetail | null) ?? null;
}

export async function getCandidateResults(
  candidateId: string
): Promise<PublicResultRow[]> {
  ensureSupabase();
  const { data, error } = await supabase
    .from("vw_public_results")
    .select(
      "tenant_id,festival_id,result_id,item_id,item_name,item_name_ml,item_type,category_id,category_name,category_name_ml,published_at,candidate_id,candidate_name,candidate_name_ml,chest_number,team_id,team_name,team_code,team_color,position,grade,total_marks,points_awarded"
    )
    .eq("tenant_id", TENANT_ID)
    .eq("candidate_id", candidateId)
    .order("published_at", { ascending: false });
  if (error) throw error;
  return (data as PublicResultRow[]) ?? [];
}

export async function getPublicNotifications(): Promise<NotificationItem[]> {
  ensureSupabase();
  const { data, error } = await supabase
    .from("notifications")
    .select(
      "id,tenant_id,festival_id,target_role,candidate_slug,title,body,priority,created_at"
    )
    .eq("tenant_id", TENANT_ID)
    .eq("target_role", "all")
    .order("created_at", { ascending: false })
    .limit(5);
  if (error) throw error;
  return (data as NotificationItem[]) ?? [];
}

export function cachePublicSnapshotLocally(payload: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      SNAPSHOT_STORAGE_KEY,
      JSON.stringify({ ts: Date.now(), payload })
    );
  } catch {
    // Ignore storage quota issues
  }
}

export function readCachedPublicSnapshot(): PublicSnapshotPayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SNAPSHOT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      ts?: number;
      payload?: PublicSnapshotPayload;
    };
    if (!parsed?.payload || !parsed.payload.festival) return null;
    // Ignore stale local cache older than 24h
    if (parsed.ts && Date.now() - parsed.ts > 24 * 60 * 60 * 1000) return null;
    return parsed.payload;
  } catch {
    return null;
  }
}
