/**
 * ============================================================================
 * ALIF 2K26 — Shared Supabase Client & API Helper Library (Pure ES6)
 * ============================================================================
 * Requires the official Supabase JS v2 CDN in the HTML <head>:
 *   <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
 */

(function (global) {
  "use strict";

  // --------------------------------------------------------------------------
  // 1. Festival & Supabase Configuration
  // --------------------------------------------------------------------------
  const SUPABASE_URL = "https://xlqysqfwixlgfsoedukt.supabase.co";
  const SUPABASE_ANON_KEY =
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhscXlzcWZ3aXhsZ2Zzb2VkdWt0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxMTg3OTcsImV4cCI6MjExMTY5NDc5N30.hrSsOJir_J_c4XzQMLPj2jrHlECXTq3Ea7KA5FaYBAk";

  const TENANT_ID = "00000000-0000-4000-8000-000000000001";
  const DEFAULT_FESTIVAL_ID = "00000000-0000-4000-8000-000000000010";

  const FESTIVAL_CONFIG = {
    tenantSlug: "alif-2k26",
    defaultTenantId: TENANT_ID,
    defaultFestivalId: DEFAULT_FESTIVAL_ID,
    institution: {
      name: "Al Manhajul Hidaya Da'wa Campus",
      nameArabic: "جامعة المنهج الهداية الدعوية",
      shortName: "Al Manhajul Hidaya",
    },
    festival: {
      name: "Alif",
      edition: "2k26",
      fullTitle: "Alif 2k26",
      tagline: "Manhaj Art Fiesta",
      description:
        "Manhaj Art Fiesta — the annual arts and literary confluence of Al Manhajul Hidaya Da'wa Campus, celebrating eloquence, calligraphy, creative arts, and stage excellence.",
      startDateIso: "2026-12-20T09:00:00+05:30",
      endDateIso: "2026-12-21T21:00:00+05:30",
      stats: { days: 2, stages: 1, programs: 70, teams: 4 },
    },
    contact: {
      address:
        "Al Manhajul Hidaya, Nediyiruppu, Malappuram DT, Kerala, India – 673638",
      phone: "+91 9895580156",
      email: "manhajulhidayacm@gmail.com",
      mapsUrl:
        "https://maps.google.com/?q=Al+Manhajul+Hidaya+Nediyiruppu+Malappuram+Kerala+673638",
      whatsapp: "https://wa.me/919895580156",
    },
  };

  if (!global.supabase || typeof global.supabase.createClient !== "function") {
    console.error(
      "[Alif] Supabase CDN script is missing. Include @supabase/supabase-js@2 before supabase-client.js."
    );
  }

  // Initialize the shared Supabase client with localStorage session persistence
  const supabase = global.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
      flowType: "implicit",
    },
  });

  // --------------------------------------------------------------------------
  // 2. Utility Helpers
  // --------------------------------------------------------------------------
  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function buildCandidateSlug(fullName, chestNumber) {
    const base = String(fullName || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    return `${base || "candidate"}-${String(chestNumber || "").trim().toLowerCase()}`;
  }

  function formatTimeRange(startIso, endIso) {
    const s = new Date(startIso);
    const e = new Date(endIso);
    if (Number.isNaN(s.getTime())) return "TBA";
    const datePart = s.toLocaleDateString([], { month: "short", day: "numeric" });
    const t1 = s.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const t2 = Number.isNaN(e.getTime())
      ? ""
      : " – " + e.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    return `${datePart} • ${t1}${t2}`;
  }

  function downloadCsvFile(filename, headers, rows) {
    const escapeCell = (val) => {
      const s = String(val ?? "");
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [headers.map(escapeCell).join(",")];
    rows.forEach((r) => lines.push(r.map(escapeCell).join(",")));
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function extractFirstUrl(text) {
    const m = String(text || "").match(/https?:\/\/[^\s)]+/i);
    return m ? m[0] : null;
  }

  function isAdminRole(role) {
    return role === "super_admin" || role === "festival_admin";
  }

  function isSuperAdminRole(role) {
    return role === "super_admin";
  }

  function isStageOpsRole(role) {
    return isAdminRole(role) || role === "stage_manager" || role === "announcer";
  }

  function routeForRole(role) {
    if (isStageOpsRole(role)) return "admin.html";
    if (role === "team_leader") return "team.html";
    if (role === "judge") return "judge.html";
    return "candidate.html";
  }

  // --------------------------------------------------------------------------
  // 3. Public Data API (Reads)
  // --------------------------------------------------------------------------
  async function getPublicSnapshot() {
    const { data, error } = await supabase.rpc("get_public_snapshot", {
      p_tenant_id: TENANT_ID,
    });
    if (error) throw error;
    if (!data) return null;
    return {
      ...data,
      leaderboard: (data.leaderboard || []).map((row) => ({
        ...row,
        total_points: Number(row.total_points || 0),
        first_count: Number(row.first_count || 0),
        second_count: Number(row.second_count || 0),
        third_count: Number(row.third_count || 0),
      })),
      results: (data.results || []).map((row) => ({
        ...row,
        points_awarded: Number(row.points_awarded || 0),
        total_marks: row.total_marks !== null ? Number(row.total_marks) : null,
      })),
      schedules: data.schedules || [],
    };
  }

  async function getPublicHomeStats() {
    const [stagesRes, itemsRes, teamsRes, candsRes, resultsRes] = await Promise.all([
      supabase.from("stages").select("id", { count: "exact", head: true }).eq("tenant_id", TENANT_ID),
      supabase.from("items").select("id", { count: "exact", head: true }).eq("tenant_id", TENANT_ID),
      supabase.from("teams").select("id", { count: "exact", head: true }).eq("tenant_id", TENANT_ID),
      supabase.from("vw_public_participants").select("id", { count: "exact", head: true }).eq("tenant_id", TENANT_ID),
      supabase.from("results").select("id", { count: "exact", head: true }).eq("tenant_id", TENANT_ID).eq("is_published", true),
    ]);
    return {
      stagesCount: stagesRes.count || 0,
      itemsCount: itemsRes.count || 0,
      teamsCount: teamsRes.count || 0,
      candidatesCount: candsRes.count || 0,
      publishedResultsCount: resultsRes.count || 0,
    };
  }

  async function getActiveFestival() {
    const { data, error } = await supabase
      .from("festivals")
      .select("id,tenant_id,name,name_ml,year,tagline,tagline_ml,start_at,end_at,venue_address,contact_json,is_active")
      .eq("tenant_id", TENANT_ID)
      .eq("is_active", true)
      .order("start_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    return data || null;
  }

  async function getTenant() {
    const { data, error } = await supabase
      .from("tenants")
      .select("id,slug,name,domain,modules_json,branding_json,snapshot_revision,is_active,created_at")
      .eq("id", TENANT_ID)
      .maybeSingle();
    if (error) throw error;
    return data || null;
  }

  async function hasTenantAdmin() {
    const { data, error } = await supabase.rpc("has_tenant_admin", {
      p_tenant_id: TENANT_ID,
    });
    if (error) throw error;
    return Boolean(data);
  }

  async function getCategories() {
    const { data, error } = await supabase
      .from("categories")
      .select("id,tenant_id,festival_id,name,name_ml,name_ar,code,sort_order")
      .eq("tenant_id", TENANT_ID)
      .order("sort_order", { ascending: true });
    if (error) throw error;
    return data || [];
  }

  async function getTeams() {
    const { data, error } = await supabase
      .from("teams")
      .select("id,tenant_id,festival_id,name,name_ml,code,color_hex,logo_url")
      .eq("tenant_id", TENANT_ID)
      .order("name", { ascending: true });
    if (error) throw error;
    return data || [];
  }

  async function getStages() {
    const { data, error } = await supabase
      .from("stages")
      .select("id,tenant_id,festival_id,name,name_ml,location,capacity")
      .eq("tenant_id", TENANT_ID)
      .order("name", { ascending: true });
    if (error) throw error;
    return data || [];
  }

  async function getItems(filters) {
    let req = supabase
      .from("items")
      .select("id,tenant_id,festival_id,category_id,name,name_ml,name_ar,item_type,is_group,max_participants,code")
      .eq("tenant_id", TENANT_ID)
      .order("code", { ascending: true });
    if (filters?.categoryId) req = req.eq("category_id", filters.categoryId);
    if (filters?.itemType) req = req.eq("item_type", filters.itemType);
    const { data, error } = await req;
    if (error) throw error;
    return data || [];
  }

  async function getLeaderboard() {
    const { data, error } = await supabase.rpc("get_public_leaderboard", {
      p_tenant_id: TENANT_ID,
      p_festival_id: null,
    });
    if (error) throw error;
    return (data || []).map((row) => ({
      ...row,
      total_points: Number(row.total_points || 0),
      first_count: Number(row.first_count || 0),
      second_count: Number(row.second_count || 0),
      third_count: Number(row.third_count || 0),
    }));
  }

  async function getResults(filters) {
    let rawRows = [];
    const { data, error } = await supabase.rpc("get_public_published_results", {
      p_tenant_id: TENANT_ID,
      p_festival_id: null,
      p_category_id: filters?.categoryId || null,
      p_item_id: filters?.itemId || null,
    });
    if (error) {
      let fb = supabase
        .from("vw_public_results")
        .select("*")
        .eq("tenant_id", TENANT_ID)
        .order("published_at", { ascending: false });
      if (filters?.categoryId) fb = fb.eq("category_id", filters.categoryId);
      if (filters?.itemId) fb = fb.eq("item_id", filters.itemId);
      const { data: vData, error: vErr } = await fb;
      if (vErr) throw error;
      rawRows = vData || [];
    } else {
      rawRows = data || [];
    }
    return rawRows.map((row) => ({
      ...row,
      points_awarded: Number(row.points_awarded || 0),
      total_marks: row.total_marks !== null ? Number(row.total_marks) : null,
    }));
  }

  async function getSchedule(filters) {
    const { data, error } = await supabase.rpc("get_public_schedules_scoped", {
      p_tenant_id: TENANT_ID,
      p_festival_id: null,
      p_day_label: filters?.dayLabel || null,
      p_stage_id: filters?.stageId || null,
    });
    if (error) throw error;
    return data || [];
  }

  async function getGallery(filters) {
    let req = supabase
      .from("gallery")
      .select("id,tenant_id,festival_id,schedule_id,day_label,title,title_ml,object_key,public_url,thumbnail_url,fingerprint_hash,is_public,created_at")
      .eq("tenant_id", TENANT_ID)
      .eq("is_public", true)
      .order("created_at", { ascending: false });
    if (filters?.dayLabel) req = req.eq("day_label", filters.dayLabel);
    if (typeof filters?.limit === "number") {
      const start = filters.offset || 0;
      req = req.range(start, start + filters.limit - 1);
    }
    const { data, error } = await req;
    if (error) throw error;
    return data || [];
  }

  async function getPublicParticipants() {
    const { data, error } = await supabase
      .from("vw_public_participants")
      .select("id,chest_number,slug,full_name,full_name_ml,full_name_ar,team_name,team_code,team_color,category_name,category_name_ml")
      .eq("tenant_id", TENANT_ID)
      .order("chest_number", { ascending: true });
    if (error) throw error;
    return data || [];
  }

  async function searchCandidates(query) {
    const { data, error } = await supabase.rpc("search_public_candidate_profiles", {
      p_tenant_id: TENANT_ID,
      p_query: String(query || "").trim(),
    });
    if (error) throw error;
    return data || [];
  }

  async function getCandidateProfile(slug) {
    const { data, error } = await supabase.rpc("get_public_candidate_profile", {
      p_tenant_id: TENANT_ID,
      p_slug: slug,
    });
    if (error) throw error;
    return data || null;
  }

  async function getPublicNotifications() {
    const { data, error } = await supabase
      .from("notifications")
      .select("id,tenant_id,festival_id,target_role,candidate_slug,title,body,priority,created_at")
      .eq("tenant_id", TENANT_ID)
      .eq("target_role", "all")
      .order("created_at", { ascending: false })
      .limit(10);
    if (error) throw error;
    return data || [];
  }

  async function getPublicSitePage(slug = "home") {
    const { data, error } = await supabase.rpc("get_public_site_page", {
      p_tenant_id: TENANT_ID,
      p_slug: slug,
    });
    if (error) return null;
    return data || null;
  }

  // --------------------------------------------------------------------------
  // 4. Authentication & Profile Helpers
  // --------------------------------------------------------------------------
  async function fetchProfileAndTeam(userId, fallbackName) {
    const { data: existing, error: fetchErr } = await supabase.rpc("get_my_login_profile");
    let profile = null;
    if (!fetchErr && existing && existing.id) {
      profile = existing;
    } else {
      const { data: bootstrapped } = await supabase.rpc("bootstrap_user_profile", {
        p_tenant_id: TENANT_ID,
        p_full_name: fallbackName || "Festival User",
        p_claim_initial_admin: false,
      });
      if (bootstrapped && bootstrapped.id) profile = bootstrapped;
    }
    let teamId = null;
    if (profile && profile.role_key === "team_leader") {
      const { data: assignment } = await supabase
        .from("team_leader_assignments")
        .select("team_id")
        .eq("profile_id", userId)
        .limit(1)
        .maybeSingle();
      teamId = assignment?.team_id || null;
    }
    return { profile, teamId };
  }

  const ADMIN_SESSION_KEY = "alif_admin_session";

  function syncAdminSessionStorage(session, profile) {
    try {
      const roleKey = profile?.role_key || profile?.role || "";
      if (session?.user && isAdminRole(roleKey)) {
        localStorage.setItem(
          ADMIN_SESSION_KEY,
          JSON.stringify({
            email: session.user.email || "",
            role: roleKey === "super_admin" ? "Super Admin" : "Festival Admin",
            role_key: roleKey,
            full_name: profile?.full_name || session.user.email || "Admin",
            user_id: session.user.id,
            ts: Date.now(),
          })
        );
      }
    } catch {}
  }

  function getAdminSessionCache() {
    try {
      const raw = localStorage.getItem(ADMIN_SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.email ? parsed : null;
    } catch {
      return null;
    }
  }

  function clearAdminSessionCache() {
    try {
      localStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {}
  }

  async function getCurrentAuth() {
    const { data } = await supabase.auth.getSession();
    const session = data?.session || null;
    if (!session?.user) return { session: null, profile: null, teamId: null };
    const metaName = session.user.user_metadata?.full_name || session.user.email;
    const { profile, teamId } = await fetchProfileAndTeam(session.user.id, metaName);
    syncAdminSessionStorage(session, profile);
    return { session, profile, teamId };
  }

  async function signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw error;
    if (!data.session?.user) return null;
    const metaName = data.session.user.user_metadata?.full_name || data.session.user.email;
    const res = await fetchProfileAndTeam(data.session.user.id, metaName);
    syncAdminSessionStorage(data.session, res.profile);
    return res;
  }

  async function signUp({ email, password, fullName, claimInitialAdmin = false }) {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: fullName.trim() } },
    });
    if (error) throw error;
    if (!data.session?.user) {
      return { profile: null, needsEmailVerification: true };
    }
    const { data: bootstrapped, error: bootErr } = await supabase.rpc(
      "bootstrap_user_profile",
      {
        p_tenant_id: TENANT_ID,
        p_full_name: fullName.trim(),
        p_claim_initial_admin: claimInitialAdmin,
      }
    );
    if (bootErr) throw bootErr;
    return { profile: bootstrapped || null, needsEmailVerification: false };
  }

  async function signOut() {
    clearAdminSessionCache();
    await supabase.auth.signOut();
  }

  // --------------------------------------------------------------------------
  // 5. Team Leader Portal API
  // --------------------------------------------------------------------------
  const teamApi = {
    async getMyAssignedTeam(teamId) {
      const { data, error } = await supabase
        .from("teams")
        .select("*")
        .eq("id", teamId)
        .eq("tenant_id", TENANT_ID)
        .maybeSingle();
      if (error) throw error;
      return data || null;
    },
    async getTeamCandidates(teamId) {
      const { data, error } = await supabase
        .from("candidates")
        .select("*")
        .eq("tenant_id", TENANT_ID)
        .eq("team_id", teamId)
        .order("chest_number", { ascending: true });
      if (error) throw error;
      return data || [];
    },
    async createTeamCandidate(params) {
      const slug = buildCandidateSlug(params.full_name, params.chest_number);
      const { data, error } = await supabase
        .from("candidates")
        .insert({
          tenant_id: TENANT_ID,
          festival_id: params.festival_id,
          team_id: params.team_id,
          category_id: params.category_id,
          chest_number: params.chest_number.trim(),
          slug,
          full_name: params.full_name.trim(),
          full_name_ml: params.full_name_ml?.trim() || null,
          full_name_ar: params.full_name_ar?.trim() || null,
          phone: params.phone?.trim() || null,
          is_terminated: false,
        })
        .select("*")
        .single();
      if (error) throw error;
      return data;
    },
    async deleteTeamCandidate(id) {
      const { error } = await supabase
        .from("candidates")
        .delete()
        .eq("id", id)
        .eq("tenant_id", TENANT_ID);
      if (error) throw error;
    },
    async getTeamEntries(teamId) {
      const { data, error } = await supabase
        .from("entries")
        .select("*")
        .eq("tenant_id", TENANT_ID)
        .eq("team_id", teamId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    async createTeamEntry(params) {
      const { data, error } = await supabase
        .from("entries")
        .insert({
          tenant_id: TENANT_ID,
          festival_id: params.festival_id,
          team_id: params.team_id,
          item_id: params.item_id,
          candidate_id: params.candidate_id || null,
          entry_kind: params.entry_kind,
          group_name: params.group_name?.trim() || null,
          checkin_status: "registered",
          is_verified: false,
        })
        .select("*")
        .single();
      if (error) throw error;
      return data;
    },
    async deleteTeamEntry(id) {
      const { error } = await supabase
        .from("entries")
        .delete()
        .eq("id", id)
        .eq("tenant_id", TENANT_ID);
      if (error) throw error;
    },
  };

  // --------------------------------------------------------------------------
  // 6. Judge Portal API (Token & Authenticated)
  // --------------------------------------------------------------------------
  const judgeApi = {
    async checkJudgeTokenStatus(tokenCode) {
      const { data, error } = await supabase.rpc("check_judge_token_status", {
        p_token_code: tokenCode.trim(),
      });
      if (error) throw error;
      return data || null;
    },
    async getJudgeWorkspaceByToken(tokenCode) {
      const { data, error } = await supabase.rpc("get_judge_workspace_by_token", {
        p_token_code: tokenCode.trim(),
      });
      if (error) throw error;
      return data;
    },
    async upsertJudgeMarkByToken({ tokenCode, scheduleId, entryId, criteriaScores, totalMarks }) {
      const { data, error } = await supabase.rpc("upsert_judge_mark_by_token", {
        p_token_code: tokenCode.trim(),
        p_schedule_id: scheduleId,
        p_entry_id: entryId,
        p_criteria_scores: criteriaScores,
        p_total_marks: totalMarks,
      });
      if (error) throw error;
      return data;
    },
    async submitJudgeScheduleByToken(tokenCode, scheduleId) {
      const { data, error } = await supabase.rpc("submit_judge_schedule_by_token", {
        p_token_code: tokenCode.trim(),
        p_schedule_id: scheduleId,
      });
      if (error) throw error;
      return Boolean(data);
    },
    async getJudgesForAuthPortal() {
      const { data, error } = await supabase
        .from("judges")
        .select("*")
        .eq("tenant_id", TENANT_ID)
        .order("full_name", { ascending: true });
      if (error) throw error;
      return data || [];
    },
    async getAuthJudgeWorkspace(judgeId) {
      const [judgeRes, assignRes, criteriaRes, entriesRes, marksRes, schedRes, itemsRes, catsRes, stagesRes] =
        await Promise.all([
          supabase.from("judges").select("*").eq("id", judgeId).maybeSingle(),
          supabase.from("schedule_judge_assignments").select("*").eq("judge_id", judgeId),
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
      const schedMap = new Map((schedRes.data || []).map((s) => [s.id, s]));
      const itemMap = new Map((itemsRes.data || []).map((i) => [i.id, i]));
      const catMap = new Map((catsRes.data || []).map((c) => [c.id, c]));
      const stageMap = new Map((stagesRes.data || []).map((st) => [st.id, st]));
      const assignments = (assignRes.data || [])
        .map((a) => {
          const s = schedMap.get(a.schedule_id);
          if (!s) return null;
          const item = itemMap.get(s.item_id);
          if (!item) return null;
          const cat = catMap.get(item.category_id);
          const stage = stageMap.get(s.stage_id);
          return {
            assignment_id: a.id,
            schedule_id: a.schedule_id,
            day_label: String(s.day_label),
            start_time: String(s.start_time),
            end_time: String(s.end_time),
            status: s.status,
            is_submitted: a.is_submitted,
            submitted_at: a.submitted_at,
            item_id: String(item.id),
            item_name: String(item.name),
            item_name_ml: item.name_ml || null,
            item_code: String(item.code),
            is_group: Boolean(item.is_group),
            category_name: String(cat?.name || ""),
            stage_name: String(stage?.name || ""),
          };
        })
        .filter(Boolean);
      return {
        judge: judgeRes.data,
        assignments,
        criteria: (criteriaRes.data || []).map((c) => ({ ...c, max_marks: Number(c.max_marks) })),
        entries: entriesRes.data || [],
        marks: (marksRes.data || []).map((m) => ({ ...m, total_marks: Number(m.total_marks) })),
      };
    },
    async upsertAuthJudgeMark({ scheduleId, judgeId, entryId, criteriaScores, totalMarks }) {
      const { data, error } = await supabase
        .from("mark_entries")
        .upsert(
          {
            tenant_id: TENANT_ID,
            schedule_id: scheduleId,
            judge_id: judgeId,
            entry_id: entryId,
            criteria_scores_json: criteriaScores,
            total_marks: totalMarks,
            is_locked: false,
          },
          { onConflict: "schedule_id,judge_id,entry_id" }
        )
        .select("*")
        .single();
      if (error) throw error;
      return data;
    },
    async submitAuthJudgeSchedule(scheduleId, judgeId) {
      const { data, error } = await supabase.rpc("submit_auth_judge_schedule", {
        p_schedule_id: scheduleId,
        p_judge_id: judgeId,
      });
      if (error) throw error;
      return Boolean(data);
    },
  };

  // --------------------------------------------------------------------------
  // 7. Admin ERP API (Full CRUD + Tabulation + Storage + Users)
  // --------------------------------------------------------------------------
  async function bumpSnapshotRevision() {
    await supabase.rpc("bump_tenant_snapshot_revision", { p_tenant_id: TENANT_ID }).catch(() => {});
  }

  async function logSystemEvent(eventType, payload = {}) {
    const { data: userData } = await supabase.auth.getUser();
    await supabase.from("system_events").insert({
      tenant_id: TENANT_ID,
      actor_id: userData?.user?.id || null,
      event_type: eventType,
      payload_json: payload,
    }).catch(() => {});
  }

  const adminApi = {
    bumpSnapshotRevision,
    logSystemEvent,
    async updateTenant(patch) {
      const { data, error } = await supabase.from("tenants").update(patch).eq("id", TENANT_ID).select("*").single();
      if (error) throw error;
      await logSystemEvent("tenant.updated", patch);
      return data;
    },
    async getAdminFestivals() {
      const { data, error } = await supabase.from("festivals").select("*").eq("tenant_id", TENANT_ID).order("start_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    async updateFestival(id, patch) {
      const { data, error } = await supabase.from("festivals").update(patch).eq("id", id).eq("tenant_id", TENANT_ID).select("*").single();
      if (error) throw error;
      return data;
    },
    async createCategory(payload) {
      const { data, error } = await supabase.from("categories").insert({ ...payload, tenant_id: TENANT_ID }).select("*").single();
      if (error) throw error;
      return data;
    },
    async deleteCategory(id) {
      const { error } = await supabase.from("categories").delete().eq("id", id).eq("tenant_id", TENANT_ID);
      if (error) throw error;
    },
    async createItem(payload) {
      const { data, error } = await supabase.from("items").insert({ ...payload, tenant_id: TENANT_ID }).select("*").single();
      if (error) throw error;
      return data;
    },
    async deleteItem(id) {
      const { error } = await supabase.from("items").delete().eq("id", id).eq("tenant_id", TENANT_ID);
      if (error) throw error;
    },
    async getScoringRules() {
      const { data, error } = await supabase.from("scoring_rules").select("*").eq("tenant_id", TENANT_ID).order("created_at", { ascending: true });
      if (error) throw error;
      return data || [];
    },
    async upsertScoringRule(payload) {
      const { id, ...rest } = payload;
      if (id) {
        const { data, error } = await supabase.from("scoring_rules").update(rest).eq("id", id).eq("tenant_id", TENANT_ID).select("*").single();
        if (error) throw error;
        return data;
      }
      const { data, error } = await supabase.from("scoring_rules").insert({ ...rest, tenant_id: TENANT_ID }).select("*").single();
      if (error) throw error;
      return data;
    },
    async getScoringCriteria(itemId) {
      let req = supabase.from("scoring_criteria").select("*").eq("tenant_id", TENANT_ID).order("sort_order", { ascending: true });
      if (itemId) req = req.eq("item_id", itemId);
      const { data, error } = await req;
      if (error) throw error;
      return (data || []).map((c) => ({ ...c, max_marks: Number(c.max_marks) }));
    },
    async createScoringCriterion(payload) {
      const { data, error } = await supabase.from("scoring_criteria").insert({ ...payload, tenant_id: TENANT_ID }).select("*").single();
      if (error) throw error;
      return data;
    },
    async deleteScoringCriterion(id) {
      const { error } = await supabase.from("scoring_criteria").delete().eq("id", id).eq("tenant_id", TENANT_ID);
      if (error) throw error;
    },
    async createTeam(payload) {
      const { data, error } = await supabase.from("teams").insert({ ...payload, tenant_id: TENANT_ID }).select("*").single();
      if (error) throw error;
      return data;
    },
    async deleteTeam(id) {
      const { error } = await supabase.from("teams").delete().eq("id", id).eq("tenant_id", TENANT_ID);
      if (error) throw error;
    },
    async getTeamLeaderAssignments() {
      const { data, error } = await supabase.from("team_leader_assignments").select("*").eq("tenant_id", TENANT_ID);
      if (error) throw error;
      return data || [];
    },
    async assignTeamLeader({ festival_id, team_id, profile_id }) {
      const { data, error } = await supabase
        .from("team_leader_assignments")
        .upsert({ tenant_id: TENANT_ID, festival_id, team_id, profile_id }, { onConflict: "festival_id,profile_id" })
        .select("*")
        .single();
      if (error) throw error;
      return data;
    },
    async removeTeamLeaderAssignment(id) {
      const { error } = await supabase.from("team_leader_assignments").delete().eq("id", id).eq("tenant_id", TENANT_ID);
      if (error) throw error;
    },
    async createStage(payload) {
      const { data, error } = await supabase.from("stages").insert({ ...payload, tenant_id: TENANT_ID }).select("*").single();
      if (error) throw error;
      return data;
    },
    async deleteStage(id) {
      const { error } = await supabase.from("stages").delete().eq("id", id).eq("tenant_id", TENANT_ID);
      if (error) throw error;
    },
    async getAdminSchedules() {
      const { data, error } = await supabase.from("schedules").select("*").eq("tenant_id", TENANT_ID).order("start_time", { ascending: true });
      if (error) throw error;
      return data || [];
    },
    async createSchedule(payload) {
      const { data, error } = await supabase.from("schedules").insert({ ...payload, tenant_id: TENANT_ID }).select("*").single();
      if (error) throw error;
      await bumpSnapshotRevision();
      return data;
    },
    async updateSchedule(id, patch) {
      const { data, error } = await supabase.from("schedules").update(patch).eq("id", id).eq("tenant_id", TENANT_ID).select("*").single();
      if (error) throw error;
      await bumpSnapshotRevision();
      return data;
    },
    async deleteSchedule(id) {
      const { error } = await supabase.from("schedules").delete().eq("id", id).eq("tenant_id", TENANT_ID);
      if (error) throw error;
      await bumpSnapshotRevision();
    },
    async getAdminCandidates() {
      const { data, error } = await supabase.from("candidates").select("*").eq("tenant_id", TENANT_ID).order("chest_number", { ascending: true });
      if (error) throw error;
      return data || [];
    },
    async createCandidate(payload) {
      const slug = payload.slug?.trim() || buildCandidateSlug(payload.full_name, payload.chest_number);
      const { data, error } = await supabase.from("candidates").insert({ ...payload, slug, tenant_id: TENANT_ID }).select("*").single();
      if (error) throw error;
      return data;
    },
    async batchUpsertCandidates(festivalId, rows) {
      if (!rows.length) return [];
      const prepared = rows.map((r) => ({
        tenant_id: TENANT_ID,
        festival_id: festivalId,
        team_id: r.team_id,
        category_id: r.category_id,
        chest_number: String(r.chest_number).trim(),
        slug: buildCandidateSlug(r.full_name, r.chest_number),
        full_name: String(r.full_name).trim(),
        phone: r.phone ? String(r.phone).trim() : null,
        is_terminated: false,
      }));
      const { data, error } = await supabase
        .from("candidates")
        .upsert(prepared, { onConflict: "festival_id,chest_number" })
        .select("*");
      if (error) throw error;
      return data || [];
    },
    async deleteCandidate(id) {
      const { error } = await supabase.from("candidates").delete().eq("id", id).eq("tenant_id", TENANT_ID);
      if (error) throw error;
    },
    async getAdminEntries(itemId) {
      let req = supabase.from("entries").select("*").eq("tenant_id", TENANT_ID).order("created_at", { ascending: true });
      if (itemId) req = req.eq("item_id", itemId);
      const { data, error } = await req;
      if (error) throw error;
      return data || [];
    },
    async createEntry(payload) {
      const { data, error } = await supabase.from("entries").insert({ ...payload, tenant_id: TENANT_ID }).select("*").single();
      if (error) throw error;
      return data;
    },
    async updateEntry(id, patch) {
      const { data, error } = await supabase.from("entries").update(patch).eq("id", id).eq("tenant_id", TENANT_ID).select("*").single();
      if (error) throw error;
      return data;
    },
    async deleteEntry(id) {
      const { error } = await supabase.from("entries").delete().eq("id", id).eq("tenant_id", TENANT_ID);
      if (error) throw error;
    },
    async autoAssignCodeLetters(itemId) {
      const entries = await adminApi.getAdminEntries(itemId);
      const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
      const shuffled = [...entries].sort(() => Math.random() - 0.5);
      const updated = [];
      for (let i = 0; i < shuffled.length; i++) {
        const code = i < letters.length ? letters[i] : `${letters[Math.floor(i / letters.length) - 1]}${letters[i % letters.length]}`;
        updated.push(await adminApi.updateEntry(shuffled[i].id, { code_letter: code, is_verified: true }));
      }
      return updated;
    },
    async getAdminJudges() {
      const { data, error } = await supabase.from("judges").select("*").eq("tenant_id", TENANT_ID).order("full_name", { ascending: true });
      if (error) throw error;
      return data || [];
    },
    async createJudge(payload) {
      const { data, error } = await supabase.from("judges").insert({ ...payload, tenant_id: TENANT_ID }).select("*").single();
      if (error) throw error;
      return data;
    },
    async deleteJudge(id) {
      const { error } = await supabase.from("judges").delete().eq("id", id).eq("tenant_id", TENANT_ID);
      if (error) throw error;
    },
    async getJudgeTokens() {
      const { data, error } = await supabase.from("judge_tokens").select("*").eq("tenant_id", TENANT_ID).order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    async createJudgeToken({ festival_id, judge_id, hoursValid = 12, approval_status = "approved" }) {
      const code = `JDG-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
      const expiresAt = new Date(Date.now() + hoursValid * 3600 * 1000).toISOString();
      const { data, error } = await supabase
        .from("judge_tokens")
        .insert({
          tenant_id: TENANT_ID,
          festival_id,
          judge_id,
          token_code: code,
          approval_status,
          device_info: "Admin Issued",
          expires_at: expiresAt,
        })
        .select("*")
        .single();
      if (error) throw error;
      return data;
    },
    async updateJudgeTokenStatus(id, approval_status) {
      const { data, error } = await supabase.from("judge_tokens").update({ approval_status }).eq("id", id).eq("tenant_id", TENANT_ID).select("*").single();
      if (error) throw error;
      return data;
    },
    async deleteJudgeToken(id) {
      const { error } = await supabase.from("judge_tokens").delete().eq("id", id).eq("tenant_id", TENANT_ID);
      if (error) throw error;
    },
    async getScheduleJudgeAssignments() {
      const { data, error } = await supabase.from("schedule_judge_assignments").select("*").eq("tenant_id", TENANT_ID);
      if (error) throw error;
      return data || [];
    },
    async assignJudgeToSchedule(schedule_id, judge_id) {
      const { data, error } = await supabase
        .from("schedule_judge_assignments")
        .upsert({ tenant_id: TENANT_ID, schedule_id, judge_id, is_submitted: false }, { onConflict: "schedule_id,judge_id" })
        .select("*")
        .single();
      if (error) throw error;
      return data;
    },
    async removeScheduleJudgeAssignment(id) {
      const { error } = await supabase.from("schedule_judge_assignments").delete().eq("id", id).eq("tenant_id", TENANT_ID);
      if (error) throw error;
    },
    async getMarkEntries(scheduleId) {
      let req = supabase.from("mark_entries").select("*").eq("tenant_id", TENANT_ID);
      if (scheduleId) req = req.eq("schedule_id", scheduleId);
      const { data, error } = await req;
      if (error) throw error;
      return (data || []).map((m) => ({ ...m, total_marks: Number(m.total_marks) }));
    },
    async getAdminResults() {
      const { data, error } = await supabase.from("results").select("*").eq("tenant_id", TENANT_ID).order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    async getAdminResultEntries(resultId) {
      let req = supabase.from("result_entries").select("*").eq("tenant_id", TENANT_ID);
      if (resultId) req = req.eq("result_id", resultId);
      const { data, error } = await req;
      if (error) throw error;
      return (data || []).map((r) => ({
        ...r,
        total_marks: r.total_marks !== null ? Number(r.total_marks) : null,
        points_awarded: Number(r.points_awarded),
      }));
    },
    async upsertResultWithEntries(params) {
      const { data: userData } = await supabase.auth.getUser();
      const { data: header, error: headErr } = await supabase
        .from("results")
        .upsert(
          {
            tenant_id: TENANT_ID,
            festival_id: params.festival_id,
            item_id: params.item_id,
            schedule_id: params.schedule_id || null,
            is_published: params.is_published,
            published_at: params.is_published ? new Date().toISOString() : null,
            published_by: params.is_published ? userData?.user?.id || null : null,
          },
          { onConflict: "festival_id,item_id" }
        )
        .select("*")
        .single();
      if (headErr) throw headErr;

      const { error: delErr } = await supabase.from("result_entries").delete().eq("result_id", header.id).eq("tenant_id", TENANT_ID);
      if (delErr) throw delErr;

      if (params.entries.length) {
        const rows = params.entries.map((e) => ({
          tenant_id: TENANT_ID,
          result_id: header.id,
          entry_id: e.entry_id || null,
          candidate_id: e.candidate_id || null,
          team_id: e.team_id,
          position: e.position,
          grade: e.grade,
          total_marks: e.total_marks,
          points_awarded: e.points_awarded,
        }));
        const { error: insErr } = await supabase.from("result_entries").insert(rows);
        if (insErr) throw insErr;
      }
      await bumpSnapshotRevision();
      return header;
    },
    async setResultPublished(resultId, isPublished) {
      const { data: userData } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from("results")
        .update({
          is_published: isPublished,
          published_at: isPublished ? new Date().toISOString() : null,
          published_by: isPublished ? userData?.user?.id || null : null,
        })
        .eq("id", resultId)
        .eq("tenant_id", TENANT_ID)
        .select("*")
        .single();
      if (error) throw error;
      await bumpSnapshotRevision();
      return data;
    },
    async deleteResult(resultId) {
      const { error } = await supabase.from("results").delete().eq("id", resultId).eq("tenant_id", TENANT_ID);
      if (error) throw error;
      await bumpSnapshotRevision();
    },
    async tabulateScheduleMarksToResult({ festival_id, schedule_id, item, publishImmediately = false }) {
      const [marks, entries, criteria, rules] = await Promise.all([
        adminApi.getMarkEntries(schedule_id),
        adminApi.getAdminEntries(item.id),
        adminApi.getScoringCriteria(item.id),
        adminApi.getScoringRules(),
      ]);
      if (!marks.length) throw new Error("No judge marks recorded yet for this schedule.");
      const maxTotal = criteria.length ? criteria.reduce((s, c) => s + Number(c.max_marks), 0) : 100;
      const rule = rules.find((r) => r.is_group_rule === item.is_group) || rules[0];
      const byEntry = new Map();
      marks.forEach((m) => {
        const arr = byEntry.get(m.entry_id) || [];
        arr.push(Number(m.total_marks));
        byEntry.set(m.entry_id, arr);
      });
      const entryMap = new Map(entries.map((e) => [e.id, e]));
      const ranked = Array.from(byEntry.entries())
        .map(([entryId, scores]) => ({
          entryId,
          entry: entryMap.get(entryId),
          avgMarks: Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2)),
        }))
        .filter((r) => r.entry)
        .sort((a, b) => b.avgMarks - a.avgMarks);

      const computedEntries = ranked.slice(0, 3).map((r, idx) => {
        const pos = idx + 1;
        const pct = maxTotal > 0 ? (r.avgMarks / maxTotal) * 100 : 0;
        const thresholds = [...(rule?.grade_thresholds_json || [])].sort((a, b) => b.min_percent - a.min_percent);
        const matched = thresholds.find((t) => pct >= t.min_percent);
        const grade = matched?.grade || (pct >= 40 ? "C" : "D");
        const gradePts = Number(matched?.points || 0);
        const posPts = Number(rule?.position_points_json?.[String(pos)] || 0);
        const boosted = (rule?.boost_item_ids || []).includes(item.id);
        const mult = boosted ? Number(rule?.boost_multiplier || 1.5) : 1;
        return {
          entry_id: r.entryId,
          candidate_id: r.entry.candidate_id,
          team_id: r.entry.team_id,
          position: pos,
          grade,
          total_marks: r.avgMarks,
          points_awarded: Number(((posPts + gradePts) * mult).toFixed(2)),
        };
      });

      return adminApi.upsertResultWithEntries({
        festival_id,
        item_id: item.id,
        schedule_id,
        is_published: publishImmediately,
        entries: computedEntries,
      });
    },
    async getGraceMarks() {
      const { data, error } = await supabase.from("grace_marks").select("*").eq("tenant_id", TENANT_ID).order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []).map((g) => ({ ...g, points: Number(g.points) }));
    },
    async createGraceMark(params) {
      const { data: userData } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from("grace_marks")
        .insert({
          tenant_id: TENANT_ID,
          festival_id: params.festival_id,
          team_id: params.team_id,
          candidate_id: params.candidate_id || null,
          reason: params.reason.trim(),
          points: params.points,
          status: "draft",
          created_by: userData?.user?.id || null,
        })
        .select("*")
        .single();
      if (error) throw error;
      return data;
    },
    async deleteGraceMark(id) {
      const { error } = await supabase.from("grace_marks").delete().eq("id", id).eq("tenant_id", TENANT_ID);
      if (error) throw error;
    },
    async submitAllGraceMarks(festivalId) {
      const { data, error } = await supabase.rpc("submit_all_grace_marks", {
        p_tenant_id: TENANT_ID,
        p_festival_id: festivalId,
      });
      if (error) throw error;
      return Number(data || 0);
    },
    async getAdminGallery() {
      const { data, error } = await supabase.from("gallery").select("*").eq("tenant_id", TENANT_ID).order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    async uploadGalleryImage({ festival_id, file, fileName, contentType, title, day_label = "Day 1", is_public = true }) {
      const ext = (fileName.split(".").pop() || "jpg").toLowerCase();
      const safeSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const objectKey = `${TENANT_ID}/${Date.now()}-${safeSlug || "photo"}.${ext}`;
      const { error: upErr } = await supabase.storage.from("gallery").upload(objectKey, file, {
        contentType: contentType || "image/jpeg",
        upsert: false,
      });
      if (upErr) throw upErr;
      const { data: urlData } = supabase.storage.from("gallery").getPublicUrl(objectKey);
      const { data, error } = await supabase
        .from("gallery")
        .insert({
          tenant_id: TENANT_ID,
          festival_id,
          day_label: day_label.trim() || "Day 1",
          title: title.trim(),
          object_key: objectKey,
          public_url: urlData.publicUrl,
          fingerprint_hash: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          is_public,
        })
        .select("*")
        .single();
      if (error) throw error;
      return data;
    },
    async createGalleryLinkItem({ festival_id, public_url, title, day_label = "Day 1", is_public = true }) {
      const { data, error } = await supabase
        .from("gallery")
        .insert({
          tenant_id: TENANT_ID,
          festival_id,
          day_label: day_label.trim() || "Day 1",
          title: title.trim(),
          object_key: `external/${Date.now()}`,
          public_url: public_url.trim(),
          fingerprint_hash: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          is_public,
        })
        .select("*")
        .single();
      if (error) throw error;
      return data;
    },
    async updateGalleryItem(id, patch) {
      const { data, error } = await supabase.from("gallery").update(patch).eq("id", id).eq("tenant_id", TENANT_ID).select("*").single();
      if (error) throw error;
      return data;
    },
    async deleteGalleryItem(item) {
      if (item.object_key && !item.object_key.startsWith("external/") && !item.object_key.startsWith("demo/")) {
        await supabase.storage.from("gallery").remove([item.object_key]).catch(() => {});
      }
      const { error } = await supabase.from("gallery").delete().eq("id", item.id).eq("tenant_id", TENANT_ID);
      if (error) throw error;
    },
    async getAdminNotifications() {
      const { data, error } = await supabase.from("notifications").select("*").eq("tenant_id", TENANT_ID).order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    async createNotification(payload) {
      const { data, error } = await supabase.from("notifications").insert({ ...payload, tenant_id: TENANT_ID }).select("*").single();
      if (error) throw error;
      return data;
    },
    async deleteNotification(id) {
      const { error } = await supabase.from("notifications").delete().eq("id", id).eq("tenant_id", TENANT_ID);
      if (error) throw error;
    },
    async getTenantProfiles() {
      const { data, error } = await supabase.from("profiles").select("*").eq("tenant_id", TENANT_ID).order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    async adminCreatePortalUser({ email, password, full_name, role_key, team_id = null }) {
      const { data, error } = await supabase.rpc("admin_create_portal_user", {
        p_tenant_id: TENANT_ID,
        p_email: email.trim().toLowerCase(),
        p_password: password,
        p_full_name: full_name.trim(),
        p_role_key: role_key,
        p_team_id: team_id || null,
      });
      if (error) throw error;
      return data;
    },
    async adminUpdatePortalUser({ user_id, full_name, email = null, role_key = null, team_id = null, is_active = true, new_password = null }) {
      const { data, error } = await supabase.rpc("admin_update_portal_user", {
        p_tenant_id: TENANT_ID,
        p_user_id: user_id,
        p_full_name: full_name.trim(),
        p_email: email?.trim().toLowerCase() || null,
        p_role_key: role_key || null,
        p_team_id: team_id || null,
        p_is_active: is_active,
        p_new_password: new_password?.trim() || null,
      });
      if (error) throw error;
      return data;
    },
    async getSystemEvents() {
      const { data, error } = await supabase.from("system_events").select("*").eq("tenant_id", TENANT_ID).order("created_at", { ascending: false }).limit(60);
      if (error) throw error;
      return data || [];
    },
  };

  // --------------------------------------------------------------------------
  // 8. Visual Site Editor API (Draft / Publish / Assets / History)
  // --------------------------------------------------------------------------
  const siteEditorApi = {
    async listSitePages() {
      const { data, error } = await supabase.from("site_pages").select("*").eq("tenant_id", TENANT_ID).order("created_at", { ascending: true });
      if (error) throw error;
      return data || [];
    },
    async createSitePage(slug, title) {
      const cleanSlug =
        slug.toLowerCase().trim().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "") ||
        `page-${Date.now().toString(36)}`;
      const { data, error } = await supabase
        .from("site_pages")
        .insert({ tenant_id: TENANT_ID, slug: cleanSlug, title: title.trim() || cleanSlug })
        .select("*")
        .single();
      if (error) throw error;
      return data;
    },
    async getOrCreateSitePage(slug = "home") {
      const { data, error } = await supabase
        .from("site_pages")
        .select("*")
        .eq("tenant_id", TENANT_ID)
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw error;
      if (data) return data;
      const { data: created, error: createErr } = await supabase
        .from("site_pages")
        .insert({ tenant_id: TENANT_ID, slug, title: slug === "home" ? "Home Page" : slug })
        .select("*")
        .single();
      if (createErr) throw createErr;
      return created;
    },
    async getDraft(pageId) {
      const { data, error } = await supabase.rpc("admin_get_site_draft", { p_page_id: pageId });
      if (error) throw error;
      return data;
    },
    async saveDraft(pageId, document, expectedVersionId) {
      const { data, error } = await supabase.rpc("admin_save_site_draft", {
        p_page_id: pageId,
        p_document: document,
        p_expected_version_id: expectedVersionId,
      });
      if (error) throw error;
      return data;
    },
    async publish(pageId, note = null) {
      const { data, error } = await supabase.rpc("admin_publish_site_draft", {
        p_page_id: pageId,
        p_note: note,
      });
      if (error) throw error;
      return data;
    },
    async unpublish(pageId) {
      const { error } = await supabase.rpc("admin_unpublish_site_page", { p_page_id: pageId });
      if (error) throw error;
    },
    async listVersions(pageId) {
      const { data, error } = await supabase
        .from("site_page_versions")
        .select("*")
        .eq("page_id", pageId)
        .order("version_no", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    async restoreVersion(versionId) {
      const { data, error } = await supabase.rpc("admin_restore_site_version", { p_version_id: versionId });
      if (error) throw error;
      return data;
    },
    async uploadAsset(file, alt = "") {
      const ext = (file.name.split(".").pop() || "png").toLowerCase();
      const allowedExt = ["webp", "png", "jpg", "jpeg"].includes(ext) ? ext : "png";
      const storagePath = `${TENANT_ID}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${allowedExt}`;
      const { error: upErr } = await supabase.storage.from("site-assets").upload(storagePath, file, {
        contentType: file.type || "image/png",
        upsert: false,
      });
      if (upErr) throw upErr;
      const publicUrl = supabase.storage.from("site-assets").getPublicUrl(storagePath).data.publicUrl;
      const { data: userData } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from("site_assets")
        .insert({
          tenant_id: TENANT_ID,
          storage_path: storagePath,
          mime: file.type || "image/png",
          bytes: file.size,
          alt,
          created_by: userData?.user?.id || null,
        })
        .select("*")
        .single();
      if (error) throw error;
      return { ...data, publicUrl };
    },
    getAssetPublicUrl(storagePath) {
      if (!storagePath) return "";
      if (storagePath.startsWith("http://") || storagePath.startsWith("https://") || storagePath.startsWith("/")) {
        return storagePath;
      }
      return supabase.storage.from("site-assets").getPublicUrl(storagePath).data.publicUrl;
    },
    async listAssets() {
      const { data, error } = await supabase.from("site_assets").select("*").eq("tenant_id", TENANT_ID).order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  };

  // --------------------------------------------------------------------------
  // 9. Realtime Subscription Helper
  // --------------------------------------------------------------------------
  function subscribeRealtime(channelName, tables, onChange) {
    const channel = supabase.channel(channelName);
    tables.forEach((tbl) => {
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table: tbl },
        () => onChange(tbl)
      );
    });
    channel.subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }

  // Expose globally
  global.AlifConfig = FESTIVAL_CONFIG;
  global.alifSupabase = supabase;
  global.AlifAPI = {
    supabase,
    TENANT_ID,
    DEFAULT_FESTIVAL_ID,
    escapeHtml,
    buildCandidateSlug,
    formatTimeRange,
    downloadCsvFile,
    extractFirstUrl,
    isAdminRole,
    isSuperAdminRole,
    isStageOpsRole,
    routeForRole,
    // Public
    getPublicSnapshot,
    getPublicHomeStats,
    getActiveFestival,
    getTenant,
    hasTenantAdmin,
    getCategories,
    getTeams,
    getStages,
    getItems,
    getLeaderboard,
    getResults,
    getSchedule,
    getGallery,
    getPublicParticipants,
    searchCandidates,
    getCandidateProfile,
    getPublicNotifications,
    getPublicSitePage,
    // Auth
    getCurrentAuth,
    getAdminSessionCache,
    clearAdminSessionCache,
    syncAdminSessionStorage,
    signIn,
    signUp,
    signOut,
    // Portals & Editor
    teamApi,
    judgeApi,
    adminApi,
    siteEditorApi,
    subscribeRealtime,
  };
})(window);
