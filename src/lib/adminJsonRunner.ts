import { FESTIVAL_CONFIG } from "@/config/festival";
import {
  adminCreatePortalUser,
  buildCandidateSlug,
  bumpSnapshotRevision,
  createCandidate,
  createCategory,
  createItem,
  createSchedule,
  createStage,
  createTeam,
  getAdminCandidates,
  getAdminSchedules,
  updateSchedule,
  updateTeam,
  upsertResultWithEntries,
} from "@/lib/api/adminApi";
import { getCategories, getItems, getStages, getTeams } from "@/lib/api/publicApi";
import {
  Candidate,
  Category,
  CompetitionItem,
  ItemType,
  ScheduleStatus,
  Stage,
  Team,
} from "@/types/database";

export interface JsonTerminalLog {
  id: string;
  timestamp: string;
  level: "info" | "success" | "error";
  message: string;
}

export interface JsonCommandSummary {
  teamsProcessed: number;
  categoriesProcessed: number;
  stagesProcessed: number;
  candidatesProcessed: number;
  itemsProcessed: number;
  schedulesProcessed: number;
  resultsProcessed: number;
  usersProcessed: number;
}

function nowStamp(): string {
  return new Date().toLocaleTimeString("en-GB", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function norm(value: unknown): string {
  return String(value ?? "").trim().toLowerCase();
}

function shortCode(name: string, fallbackPrefix: string, idx: number): string {
  const letters = name
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "")
    .slice(0, 4);
  return letters || `${fallbackPrefix}${idx + 1}`;
}

function normalizeScheduleStatus(raw: unknown): ScheduleStatus {
  const v = norm(raw);
  if (v === "live") return "live";
  if (v === "completed" || v === "done") return "completed";
  if (v === "postponed" || v === "delayed") return "postponed";
  return "scheduled";
}

function normalizeGrade(raw: unknown): "A" | "B" | "C" | "D" | null {
  const v = String(raw ?? "").trim().toUpperCase();
  if (v === "A" || v === "B" || v === "C" || v === "D") return v;
  return null;
}

function normalizeRole(
  raw: unknown
): "super_admin" | "festival_admin" | "team_leader" | "judge" | "candidate" {
  const v = norm(raw);
  if (v === "super_admin" || v === "superadmin") return "super_admin";
  if (v === "festival_admin" || v === "admin") return "festival_admin";
  if (v === "team_leader" || v === "leader") return "team_leader";
  if (v === "judge") return "judge";
  if (v === "candidate" || v === "student") return "candidate";
  throw new Error(
    `Unsupported role "${String(raw)}". Use super_admin, festival_admin, team_leader, judge, or candidate.`
  );
}

export async function runAdminJsonCommand(
  rawJson: string,
  festivalId: string,
  onLog: (entry: JsonTerminalLog) => void
): Promise<JsonCommandSummary> {
  let seq = 0;
  const log = (level: JsonTerminalLog["level"], message: string) => {
    seq += 1;
    onLog({
      id: `${Date.now()}-${seq}`,
      timestamp: nowStamp(),
      level,
      message,
    });
  };

  log("info", "> Parsing JSON payload...");
  let payload: Record<string, unknown>;
  try {
    const parsed = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Root JSON value must be an object with keys like teams, candidates, results, etc.");
    }
    payload = parsed as Record<string, unknown>;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Invalid JSON syntax";
    log("error", `✗ JSON parse error: ${msg}`);
    throw new Error(msg);
  }

  const summary: JsonCommandSummary = {
    teamsProcessed: 0,
    categoriesProcessed: 0,
    stagesProcessed: 0,
    candidatesProcessed: 0,
    itemsProcessed: 0,
    schedulesProcessed: 0,
    resultsProcessed: 0,
    usersProcessed: 0,
  };

  log("info", `> Loading existing lookups for tenant ${FESTIVAL_CONFIG.defaultTenantId}...`);
  const [teams, categories, stages, items, candidates, schedules] =
    await Promise.all([
      getTeams(),
      getCategories(),
      getStages(),
      getItems(),
      getAdminCandidates(),
      getAdminSchedules(),
    ]);

  const teamByName = new Map<string, Team>(
    teams.map((t) => [norm(t.name), t])
  );
  const categoryByName = new Map<string, Category>(
    categories.map((c) => [norm(c.name), c])
  );
  const stageByName = new Map<string, Stage>(
    stages.map((s) => [norm(s.name), s])
  );
  const itemByKey = new Map<string, CompetitionItem>();
  items.forEach((it) => {
    itemByKey.set(`${norm(it.name)}::${it.category_id}`, it);
    if (!itemByKey.has(norm(it.name))) {
      itemByKey.set(norm(it.name), it);
    }
  });
  const candByChest = new Map<string, Candidate>(
    candidates.map((c) => [norm(c.chest_number), c])
  );
  const candByName = new Map<string, Candidate>(
    candidates.map((c) => [norm(c.full_name), c])
  );

  let autoChestSeq = candidates.length + 101;

  const ensureTeam = async (
    name: string,
    colorHex?: string,
    code?: string
  ): Promise<Team> => {
    const key = norm(name);
    const existing = teamByName.get(key);
    if (existing) {
      if ((colorHex && colorHex !== existing.color_hex) || (code && code !== existing.code)) {
        const updated = await updateTeam(existing.id, {
          color_hex: colorHex || existing.color_hex,
          code: code ? code.toUpperCase() : existing.code,
        });
        teamByName.set(key, updated);
        return updated;
      }
      return existing;
    }
    const created = await createTeam({
      festival_id: festivalId,
      name: name.trim(),
      name_ml: null,
      code: (code || shortCode(name, "TM", teamByName.size)).toUpperCase(),
      color_hex: colorHex || "#0B5D43",
      logo_url: null,
    });
    teamByName.set(key, created);
    log("info", `  + Auto-created team "${created.name}"`);
    return created;
  };

  const ensureCategory = async (
    name: string,
    code?: string,
    sortOrder?: number
  ): Promise<Category> => {
    const key = norm(name);
    const existing = categoryByName.get(key);
    if (existing) return existing;
    const created = await createCategory({
      festival_id: festivalId,
      name: name.trim(),
      name_ml: null,
      name_ar: null,
      code: (code || shortCode(name, "CAT", categoryByName.size)).toUpperCase(),
      sort_order: sortOrder ?? categoryByName.size + 1,
    });
    categoryByName.set(key, created);
    log("info", `  + Auto-created category "${created.name}"`);
    return created;
  };

  const ensureStage = async (
    name: string,
    location?: string | null,
    capacity?: number | null
  ): Promise<Stage> => {
    const key = norm(name);
    const existing = stageByName.get(key);
    if (existing) return existing;
    const created = await createStage({
      festival_id: festivalId,
      name: name.trim(),
      name_ml: null,
      location: location ?? null,
      capacity: capacity ?? null,
    });
    stageByName.set(key, created);
    log("info", `  + Auto-created stage "${created.name}"`);
    return created;
  };

  const ensureItem = async (
    name: string,
    categoryName?: string,
    code?: string,
    itemType?: ItemType,
    isGroup?: boolean,
    maxParticipants?: number
  ): Promise<CompetitionItem> => {
    let cat: Category | undefined;
    if (categoryName) {
      cat = await ensureCategory(categoryName);
    } else {
      cat = Array.from(categoryByName.values())[0];
      if (!cat) {
        cat = await ensureCategory("General", "GEN", 1);
      }
    }

    const scopedKey = `${norm(name)}::${cat.id}`;
    const existing =
      itemByKey.get(scopedKey) ||
      (!categoryName ? itemByKey.get(norm(name)) : undefined);
    if (existing) return existing;

    const created = await createItem({
      festival_id: festivalId,
      category_id: cat.id,
      name: name.trim(),
      name_ml: null,
      name_ar: null,
      item_type: itemType || "stage",
      is_group: Boolean(isGroup),
      max_participants: maxParticipants ?? (isGroup ? 5 : 1),
      code: (
        code ||
        `${cat.code}-${String(itemByKey.size + 1).padStart(2, "0")}`
      ).toUpperCase(),
    });
    itemByKey.set(scopedKey, created);
    if (!itemByKey.has(norm(name))) {
      itemByKey.set(norm(name), created);
    }
    log("info", `  + Auto-created item "${created.name}" (${cat.name})`);
    return created;
  };

  const ensureCandidate = async (params: {
    fullName: string;
    chestNo?: string;
    teamName?: string;
    categoryName?: string;
    phone?: string | null;
  }): Promise<Candidate> => {
    const chestRaw = String(params.chestNo ?? "").replace(/^#/, "").trim();
    if (chestRaw && candByChest.has(norm(chestRaw))) {
      return candByChest.get(norm(chestRaw))!;
    }
    if (!chestRaw && candByName.has(norm(params.fullName))) {
      return candByName.get(norm(params.fullName))!;
    }

    const team = params.teamName
      ? await ensureTeam(params.teamName)
      : Array.from(teamByName.values())[0] || (await ensureTeam("AL-QALAM", "#B47B12", "AQ"));
    const category = params.categoryName
      ? await ensureCategory(params.categoryName)
      : Array.from(categoryByName.values())[0] || (await ensureCategory("General", "GEN", 1));

    let chestNumber = chestRaw;
    if (!chestNumber) {
      while (candByChest.has(norm(String(autoChestSeq)))) {
        autoChestSeq += 1;
      }
      chestNumber = String(autoChestSeq);
      autoChestSeq += 1;
    }

    const created = await createCandidate({
      festival_id: festivalId,
      team_id: team.id,
      category_id: category.id,
      chest_number: chestNumber,
      slug: buildCandidateSlug(params.fullName, chestNumber),
      full_name: params.fullName.trim(),
      full_name_ml: null,
      full_name_ar: null,
      phone: params.phone ?? null,
      is_terminated: false,
    });
    candByChest.set(norm(created.chest_number), created);
    candByName.set(norm(created.full_name), created);
    return created;
  };

  // 1. Teams
  if (Array.isArray(payload.teams)) {
    for (const rawTeam of payload.teams) {
      const obj =
        typeof rawTeam === "string"
          ? { name: rawTeam }
          : (rawTeam as Record<string, unknown>);
      if (!obj?.name) continue;
      await ensureTeam(
        String(obj.name),
        typeof obj.color === "string"
          ? obj.color
          : typeof obj.color_hex === "string"
          ? obj.color_hex
          : undefined,
        typeof obj.code === "string" ? obj.code : undefined
      );
      summary.teamsProcessed += 1;
    }
    if (summary.teamsProcessed > 0) {
      log("success", `✓ Processed ${summary.teamsProcessed} team(s)`);
    }
  }

  // 2. Categories
  if (Array.isArray(payload.categories)) {
    for (let i = 0; i < payload.categories.length; i += 1) {
      const rawCat = payload.categories[i];
      const obj =
        typeof rawCat === "string"
          ? { name: rawCat }
          : (rawCat as Record<string, unknown>);
      if (!obj?.name) continue;
      await ensureCategory(
        String(obj.name),
        typeof obj.code === "string" ? obj.code : undefined,
        typeof obj.sort_order === "number" ? obj.sort_order : i + 1
      );
      summary.categoriesProcessed += 1;
    }
    if (summary.categoriesProcessed > 0) {
      log("success", `✓ Processed ${summary.categoriesProcessed} category(s)`);
    }
  }

  // 3. Stages
  if (Array.isArray(payload.stages)) {
    for (const rawStage of payload.stages) {
      const obj =
        typeof rawStage === "string"
          ? { name: rawStage }
          : (rawStage as Record<string, unknown>);
      if (!obj?.name) continue;
      await ensureStage(
        String(obj.name),
        typeof obj.location === "string" ? obj.location : null,
        typeof obj.capacity === "number" ? obj.capacity : null
      );
      summary.stagesProcessed += 1;
    }
    if (summary.stagesProcessed > 0) {
      log("success", `✓ Processed ${summary.stagesProcessed} stage(s)`);
    }
  }

  // 4. Candidates
  if (Array.isArray(payload.candidates)) {
    for (const rawCand of payload.candidates) {
      const obj = rawCand as Record<string, unknown>;
      const fullName = String(obj?.full_name ?? obj?.name ?? "").trim();
      if (!fullName) continue;
      await ensureCandidate({
        fullName,
        chestNo: String(obj.chest_no ?? obj.chest_number ?? "").trim() || undefined,
        teamName: obj.team ? String(obj.team) : undefined,
        categoryName: obj.category ? String(obj.category) : undefined,
        phone: obj.phone ? String(obj.phone) : null,
      });
      summary.candidatesProcessed += 1;
    }
    if (summary.candidatesProcessed > 0) {
      log("success", `✓ Upserted ${summary.candidatesProcessed} candidate(s)`);
    }
  }

  // 5. Items
  if (Array.isArray(payload.items)) {
    for (const rawItem of payload.items) {
      const obj = rawItem as Record<string, unknown>;
      if (!obj?.name) continue;
      await ensureItem(
        String(obj.name),
        obj.category ? String(obj.category) : undefined,
        obj.code ? String(obj.code) : undefined,
        obj.item_type === "off_stage" ? "off_stage" : "stage",
        Boolean(obj.is_group),
        typeof obj.max_participants === "number" ? obj.max_participants : undefined
      );
      summary.itemsProcessed += 1;
    }
    if (summary.itemsProcessed > 0) {
      log("success", `✓ Processed ${summary.itemsProcessed} competition item(s)`);
    }
  }

  // 6. Schedules
  if (Array.isArray(payload.schedules)) {
    for (const rawSched of payload.schedules) {
      const obj = rawSched as Record<string, unknown>;
      const programName = String(obj?.program ?? obj?.item ?? "").trim();
      if (!programName) continue;
      const item = await ensureItem(
        programName,
        obj.category ? String(obj.category) : undefined
      );
      const stageName = String(obj.stage ?? "MAIN STAGE").trim();
      const stage = await ensureStage(stageName);
      const startIso = String(
        obj.starts_at ?? obj.start_time ?? new Date().toISOString()
      );
      const startMs = Date.parse(startIso);
      const endIso = obj.end_time
        ? String(obj.end_time)
        : Number.isFinite(startMs)
        ? new Date(startMs + 90 * 60 * 1000).toISOString()
        : startIso;
      const dayLabel = obj.day_label
        ? String(obj.day_label)
        : Number.isFinite(startMs)
        ? new Date(startMs).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          })
        : "Day 1";
      const status = normalizeScheduleStatus(obj.status);

      const existingSched = schedules.find(
        (s) => s.item_id === item.id && s.stage_id === stage.id
      );
      if (existingSched) {
        await updateSchedule(existingSched.id, {
          day_label: dayLabel,
          start_time: startIso,
          end_time: endIso,
          status,
        });
      } else {
        const createdSched = await createSchedule({
          festival_id: festivalId,
          item_id: item.id,
          stage_id: stage.id,
          day_label: dayLabel,
          start_time: startIso,
          end_time: endIso,
          status,
          is_locked: false,
        });
        schedules.push(createdSched);
      }
      summary.schedulesProcessed += 1;
    }
    if (summary.schedulesProcessed > 0) {
      log("success", `✓ Saved ${summary.schedulesProcessed} schedule slot(s)`);
    }
  }

  // 7. Results
  if (Array.isArray(payload.results)) {
    for (const rawRes of payload.results) {
      const obj = rawRes as Record<string, unknown>;
      const itemName = String(obj?.item ?? obj?.program ?? "").trim();
      if (!itemName) continue;
      const catName = obj.category ? String(obj.category) : undefined;
      const item = await ensureItem(itemName, catName);
      const rawWinners = Array.isArray(obj.winners) ? obj.winners : [];

      const entries = [];
      for (let wi = 0; wi < rawWinners.length; wi += 1) {
        const w = rawWinners[wi] as Record<string, unknown>;
        const winnerName = String(w.name ?? w.full_name ?? "").trim();
        const teamName = String(w.team ?? "").trim();
        const team = await ensureTeam(teamName || "AL-QALAM");
        const cand = winnerName
          ? await ensureCandidate({
              fullName: winnerName,
              chestNo: w.chest_no ? String(w.chest_no) : undefined,
              teamName: team.name,
              categoryName: catName,
            })
          : null;
        const pos =
          typeof w.position === "number" ? w.position : Number(w.position) || wi + 1;
        const pts = Number(w.points ?? w.points_awarded ?? 0);
        const marksRaw = w.total_marks ?? w.marks;
        const marks =
          marksRaw !== undefined && marksRaw !== null && marksRaw !== ""
            ? Number(marksRaw)
            : null;

        entries.push({
          candidate_id: cand?.id ?? null,
          team_id: team.id,
          position: pos,
          grade: normalizeGrade(w.grade),
          total_marks: Number.isFinite(marks as number) ? marks : null,
          points_awarded: Number.isFinite(pts) ? pts : 0,
        });
      }

      const publish = obj.is_published !== false;
      await upsertResultWithEntries({
        festival_id: festivalId,
        item_id: item.id,
        is_published: publish,
        entries,
      });
      summary.resultsProcessed += 1;
      log(
        "success",
        `✓ ${publish ? "Published" : "Saved draft"} result for "${item.name}" (${entries.length} winner${entries.length === 1 ? "" : "s"})`
      );
    }
  }

  // 8. Users / Admins (via admin_create_portal_user RPC)
  if (Array.isArray(payload.users)) {
    for (const rawUser of payload.users) {
      const obj = rawUser as Record<string, unknown>;
      const fullName = String(obj?.full_name ?? obj?.name ?? "").trim();
      const email = String(obj?.email ?? "").trim();
      const password = String(obj?.password ?? "");
      if (!fullName || !email || !password) {
        throw new Error(
          `Each user entry requires full_name, email, and password (got ${email || "missing email"}).`
        );
      }
      const role = normalizeRole(obj.role ?? obj.role_key ?? "festival_admin");
      const teamName = obj.team ? String(obj.team).trim() : "";
      const team = teamName ? await ensureTeam(teamName) : null;

      await adminCreatePortalUser({
        full_name: fullName,
        email,
        password,
        role_key: role,
        team_id: team?.id ?? null,
      });
      summary.usersProcessed += 1;
      log("success", `✓ Activated portal user "${email}" (${role})`);
    }
  }

  await bumpSnapshotRevision().catch(() => {});
  log("info", "> Done. Snapshot revision bumped and caches invalidated.");
  return summary;
}
