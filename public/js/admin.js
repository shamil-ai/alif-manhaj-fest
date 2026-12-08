/**
 * ============================================================================
 * ALIF 2K26 — Unified Festival Admin ERP (Pure ES6)
 * ============================================================================
 */

(function () {
  "use strict";

  const esc = () => AlifAPI.escapeHtml;

  const state = {
    profile: null,
    fullAdmin: false,
    festivalId: AlifAPI.DEFAULT_FESTIVAL_ID,
    festival: null,
    tenant: null,
    tab: "overview",
    categories: [],
    items: [],
    teams: [],
    stages: [],
    schedules: [],
    candidates: [],
    entries: [],
    judges: [],
    tokens: [],
    assignments: [],
    results: [],
    resultEntries: [],
    graceMarks: [],
    gallery: [],
    notifications: [],
    profiles: [],
    tlAssignments: [],
    rules: [],
    criteria: [],
    events: [],
    leaderboard: [],
  };

  const TABS = [
    { id: "overview", label: "Overview" },
    { id: "festival", label: "Festival & Branding", adminOnly: true },
    { id: "programs", label: "Programs & Rules", adminOnly: true },
    { id: "teams", label: "Teams", adminOnly: true },
    { id: "schedules", label: "Schedules & Stage Ops" },
    { id: "candidates", label: "Candidates & Chest Cards" },
    { id: "judges", label: "Judges & Tokens", adminOnly: true },
    { id: "results", label: "Results & Grace", adminOnly: true },
    { id: "media", label: "Gallery & Users", adminOnly: true },
    { id: "reports", label: "Reports & Printouts", adminOnly: true },
    { id: "terminal", label: ">_ JSON Terminal", adminOnly: true },
  ];

  function notify(msg, isErr = false) {
    const el = document.getElementById("admin-feedback");
    if (el) {
      el.textContent = msg;
      el.className = `feedback-banner print-hidden ${isErr ? "is-error" : "is-success"}`;
    }
    AlifLayout.showToast(msg, isErr ? "error" : "success");
  }

  async function refreshCoreData() {
    const [
      festivals,
      tenant,
      categories,
      items,
      teams,
      stages,
      schedules,
      candidates,
      judges,
      tokens,
      assignments,
      results,
      resultEntries,
      graceMarks,
      gallery,
      notifications,
      profiles,
      tlAssignments,
      rules,
      criteria,
      events,
      leaderboard,
    ] = await Promise.all([
      AlifAPI.adminApi.getAdminFestivals().catch(() => []),
      AlifAPI.getTenant().catch(() => null),
      AlifAPI.getCategories().catch(() => []),
      AlifAPI.getItems().catch(() => []),
      AlifAPI.getTeams().catch(() => []),
      AlifAPI.getStages().catch(() => []),
      AlifAPI.adminApi.getAdminSchedules().catch(() => []),
      AlifAPI.adminApi.getAdminCandidates().catch(() => []),
      AlifAPI.adminApi.getAdminJudges().catch(() => []),
      AlifAPI.adminApi.getJudgeTokens().catch(() => []),
      AlifAPI.adminApi.getScheduleJudgeAssignments().catch(() => []),
      AlifAPI.adminApi.getAdminResults().catch(() => []),
      AlifAPI.adminApi.getAdminResultEntries().catch(() => []),
      AlifAPI.adminApi.getGraceMarks().catch(() => []),
      AlifAPI.adminApi.getAdminGallery().catch(() => []),
      AlifAPI.adminApi.getAdminNotifications().catch(() => []),
      AlifAPI.adminApi.getTenantProfiles().catch(() => []),
      AlifAPI.adminApi.getTeamLeaderAssignments().catch(() => []),
      AlifAPI.adminApi.getScoringRules().catch(() => []),
      AlifAPI.adminApi.getScoringCriteria().catch(() => []),
      AlifAPI.adminApi.getSystemEvents().catch(() => []),
      AlifAPI.getLeaderboard().catch(() => []),
    ]);

    state.festival = festivals.find((f) => f.is_active) || festivals[0] || null;
    if (state.festival?.id) state.festivalId = state.festival.id;
    state.tenant = tenant;
    state.categories = categories;
    state.items = items;
    state.teams = teams;
    state.stages = stages;
    state.schedules = schedules;
    state.candidates = candidates;
    state.judges = judges;
    state.tokens = tokens;
    state.assignments = assignments;
    state.results = results;
    state.resultEntries = resultEntries;
    state.graceMarks = graceMarks;
    state.gallery = gallery;
    state.notifications = notifications;
    state.profiles = profiles;
    state.tlAssignments = tlAssignments;
    state.rules = rules;
    state.criteria = criteria;
    state.events = events;
    state.leaderboard = leaderboard;
  }

  function renderTabs() {
    const row = document.getElementById("admin-tab-row");
    const visible = TABS.filter((t) => state.fullAdmin || !t.adminOnly);
    row.innerHTML = visible
      .map((t) => {
        const active = state.tab === t.id;
        const cls = active ? (t.id === "terminal" ? "btn-secondary" : "btn-primary") : "btn-outline";
        return `<button type="button" class="btn btn-sm ${cls}" data-tab="${t.id}">${t.label}</button>`;
      })
      .join("");
    row.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.tab = btn.getAttribute("data-tab");
        renderTabs();
        renderActiveTab();
      });
    });
  }

  // --------------------------------------------------------------------------
  // Tab Renderers
  // --------------------------------------------------------------------------
  function renderOverview(host) {
    const e = esc();
    const publishedCount = state.results.filter((r) => r.is_published).length;
    host.innerHTML = `
      <div class="grid-cards-4" style="margin-bottom:20px;">
        <div class="portal-section-card" style="margin:0;"><div style="font-size:28px;font-weight:900;color:#0038FF;">${state.items.length}</div><div style="font-size:12px;font-weight:700;color:#64748B;">Programs</div></div>
        <div class="portal-section-card" style="margin:0;"><div style="font-size:28px;font-weight:900;color:#00A878;">${state.candidates.length}</div><div style="font-size:12px;font-weight:700;color:#64748B;">Candidates</div></div>
        <div class="portal-section-card" style="margin:0;"><div style="font-size:28px;font-weight:900;color:#E6007E;">${state.schedules.length}</div><div style="font-size:12px;font-weight:700;color:#64748B;">Schedules</div></div>
        <div class="portal-section-card" style="margin:0;"><div style="font-size:28px;font-weight:900;color:#FF5500;">${publishedCount}/${state.results.length}</div><div style="font-size:12px;font-weight:700;color:#64748B;">Published Results</div></div>
      </div>

      <div class="portal-section-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <h3 style="margin:0;font-size:16px;font-weight:900;">Recent System Activity</h3>
          <button type="button" id="ov-sync-btn" class="btn btn-outline btn-sm">↻ Sync All</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;max-height:360px;overflow-y:auto;">
          ${state.events.length ? state.events.map((ev) => `
            <div style="display:flex;justify-content:space-between;padding:8px 12px;border-radius:12px;background:#F8FAFC;border:1px solid #E2E8F0;font-size:12px;">
              <strong>${e(ev.event_type)}</strong>
              <span style="color:#64748B;">${new Date(ev.created_at).toLocaleString()}</span>
            </div>`).join("") : `<div style="font-size:12px;color:#64748B;">No recent events logged.</div>`}
        </div>
      </div>`;

    document.getElementById("ov-sync-btn").addEventListener("click", async () => {
      await refreshCoreData();
      renderActiveTab();
      notify("Dashboard synced.");
    });
  }

  function renderFestival(host) {
    const e = esc();
    const f = state.festival || {};
    const mods = state.tenant?.modules_json || {};
    const modKeys = ["leaderboard", "results", "programs", "schedule", "downloads", "gallery", "candidate_search"];
    host.innerHTML = `
      <div class="grid-cards-2">
        <div class="portal-section-card">
          <h3 style="margin:0 0 14px;font-size:16px;font-weight:900;">Active Festival Details</h3>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div><label class="form-label">Festival Name</label><input id="f-name" class="form-control" value="${e(f.name || "Alif 2k26")}" /></div>
            <div><label class="form-label">Tagline</label><input id="f-tag" class="form-control" value="${e(f.tagline || "Manhaj Art Fiesta")}" /></div>
            <div class="grid-cards-2">
              <div><label class="form-label">Start ISO</label><input id="f-start" class="form-control" value="${e(f.start_at || "")}" /></div>
              <div><label class="form-label">End ISO</label><input id="f-end" class="form-control" value="${e(f.end_at || "")}" /></div>
            </div>
            <div><label class="form-label">Venue Address</label><input id="f-venue" class="form-control" value="${e(f.venue_address || "")}" /></div>
            <button type="button" id="f-save-btn" class="btn btn-primary" style="align-self:flex-start;">Save Festival Settings</button>
          </div>
        </div>

        <div class="portal-section-card">
          <h3 style="margin:0 0 14px;font-size:16px;font-weight:900;">Public Module Visibility</h3>
          <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:14px;">
            ${modKeys.map((k) => `
              <label style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:12px;background:#F8FAFC;border:1px solid #E2E8F0;">
                <span style="font-size:13px;font-weight:700;text-transform:capitalize;">${k.replace("_", " ")}</span>
                <input type="checkbox" data-mod="${k}" ${mods[k] !== false ? "checked" : ""} />
              </label>`).join("")}
          </div>
          <button type="button" id="m-save-btn" class="btn btn-secondary">Save Modules &amp; Bump Cache</button>
        </div>
      </div>`;

    document.getElementById("f-save-btn").addEventListener("click", async () => {
      if (!f.id) return notify("No active festival record found.", true);
      try {
        await AlifAPI.adminApi.updateFestival(f.id, {
          name: document.getElementById("f-name").value.trim(),
          tagline: document.getElementById("f-tag").value.trim(),
          start_at: document.getElementById("f-start").value.trim(),
          end_at: document.getElementById("f-end").value.trim(),
          venue_address: document.getElementById("f-venue").value.trim(),
        });
        await refreshCoreData();
        notify("Festival updated.");
      } catch (err) { notify(err.message, true); }
    });

    document.getElementById("m-save-btn").addEventListener("click", async () => {
      const next = { ...mods };
      host.querySelectorAll("[data-mod]").forEach((cb) => { next[cb.getAttribute("data-mod")] = cb.checked; });
      try {
        await AlifAPI.adminApi.updateTenant({ modules_json: next });
        await AlifAPI.adminApi.bumpSnapshotRevision();
        await refreshCoreData();
        notify("Public modules updated.");
      } catch (err) { notify(err.message, true); }
    });
  }

  function renderPrograms(host) {
    const e = esc();
    const catOpts = state.categories.map((c) => `<option value="${e(c.id)}">${e(c.name)}</option>`).join("");
    const itemOpts = state.items.map((i) => `<option value="${e(i.id)}">${e(i.code)} ${e(i.name)}</option>`).join("");
    const catMap = new Map(state.categories.map((c) => [c.id, c.name]));

    host.innerHTML = `
      <div class="grid-cards-2">
        <div class="portal-section-card">
          <h3 style="margin:0 0 12px;font-size:16px;font-weight:900;">Categories (${state.categories.length})</h3>
          <div style="display:grid;grid-template-columns:1fr 90px auto;gap:8px;margin-bottom:14px;">
            <input id="cat-name" class="form-control" placeholder="Category Name" />
            <input id="cat-code" class="form-control" placeholder="Code" />
            <button type="button" id="cat-add-btn" class="btn btn-primary">Add</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${state.categories.map((c) => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border-radius:12px;background:#F8FAFC;border:1px solid #E2E8F0;">
                <span style="font-size:13px;font-weight:700;">${e(c.name)} <small style="color:#64748B;">(${e(c.code)})</small></span>
                <button type="button" class="btn btn-danger btn-sm del-cat-btn" data-id="${e(c.id)}">Delete</button>
              </div>`).join("")}
          </div>
        </div>

        <div class="portal-section-card">
          <h3 style="margin:0 0 12px;font-size:16px;font-weight:900;">Add Competition Program</h3>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="grid-cards-2">
              <div><label class="form-label">Code</label><input id="it-code" class="form-control" placeholder="ST01" /></div>
              <div><label class="form-label">Category</label><select id="it-cat" class="form-control">${catOpts}</select></div>
            </div>
            <div><label class="form-label">Program Name</label><input id="it-name" class="form-control" placeholder="Arabic Elocution" /></div>
            <div><label class="form-label">Arabic Title (Optional)</label><input id="it-ar" class="form-control font-ar" placeholder="الخطابة العربية" /></div>
            <div class="grid-cards-2">
              <div><label class="form-label">Type</label><select id="it-type" class="form-control"><option value="stage">Stage</option><option value="off_stage">Off-Stage</option></select></div>
              <div><label class="form-label">Format</label><select id="it-group" class="form-control"><option value="0">Individual</option><option value="1">Group</option></select></div>
            </div>
            <button type="button" id="it-add-btn" class="btn btn-primary" style="align-self:flex-start;">Add Program</button>
          </div>
        </div>
      </div>

      <div class="portal-section-card">
        <h3 style="margin:0 0 12px;font-size:16px;font-weight:900;">All Programs (${state.items.length})</h3>
        <div class="grid-cards-3">
          ${state.items.map((it) => `
            <div style="padding:12px;border-radius:14px;border:1px solid #E2E8F0;background:#fff;display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <div>
                <div style="font-size:13px;font-weight:800;">${e(it.code)} • ${e(it.name)}</div>
                <div style="font-size:11px;color:#64748B;">${e(catMap.get(it.category_id) || "General")} • ${it.item_type} • ${it.is_group ? "Group" : "Indiv"}</div>
              </div>
              <button type="button" class="btn btn-danger btn-sm del-it-btn" data-id="${e(it.id)}">✕</button>
            </div>`).join("")}
        </div>
      </div>

      <div class="portal-section-card">
        <h3 style="margin:0 0 12px;font-size:16px;font-weight:900;">Scoring Rubric Criteria</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr 90px auto;gap:8px;margin-bottom:12px;">
          <select id="cr-item" class="form-control">${itemOpts}</select>
          <input id="cr-label" class="form-control" placeholder="Criterion (e.g. Delivery)" />
          <input id="cr-max" type="number" class="form-control" value="25" />
          <button type="button" id="cr-add-btn" class="btn btn-secondary">Add</button>
        </div>
        <div class="grid-cards-3">
          ${state.criteria.map((c) => {
            const it = state.items.find((x) => x.id === c.item_id);
            return `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border-radius:12px;background:#F8FAFC;border:1px solid #E2E8F0;">
                <span style="font-size:12px;"><strong>${e(c.label)}</strong> (${c.max_marks}) — <small>${e(it?.name || "")}</small></span>
                <button type="button" class="btn btn-danger btn-sm del-cr-btn" data-id="${e(c.id)}">✕</button>
              </div>`;
          }).join("")}
        </div>
      </div>`;

    document.getElementById("cat-add-btn").addEventListener("click", async () => {
      const name = document.getElementById("cat-name").value.trim();
      const code = document.getElementById("cat-code").value.trim().toUpperCase() || "CAT";
      if (!name) return notify("Enter category name.", true);
      try {
        await AlifAPI.adminApi.createCategory({ festival_id: state.festivalId, name, code, sort_order: state.categories.length + 1 });
        await refreshCoreData(); renderActiveTab(); notify("Category added.");
      } catch (err) { notify(err.message, true); }
    });
    host.querySelectorAll(".del-cat-btn").forEach((b) => b.addEventListener("click", async () => {
      try { await AlifAPI.adminApi.deleteCategory(b.dataset.id); await refreshCoreData(); renderActiveTab(); } catch (err) { notify(err.message, true); }
    }));

    document.getElementById("it-add-btn").addEventListener("click", async () => {
      const name = document.getElementById("it-name").value.trim();
      const code = document.getElementById("it-code").value.trim().toUpperCase();
      const category_id = document.getElementById("it-cat").value;
      if (!name || !code || !category_id) return notify("Code, category, and name required.", true);
      const is_group = document.getElementById("it-group").value === "1";
      try {
        await AlifAPI.adminApi.createItem({
          festival_id: state.festivalId,
          category_id,
          code,
          name,
          name_ar: document.getElementById("it-ar").value.trim() || null,
          item_type: document.getElementById("it-type").value,
          is_group,
          max_participants: is_group ? 7 : 1,
        });
        await refreshCoreData(); renderActiveTab(); notify("Program added.");
      } catch (err) { notify(err.message, true); }
    });
    host.querySelectorAll(".del-it-btn").forEach((b) => b.addEventListener("click", async () => {
      try { await AlifAPI.adminApi.deleteItem(b.dataset.id); await refreshCoreData(); renderActiveTab(); } catch (err) { notify(err.message, true); }
    }));

    document.getElementById("cr-add-btn").addEventListener("click", async () => {
      const item_id = document.getElementById("cr-item").value;
      const label = document.getElementById("cr-label").value.trim();
      const max_marks = Number(document.getElementById("cr-max").value || 25);
      if (!item_id || !label) return notify("Select item and enter label.", true);
      try {
        await AlifAPI.adminApi.createScoringCriterion({ item_id, label, max_marks, sort_order: state.criteria.length + 1 });
        await refreshCoreData(); renderActiveTab(); notify("Criterion added.");
      } catch (err) { notify(err.message, true); }
    });
    host.querySelectorAll(".del-cr-btn").forEach((b) => b.addEventListener("click", async () => {
      try { await AlifAPI.adminApi.deleteScoringCriterion(b.dataset.id); await refreshCoreData(); renderActiveTab(); } catch (err) { notify(err.message, true); }
    }));
  }

  function renderTeams(host) {
    const e = esc();
    const tlUsers = state.profiles.filter((p) => p.role_key === "team_leader");
    host.innerHTML = `
      <div class="grid-cards-2">
        <div class="portal-section-card">
          <h3 style="margin:0 0 12px;font-size:16px;font-weight:900;">Teams (${state.teams.length})</h3>
          <div style="display:grid;grid-template-columns:1fr 80px 60px auto;gap:8px;margin-bottom:14px;">
            <input id="tm-name" class="form-control" placeholder="Team Name" />
            <input id="tm-code" class="form-control" placeholder="CODE" />
            <input id="tm-color" type="color" class="form-control" value="#0038FF" style="padding:3px;height:40px;" />
            <button type="button" id="tm-add-btn" class="btn btn-primary">Add</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${state.teams.map((t) => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:12px;background:#F8FAFC;border-left:5px solid ${t.color_hex || "#0038FF"};">
                <span style="font-size:13.5px;font-weight:800;">${e(t.name)} <small style="color:#64748B;">(${e(t.code)})</small></span>
                <button type="button" class="btn btn-danger btn-sm del-tm-btn" data-id="${e(t.id)}">Delete</button>
              </div>`).join("")}
          </div>
        </div>

        <div class="portal-section-card">
          <h3 style="margin:0 0 12px;font-size:16px;font-weight:900;">Team Leader Assignments</h3>
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
            <select id="tla-user" class="form-control">${tlUsers.map((u) => `<option value="${e(u.id)}">${e(u.full_name)} (${e(u.email || "")})</option>`).join("") || `<option value="">No team_leader users</option>`}</select>
            <select id="tla-team" class="form-control">${state.teams.map((t) => `<option value="${e(t.id)}">${e(t.name)}</option>`).join("")}</select>
            <button type="button" id="tla-add-btn" class="btn btn-secondary" style="align-self:flex-start;">Assign Leader</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${state.tlAssignments.map((a) => {
              const u = state.profiles.find((p) => p.id === a.profile_id);
              const t = state.teams.find((x) => x.id === a.team_id);
              return `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border-radius:12px;background:#F8FAFC;border:1px solid #E2E8F0;">
                  <span style="font-size:12.5px;"><strong>${e(u?.full_name || a.profile_id)}</strong> → ${e(t?.name || a.team_id)}</span>
                  <button type="button" class="btn btn-danger btn-sm del-tla-btn" data-id="${e(a.id)}">✕</button>
                </div>`;
            }).join("")}
          </div>
        </div>
      </div>`;

    document.getElementById("tm-add-btn").addEventListener("click", async () => {
      const name = document.getElementById("tm-name").value.trim();
      const code = document.getElementById("tm-code").value.trim().toUpperCase();
      const color_hex = document.getElementById("tm-color").value;
      if (!name || !code) return notify("Team name and code required.", true);
      try {
        await AlifAPI.adminApi.createTeam({ festival_id: state.festivalId, name, code, color_hex });
        await refreshCoreData(); renderActiveTab(); notify("Team added.");
      } catch (err) { notify(err.message, true); }
    });
    host.querySelectorAll(".del-tm-btn").forEach((b) => b.addEventListener("click", async () => {
      try { await AlifAPI.adminApi.deleteTeam(b.dataset.id); await refreshCoreData(); renderActiveTab(); } catch (err) { notify(err.message, true); }
    }));

    document.getElementById("tla-add-btn").addEventListener("click", async () => {
      const profile_id = document.getElementById("tla-user").value;
      const team_id = document.getElementById("tla-team").value;
      if (!profile_id || !team_id) return notify("Select both leader and team.", true);
      try {
        await AlifAPI.adminApi.assignTeamLeader({ festival_id: state.festivalId, team_id, profile_id });
        await refreshCoreData(); renderActiveTab(); notify("Team leader assigned.");
      } catch (err) { notify(err.message, true); }
    });
    host.querySelectorAll(".del-tla-btn").forEach((b) => b.addEventListener("click", async () => {
      try { await AlifAPI.adminApi.removeTeamLeaderAssignment(b.dataset.id); await refreshCoreData(); renderActiveTab(); } catch (err) { notify(err.message, true); }
    }));
  }

  function renderSchedules(host) {
    const e = esc();
    const itemMap = new Map(state.items.map((i) => [i.id, i]));
    const stageMap = new Map(state.stages.map((s) => [s.id, s]));

    host.innerHTML = `
      <div class="grid-cards-2">
        <div class="portal-section-card">
          <h3 style="margin:0 0 12px;font-size:16px;font-weight:900;">Stages (${state.stages.length})</h3>
          <div style="display:grid;grid-template-columns:1fr 1fr auto;gap:8px;margin-bottom:12px;">
            <input id="st-name" class="form-control" placeholder="Stage Name" />
            <input id="st-loc" class="form-control" placeholder="Location" />
            <button type="button" id="st-add-btn" class="btn btn-primary">Add</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${state.stages.map((s) => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border-radius:12px;background:#F8FAFC;border:1px solid #E2E8F0;">
                <span style="font-size:13px;font-weight:700;">${e(s.name)} <small style="color:#64748B;">${e(s.location || "")}</small></span>
                <button type="button" class="btn btn-danger btn-sm del-st-btn" data-id="${e(s.id)}">✕</button>
              </div>`).join("")}
          </div>
        </div>

        <div class="portal-section-card">
          <h3 style="margin:0 0 12px;font-size:16px;font-weight:900;">Schedule New Stage Slot</h3>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="grid-cards-2">
              <div><label class="form-label">Program</label><select id="sc-item" class="form-control">${state.items.map((i) => `<option value="${e(i.id)}">${e(i.code)} ${e(i.name)}</option>`).join("")}</select></div>
              <div><label class="form-label">Stage</label><select id="sc-stage" class="form-control">${state.stages.map((s) => `<option value="${e(s.id)}">${e(s.name)}</option>`).join("")}</select></div>
            </div>
            <div class="grid-cards-3">
              <div><label class="form-label">Day Label</label><input id="sc-day" class="form-control" value="Day 1" /></div>
              <div><label class="form-label">Start Time</label><input id="sc-start" type="datetime-local" class="form-control" /></div>
              <div><label class="form-label">End Time</label><input id="sc-end" type="datetime-local" class="form-control" /></div>
            </div>
            <button type="button" id="sc-add-btn" class="btn btn-primary" style="align-self:flex-start;">Create Schedule Slot</button>
          </div>
        </div>
      </div>

      <div class="portal-section-card">
        <h3 style="margin:0 0 12px;font-size:16px;font-weight:900;">Scheduled Slots &amp; Live Stage Status (${state.schedules.length})</h3>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${state.schedules.map((sc) => {
            const it = itemMap.get(sc.item_id);
            const st = stageMap.get(sc.stage_id);
            return `
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;padding:12px;border-radius:14px;background:#fff;border:1px solid #E2E8F0;">
                <div>
                  <div style="font-size:14px;font-weight:800;">${e(it?.name || sc.item_id)}</div>
                  <div style="font-size:11.5px;color:#64748B;">${e(sc.day_label)} • ${e(st?.name || "")} • ${e(AlifAPI.formatTimeRange(sc.start_time, sc.end_time))}</div>
                </div>
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                  <select class="form-control sc-status-sel" data-id="${e(sc.id)}" style="width:auto;padding:6px 10px;font-size:12px;">
                    ${["scheduled", "live", "completed", "postponed"].map((opt) => `<option value="${opt}" ${sc.status === opt ? "selected" : ""}>${opt.toUpperCase()}</option>`).join("")}
                  </select>
                  <button type="button" class="btn btn-danger btn-sm del-sc-btn" data-id="${e(sc.id)}">Delete</button>
                </div>
              </div>`;
          }).join("")}
        </div>
      </div>`;

    document.getElementById("st-add-btn").addEventListener("click", async () => {
      const name = document.getElementById("st-name").value.trim();
      if (!name) return notify("Enter stage name.", true);
      try {
        await AlifAPI.adminApi.createStage({ festival_id: state.festivalId, name, location: document.getElementById("st-loc").value.trim() || null });
        await refreshCoreData(); renderActiveTab(); notify("Stage added.");
      } catch (err) { notify(err.message, true); }
    });
    host.querySelectorAll(".del-st-btn").forEach((b) => b.addEventListener("click", async () => {
      try { await AlifAPI.adminApi.deleteStage(b.dataset.id); await refreshCoreData(); renderActiveTab(); } catch (err) { notify(err.message, true); }
    }));

    document.getElementById("sc-add-btn").addEventListener("click", async () => {
      const item_id = document.getElementById("sc-item").value;
      const stage_id = document.getElementById("sc-stage").value;
      const day_label = document.getElementById("sc-day").value.trim() || "Day 1";
      const sVal = document.getElementById("sc-start").value;
      const eVal = document.getElementById("sc-end").value;
      if (!item_id || !stage_id || !sVal || !eVal) return notify("Fill all schedule fields.", true);
      try {
        await AlifAPI.adminApi.createSchedule({
          festival_id: state.festivalId,
          item_id,
          stage_id,
          day_label,
          start_time: new Date(sVal).toISOString(),
          end_time: new Date(eVal).toISOString(),
          status: "scheduled",
          is_locked: false,
        });
        await refreshCoreData(); renderActiveTab(); notify("Schedule slot created.");
      } catch (err) { notify(err.message, true); }
    });

    host.querySelectorAll(".sc-status-sel").forEach((sel) => sel.addEventListener("change", async () => {
      try {
        await AlifAPI.adminApi.updateSchedule(sel.dataset.id, { status: sel.value });
        notify("Schedule status updated.");
      } catch (err) { notify(err.message, true); }
    }));

    host.querySelectorAll(".del-sc-btn").forEach((b) => b.addEventListener("click", async () => {
      try { await AlifAPI.adminApi.deleteSchedule(b.dataset.id); await refreshCoreData(); renderActiveTab(); } catch (err) { notify(err.message, true); }
    }));
  }

  function renderCandidates(host) {
    const e = esc();
    const teamMap = new Map(state.teams.map((t) => [t.id, t]));
    const catMap = new Map(state.categories.map((c) => [c.id, c]));

    host.innerHTML = `
      <div class="grid-cards-2 print-hidden">
        <div class="portal-section-card">
          <h3 style="margin:0 0 12px;font-size:16px;font-weight:900;">Add Candidate</h3>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div style="display:grid;grid-template-columns:110px 1fr;gap:8px;">
              <input id="cd-chest" class="form-control" placeholder="Chest #" />
              <input id="cd-name" class="form-control" placeholder="Full Name" />
            </div>
            <div class="grid-cards-2">
              <select id="cd-team" class="form-control">${state.teams.map((t) => `<option value="${e(t.id)}">${e(t.name)}</option>`).join("")}</select>
              <select id="cd-cat" class="form-control">${state.categories.map((c) => `<option value="${e(c.id)}">${e(c.name)}</option>`).join("")}</select>
            </div>
            <button type="button" id="cd-add-btn" class="btn btn-primary" style="align-self:flex-start;">Add Candidate</button>
          </div>
        </div>

        <div class="portal-section-card">
          <h3 style="margin:0 0 12px;font-size:16px;font-weight:900;">Bulk CSV Import &amp; Blind Code Letters</h3>
          <p style="margin:0 0 8px;font-size:12px;color:#64748B;">Paste lines: <code>ChestNumber,FullName,TeamCode,CategoryCode</code></p>
          <textarea id="cd-csv" rows="3" class="form-control" placeholder="101,Muhammed Ali,TM1,SR"></textarea>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
            <button type="button" id="cd-csv-btn" class="btn btn-secondary btn-sm">Import CSV</button>
            <button type="button" id="cd-print-btn" class="btn btn-outline btn-sm">Print Chest Cards</button>
          </div>
          <div style="display:flex;gap:8px;margin-top:12px;padding-top:12px;border-top:1px solid #F1F5F9;">
            <select id="code-item-sel" class="form-control">${state.items.map((i) => `<option value="${e(i.id)}">${e(i.code)} ${e(i.name)}</option>`).join("")}</select>
            <button type="button" id="auto-code-btn" class="btn btn-orange btn-sm" style="white-space:nowrap;">Assign Code Letters</button>
          </div>
        </div>
      </div>

      <div class="portal-section-card print-hidden">
        <h3 style="margin:0 0 12px;font-size:16px;font-weight:900;">Candidates Directory (${state.candidates.length})</h3>
        <div class="grid-cards-3">
          ${state.candidates.slice(0, 120).map((c) => {
            const tm = teamMap.get(c.team_id);
            const ct = catMap.get(c.category_id);
            return `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:12px;background:#fff;border:1px solid #E2E8F0;">
                <div>
                  <div style="font-size:13px;font-weight:800;">#${e(c.chest_number)} • ${e(c.full_name)}</div>
                  <div style="font-size:11px;color:#64748B;">${e(tm?.name || "")} • ${e(ct?.name || "")}</div>
                </div>
                <button type="button" class="btn btn-danger btn-sm del-cd-btn" data-id="${e(c.id)}">✕</button>
              </div>`;
          }).join("")}
        </div>
      </div>

      <div id="print-chest-cards" class="hidden print-only">
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;">
          ${state.candidates.map((c) => {
            const tm = teamMap.get(c.team_id);
            const ct = catMap.get(c.category_id);
            return `
              <div class="print-surface break-inside-avoid" style="padding:14px;border-radius:10px;border:1px solid #000;">
                <div style="font-size:10px;font-weight:800;text-transform:uppercase;">ALIF 2K26 • MANHAJ ART FIESTA</div>
                <div style="font-size:24px;font-weight:900;margin:4px 0;">#${e(c.chest_number)}</div>
                <div style="font-size:14px;font-weight:800;">${e(c.full_name)}</div>
                <div style="font-size:11px;">${e(tm?.name || "")} • ${e(ct?.name || "")}</div>
              </div>`;
          }).join("")}
        </div>
      </div>`;

    document.getElementById("cd-add-btn").addEventListener("click", async () => {
      const chest_number = document.getElementById("cd-chest").value.trim();
      const full_name = document.getElementById("cd-name").value.trim();
      if (!chest_number || !full_name) return notify("Chest # and name required.", true);
      try {
        await AlifAPI.adminApi.createCandidate({
          festival_id: state.festivalId,
          team_id: document.getElementById("cd-team").value,
          category_id: document.getElementById("cd-cat").value,
          chest_number,
          full_name,
          is_terminated: false,
        });
        await refreshCoreData(); renderActiveTab(); notify("Candidate added.");
      } catch (err) { notify(err.message, true); }
    });

    document.getElementById("cd-csv-btn").addEventListener("click", async () => {
      const lines = document.getElementById("cd-csv").value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const tByCode = new Map(state.teams.map((t) => [t.code.toLowerCase(), t.id]));
      const cByCode = new Map(state.categories.map((c) => [c.code.toLowerCase(), c.id]));
      const rows = lines.map((line) => {
        const [chest, name, tCode, cCode] = line.split(",").map((x) => (x || "").trim());
        return {
          chest_number: chest,
          full_name: name,
          team_id: tByCode.get((tCode || "").toLowerCase()) || state.teams[0]?.id,
          category_id: cByCode.get((cCode || "").toLowerCase()) || state.categories[0]?.id,
        };
      }).filter((r) => r.chest_number && r.full_name);
      if (!rows.length) return notify("No valid CSV rows parsed.", true);
      try {
        await AlifAPI.adminApi.batchUpsertCandidates(state.festivalId, rows);
        await refreshCoreData(); renderActiveTab(); notify(`Imported ${rows.length} candidates.`);
      } catch (err) { notify(err.message, true); }
    });

    document.getElementById("cd-print-btn").addEventListener("click", () => {
      document.getElementById("print-chest-cards").classList.remove("hidden");
      setTimeout(() => window.print(), 150);
    });

    document.getElementById("auto-code-btn").addEventListener("click", async () => {
      const itemId = document.getElementById("code-item-sel").value;
      if (!itemId) return;
      try {
        const res = await AlifAPI.adminApi.autoAssignCodeLetters(itemId);
        notify(`Assigned random code letters to ${res.length} entries.`);
      } catch (err) { notify(err.message, true); }
    });

    host.querySelectorAll(".del-cd-btn").forEach((b) => b.addEventListener("click", async () => {
      try { await AlifAPI.adminApi.deleteCandidate(b.dataset.id); await refreshCoreData(); renderActiveTab(); } catch (err) { notify(err.message, true); }
    }));
  }

  function renderJudges(host) {
    const e = esc();
    const itemMap = new Map(state.items.map((i) => [i.id, i]));
    const judgeMap = new Map(state.judges.map((j) => [j.id, j]));

    host.innerHTML = `
      <div class="grid-cards-2">
        <div class="portal-section-card">
          <h3 style="margin:0 0 12px;font-size:16px;font-weight:900;">Judges Panel (${state.judges.length})</h3>
          <div style="display:grid;grid-template-columns:1fr 1fr auto;gap:8px;margin-bottom:12px;">
            <input id="jg-name" class="form-control" placeholder="Judge Name" />
            <input id="jg-spec" class="form-control" placeholder="Specialization" />
            <button type="button" id="jg-add-btn" class="btn btn-primary">Add</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${state.judges.map((j) => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border-radius:12px;background:#F8FAFC;border:1px solid #E2E8F0;">
                <span><strong style="font-size:13px;">${e(j.full_name)}</strong> <small style="color:#64748B;">${e(j.specialization || "")}</small></span>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="btn btn-secondary btn-sm gen-tok-btn" data-id="${e(j.id)}">+ Token</button>
                  <button type="button" class="btn btn-danger btn-sm del-jg-btn" data-id="${e(j.id)}">✕</button>
                </div>
              </div>`).join("")}
          </div>
        </div>

        <div class="portal-section-card">
          <h3 style="margin:0 0 12px;font-size:16px;font-weight:900;">Assign Judge to Schedule</h3>
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
            <select id="as-sched" class="form-control">${state.schedules.map((s) => `<option value="${e(s.id)}">${e(s.day_label)} • ${e(itemMap.get(s.item_id)?.name || s.item_id)}</option>`).join("")}</select>
            <select id="as-judge" class="form-control">${state.judges.map((j) => `<option value="${e(j.id)}">${e(j.full_name)}</option>`).join("")}</select>
            <button type="button" id="as-add-btn" class="btn btn-primary" style="align-self:flex-start;">Assign Judge</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;max-height:220px;overflow-y:auto;">
            ${state.assignments.map((a) => {
              const sc = state.schedules.find((s) => s.id === a.schedule_id);
              const it = sc ? itemMap.get(sc.item_id) : null;
              const jg = judgeMap.get(a.judge_id);
              return `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border-radius:12px;background:#F8FAFC;border:1px solid #E2E8F0;font-size:12px;">
                  <span><strong>${e(jg?.full_name || "")}</strong> → ${e(it?.name || "")} ${a.is_submitted ? "✅" : ""}</span>
                  <button type="button" class="btn btn-danger btn-sm del-as-btn" data-id="${e(a.id)}">✕</button>
                </div>`;
            }).join("")}
          </div>
        </div>
      </div>

      <div class="portal-section-card">
        <h3 style="margin:0 0 12px;font-size:16px;font-weight:900;">Active Judge Tablet Tokens (${state.tokens.length})</h3>
        <div class="grid-cards-3">
          ${state.tokens.map((tk) => {
            const jg = judgeMap.get(tk.judge_id);
            return `
              <div style="padding:12px;border-radius:14px;border:1px solid #E2E8F0;background:#fff;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <strong style="font-size:14px;color:#0038FF;">${e(tk.token_code)}</strong>
                  <span class="badge-pill" style="background:rgba(0,168,120,0.12);color:#00A878;">${e(tk.approval_status)}</span>
                </div>
                <div style="font-size:12px;color:#475569;margin:4px 0 8px;">${e(jg?.full_name || "Judge")}</div>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="btn btn-secondary btn-sm tok-st-btn" data-id="${e(tk.id)}" data-st="approved">Approve</button>
                  <button type="button" class="btn btn-danger btn-sm tok-del-btn" data-id="${e(tk.id)}">Revoke</button>
                </div>
              </div>`;
          }).join("")}
        </div>
      </div>`;

    document.getElementById("jg-add-btn").addEventListener("click", async () => {
      const full_name = document.getElementById("jg-name").value.trim();
      if (!full_name) return notify("Enter judge name.", true);
      try {
        await AlifAPI.adminApi.createJudge({ festival_id: state.festivalId, full_name, specialization: document.getElementById("jg-spec").value.trim() || null });
        await refreshCoreData(); renderActiveTab(); notify("Judge added.");
      } catch (err) { notify(err.message, true); }
    });

    host.querySelectorAll(".gen-tok-btn").forEach((b) => b.addEventListener("click", async () => {
      try {
        const tk = await AlifAPI.adminApi.createJudgeToken({ festival_id: state.festivalId, judge_id: b.dataset.id });
        await refreshCoreData(); renderActiveTab(); notify(`Token issued: ${tk.token_code}`);
      } catch (err) { notify(err.message, true); }
    }));

    host.querySelectorAll(".del-jg-btn").forEach((b) => b.addEventListener("click", async () => {
      try { await AlifAPI.adminApi.deleteJudge(b.dataset.id); await refreshCoreData(); renderActiveTab(); } catch (err) { notify(err.message, true); }
    }));

    document.getElementById("as-add-btn").addEventListener("click", async () => {
      const sid = document.getElementById("as-sched").value;
      const jid = document.getElementById("as-judge").value;
      if (!sid || !jid) return;
      try { await AlifAPI.adminApi.assignJudgeToSchedule(sid, jid); await refreshCoreData(); renderActiveTab(); notify("Judge assigned."); } catch (err) { notify(err.message, true); }
    });
    host.querySelectorAll(".del-as-btn").forEach((b) => b.addEventListener("click", async () => {
      try { await AlifAPI.adminApi.removeScheduleJudgeAssignment(b.dataset.id); await refreshCoreData(); renderActiveTab(); } catch (err) { notify(err.message, true); }
    }));
    host.querySelectorAll(".tok-st-btn").forEach((b) => b.addEventListener("click", async () => {
      try { await AlifAPI.adminApi.updateJudgeTokenStatus(b.dataset.id, b.dataset.st); await refreshCoreData(); renderActiveTab(); } catch (err) { notify(err.message, true); }
    }));
    host.querySelectorAll(".tok-del-btn").forEach((b) => b.addEventListener("click", async () => {
      try { await AlifAPI.adminApi.deleteJudgeToken(b.dataset.id); await refreshCoreData(); renderActiveTab(); } catch (err) { notify(err.message, true); }
    }));
  }

  function renderResults(host) {
    const e = esc();
    const itemMap = new Map(state.items.map((i) => [i.id, i]));
    const teamMap = new Map(state.teams.map((t) => [t.id, t]));

    host.innerHTML = `
      <div class="grid-cards-2">
        <div class="portal-section-card">
          <h3 style="margin:0 0 12px;font-size:16px;font-weight:900;">Tabulate Judge Marks</h3>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <select id="tab-sched" class="form-control">${state.schedules.map((s) => `<option value="${e(s.id)}">${e(s.day_label)} • ${e(itemMap.get(s.item_id)?.name || s.item_id)}</option>`).join("")}</select>
            <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:700;">
              <input type="checkbox" id="tab-pub-chk" /> Publish immediately to live scoreboard
            </label>
            <button type="button" id="tab-run-btn" class="btn btn-primary" style="align-self:flex-start;">Tabulate Schedule Marks</button>
          </div>
        </div>

        <div class="portal-section-card">
          <h3 style="margin:0 0 12px;font-size:16px;font-weight:900;">Grace Marks (${state.graceMarks.length})</h3>
          <div style="display:grid;grid-template-columns:1fr 90px;gap:8px;margin-bottom:8px;">
            <select id="gm-team" class="form-control">${state.teams.map((t) => `<option value="${e(t.id)}">${e(t.name)}</option>`).join("")}</select>
            <input id="gm-pts" type="number" class="form-control" placeholder="Pts" value="5" />
          </div>
          <div style="display:flex;gap:8px;margin-bottom:12px;">
            <input id="gm-reason" class="form-control" placeholder="Reason" />
            <button type="button" id="gm-add-btn" class="btn btn-secondary">Add</button>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <span style="font-size:11px;color:#64748B;">Draft grace marks apply after submitting</span>
            <button type="button" id="gm-submit-all" class="btn btn-orange btn-sm">Submit All Grace Marks</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;max-height:180px;overflow-y:auto;">
            ${state.graceMarks.map((g) => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border-radius:10px;background:#F8FAFC;font-size:12px;">
                <span><strong>${e(teamMap.get(g.team_id)?.name || "")}</strong> (+${g.points}) • ${e(g.reason)} [${e(g.status)}]</span>
                <button type="button" class="btn btn-danger btn-sm del-gm-btn" data-id="${e(g.id)}">✕</button>
              </div>`).join("")}
          </div>
        </div>
      </div>

      <div class="portal-section-card">
        <h3 style="margin:0 0 12px;font-size:16px;font-weight:900;">Results Headers (${state.results.length})</h3>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${state.results.map((r) => {
            const it = itemMap.get(r.item_id);
            const entries = state.resultEntries.filter((re) => re.result_id === r.id);
            return `
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;padding:12px;border-radius:14px;background:#fff;border:1px solid #E2E8F0;">
                <div>
                  <div style="font-size:14px;font-weight:800;">${e(it?.name || r.item_id)}</div>
                  <div style="font-size:11.5px;color:#64748B;">${entries.length} winner entries • ${r.is_published ? "LIVE PUBLISHED" : "DRAFT"}</div>
                </div>
                <div style="display:flex;gap:8px;">
                  <button type="button" class="btn btn-sm ${r.is_published ? "btn-outline" : "btn-secondary"} toggle-pub-btn" data-id="${e(r.id)}" data-pub="${r.is_published ? "0" : "1"}">${r.is_published ? "Unpublish" : "Publish Live"}</button>
                  <button type="button" class="btn btn-danger btn-sm del-res-btn" data-id="${e(r.id)}">Delete</button>
                </div>
              </div>`;
          }).join("")}
        </div>
      </div>`;

    document.getElementById("tab-run-btn").addEventListener("click", async () => {
      const sid = document.getElementById("tab-sched").value;
      const sc = state.schedules.find((s) => s.id === sid);
      const item = sc ? itemMap.get(sc.item_id) : null;
      if (!sc || !item) return notify("Select a valid schedule.", true);
      try {
        await AlifAPI.adminApi.tabulateScheduleMarksToResult({
          festival_id: state.festivalId,
          schedule_id: sc.id,
          item,
          publishImmediately: document.getElementById("tab-pub-chk").checked,
        });
        await refreshCoreData(); renderActiveTab(); notify("Marks tabulated into result.");
      } catch (err) { notify(err.message, true); }
    });

    host.querySelectorAll(".toggle-pub-btn").forEach((b) => b.addEventListener("click", async () => {
      try {
        await AlifAPI.adminApi.setResultPublished(b.dataset.id, b.dataset.pub === "1");
        await refreshCoreData(); renderActiveTab(); notify("Publish status updated.");
      } catch (err) { notify(err.message, true); }
    }));
    host.querySelectorAll(".del-res-btn").forEach((b) => b.addEventListener("click", async () => {
      try { await AlifAPI.adminApi.deleteResult(b.dataset.id); await refreshCoreData(); renderActiveTab(); } catch (err) { notify(err.message, true); }
    }));

    document.getElementById("gm-add-btn").addEventListener("click", async () => {
      const reason = document.getElementById("gm-reason").value.trim();
      const points = Number(document.getElementById("gm-pts").value || 0);
      if (!reason || !points) return notify("Reason and points required.", true);
      try {
        await AlifAPI.adminApi.createGraceMark({ festival_id: state.festivalId, team_id: document.getElementById("gm-team").value, reason, points });
        await refreshCoreData(); renderActiveTab(); notify("Grace mark draft added.");
      } catch (err) { notify(err.message, true); }
    });
    document.getElementById("gm-submit-all").addEventListener("click", async () => {
      try {
        const cnt = await AlifAPI.adminApi.submitAllGraceMarks(state.festivalId);
        await refreshCoreData(); renderActiveTab(); notify(`Submitted ${cnt} grace marks.`);
      } catch (err) { notify(err.message, true); }
    });
    host.querySelectorAll(".del-gm-btn").forEach((b) => b.addEventListener("click", async () => {
      try { await AlifAPI.adminApi.deleteGraceMark(b.dataset.id); await refreshCoreData(); renderActiveTab(); } catch (err) { notify(err.message, true); }
    }));
  }

  function renderMediaAndUsers(host) {
    const e = esc();
    const roles = ["super_admin", "festival_admin", "stage_manager", "announcer", "team_leader", "judge", "candidate"];
    host.innerHTML = `
      <div class="grid-cards-2">
        <div class="portal-section-card">
          <h3 style="margin:0 0 12px;font-size:16px;font-weight:900;">Upload Gallery / Brochure (Day Label "downloads")</h3>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <input id="gal-title" class="form-control" placeholder="Title" />
            <input id="gal-day" class="form-control" value="Day 1" placeholder="Day 1 or downloads" />
            <input id="gal-file" type="file" class="form-control" accept="image/*,.pdf" />
            <button type="button" id="gal-up-btn" class="btn btn-primary" style="align-self:flex-start;">Upload File</button>
            <div style="display:flex;gap:8px;padding-top:10px;border-top:1px solid #F1F5F9;">
              <input id="gal-ext-url" class="form-control" placeholder="Or external URL https://..." />
              <button type="button" id="gal-link-btn" class="btn btn-outline btn-sm">Add Link</button>
            </div>
          </div>
        </div>

        <div class="portal-section-card">
          <h3 style="margin:0 0 12px;font-size:16px;font-weight:900;">Publish Announcement</h3>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <input id="nt-title" class="form-control" placeholder="Announcement Title" />
            <textarea id="nt-body" rows="2" class="form-control" placeholder="Message body..."></textarea>
            <div style="display:flex;gap:8px;">
              <select id="nt-pri" class="form-control"><option value="normal">Normal</option><option value="urgent">Urgent</option></select>
              <button type="button" id="nt-add-btn" class="btn btn-pink">Publish</button>
            </div>
          </div>
          <div style="margin-top:12px;display:flex;flex-direction:column;gap:6px;max-height:150px;overflow-y:auto;">
            ${state.notifications.map((n) => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border-radius:10px;background:#F8FAFC;font-size:12px;">
                <span><strong>${e(n.title)}</strong> [${e(n.priority)}]</span>
                <button type="button" class="btn btn-danger btn-sm del-nt-btn" data-id="${e(n.id)}">✕</button>
              </div>`).join("")}
          </div>
        </div>
      </div>

      <div class="portal-section-card">
        <h3 style="margin:0 0 12px;font-size:16px;font-weight:900;">Create Portal User / Admin</h3>
        <div class="grid-cards-4" style="margin-bottom:14px;">
          <input id="usr-name" class="form-control" placeholder="Full Name" />
          <input id="usr-email" type="email" class="form-control" placeholder="Email" />
          <input id="usr-pw" type="password" class="form-control" placeholder="Password (min 6)" />
          <select id="usr-role" class="form-control">${roles.map((r) => `<option value="${r}">${r}</option>`).join("")}</select>
        </div>
        <button type="button" id="usr-add-btn" class="btn btn-secondary">Create Portal User</button>

        <h4 style="margin:20px 0 10px;font-size:14px;font-weight:800;">Existing Users (${state.profiles.length})</h4>
        <div class="grid-cards-3">
          ${state.profiles.map((p) => `
            <div style="padding:10px 12px;border-radius:12px;background:#F8FAFC;border:1px solid #E2E8F0;">
              <div style="font-size:13px;font-weight:800;">${e(p.full_name)}</div>
              <div style="font-size:11px;color:#64748B;">${e(p.email || "")} • <strong>${e(p.role_key)}</strong></div>
            </div>`).join("")}
        </div>
      </div>

      <div class="portal-section-card">
        <h3 style="margin:0 0 12px;font-size:16px;font-weight:900;">Gallery &amp; Documents (${state.gallery.length})</h3>
        <div class="grid-cards-3">
          ${state.gallery.map((g) => `
            <div style="padding:10px;border-radius:14px;border:1px solid #E2E8F0;background:#fff;display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <div style="min-width:0;">
                <div style="font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${e(g.title)}</div>
                <div style="font-size:11px;color:#64748B;">${e(g.day_label || "")} • ${g.is_public ? "Public" : "Hidden"}</div>
              </div>
              <button type="button" class="btn btn-danger btn-sm del-gal-btn" data-id="${e(g.id)}">✕</button>
            </div>`).join("")}
        </div>
      </div>`;

    document.getElementById("gal-up-btn").addEventListener("click", async () => {
      const file = document.getElementById("gal-file").files[0];
      const title = document.getElementById("gal-title").value.trim() || file?.name || "Upload";
      const day_label = document.getElementById("gal-day").value.trim() || "Day 1";
      if (!file) return notify("Choose a file first.", true);
      try {
        await AlifAPI.adminApi.uploadGalleryImage({ festival_id: state.festivalId, file, fileName: file.name, contentType: file.type, title, day_label, is_public: true });
        await refreshCoreData(); renderActiveTab(); notify("Uploaded successfully.");
      } catch (err) { notify(err.message, true); }
    });

    document.getElementById("gal-link-btn").addEventListener("click", async () => {
      const url = document.getElementById("gal-ext-url").value.trim();
      const title = document.getElementById("gal-title").value.trim() || "Document";
      const day_label = document.getElementById("gal-day").value.trim() || "Day 1";
      if (!url) return notify("Enter URL.", true);
      try {
        await AlifAPI.adminApi.createGalleryLinkItem({ festival_id: state.festivalId, public_url: url, title, day_label, is_public: true });
        await refreshCoreData(); renderActiveTab(); notify("Link added.");
      } catch (err) { notify(err.message, true); }
    });

    host.querySelectorAll(".del-gal-btn").forEach((b) => b.addEventListener("click", async () => {
      const item = state.gallery.find((x) => x.id === b.dataset.id);
      if (!item) return;
      try { await AlifAPI.adminApi.deleteGalleryItem(item); await refreshCoreData(); renderActiveTab(); } catch (err) { notify(err.message, true); }
    }));

    document.getElementById("nt-add-btn").addEventListener("click", async () => {
      const title = document.getElementById("nt-title").value.trim();
      const body = document.getElementById("nt-body").value.trim();
      if (!title || !body) return notify("Title and message required.", true);
      try {
        await AlifAPI.adminApi.createNotification({ festival_id: state.festivalId, target_role: "all", candidate_slug: null, title, body, priority: document.getElementById("nt-pri").value });
        await refreshCoreData(); renderActiveTab(); notify("Announcement published.");
      } catch (err) { notify(err.message, true); }
    });
    host.querySelectorAll(".del-nt-btn").forEach((b) => b.addEventListener("click", async () => {
      try { await AlifAPI.adminApi.deleteNotification(b.dataset.id); await refreshCoreData(); renderActiveTab(); } catch (err) { notify(err.message, true); }
    }));

    document.getElementById("usr-add-btn").addEventListener("click", async () => {
      const full_name = document.getElementById("usr-name").value.trim();
      const email = document.getElementById("usr-email").value.trim();
      const password = document.getElementById("usr-pw").value;
      const role_key = document.getElementById("usr-role").value;
      if (!full_name || !email || password.length < 6) return notify("Name, email & password (6+ chars) required.", true);
      try {
        await AlifAPI.adminApi.adminCreatePortalUser({ email, password, full_name, role_key });
        await refreshCoreData(); renderActiveTab(); notify("Portal user created.");
      } catch (err) { notify(err.message, true); }
    });
  }

  function renderReports(host) {
    const e = esc();
    host.innerHTML = `
      <div class="portal-section-card print-hidden">
        <h3 style="margin:0 0 8px;font-size:17px;font-weight:900;">Official Reports &amp; Printouts</h3>
        <p style="margin:0 0 14px;font-size:12.5px;color:#64748B;">Print clean A4 black-on-white standings or export CSV spreadsheets.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button type="button" id="rep-print-btn" class="btn btn-primary">Print Standings Report</button>
          <button type="button" id="rep-csv-btn" class="btn btn-secondary">Export Standings CSV</button>
        </div>
      </div>

      <div class="portal-section-card print-surface">
        <h3 style="margin:0 0 12px;font-size:16px;font-weight:900;">Team Standings Summary</h3>
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="background:#F1F5F9;">
              <th style="border:1px solid #CBD5E1;padding:8px;text-align:left;">Rank</th>
              <th style="border:1px solid #CBD5E1;padding:8px;text-align:left;">Team</th>
              <th style="border:1px solid #CBD5E1;padding:8px;text-align:left;">1st / 2nd / 3rd</th>
              <th style="border:1px solid #CBD5E1;padding:8px;text-align:right;">Total Points</th>
            </tr>
          </thead>
          <tbody>
            ${state.leaderboard.map((t, i) => `
              <tr>
                <td style="border:1px solid #CBD5E1;padding:8px;font-weight:800;">#${i + 1}</td>
                <td style="border:1px solid #CBD5E1;padding:8px;font-weight:700;">${e(t.team_name)} (${e(t.team_code)})</td>
                <td style="border:1px solid #CBD5E1;padding:8px;">${t.first_count} / ${t.second_count} / ${t.third_count}</td>
                <td style="border:1px solid #CBD5E1;padding:8px;text-align:right;font-weight:900;">${t.total_points}</td>
              </tr>`).join("")}
          </tbody>
        </table>
      </div>`;

    document.getElementById("rep-print-btn").addEventListener("click", () => window.print());
    document.getElementById("rep-csv-btn").addEventListener("click", () => {
      AlifAPI.downloadCsvFile("alif-2k26-standings-report.csv", ["Rank", "Team", "Code", "1st", "2nd", "3rd", "Points"],
        state.leaderboard.map((t, i) => [i + 1, t.team_name, t.team_code, t.first_count, t.second_count, t.third_count, t.total_points]));
    });
  }

  function renderTerminal(host) {
    host.innerHTML = `
      <div class="portal-section-card">
        <h3 style="margin:0 0 8px;font-size:17px;font-weight:900;">&gt;_ JSON Batch Terminal</h3>
        <p style="margin:0 0 12px;font-size:12.5px;color:#64748B;">Inspect live festival JSON snapshot or export full state.</p>
        <div style="display:flex;gap:8px;margin-bottom:12px;">
          <button type="button" id="term-dump-btn" class="btn btn-primary btn-sm">Dump Current Snapshot JSON</button>
          <button type="button" id="term-copy-btn" class="btn btn-outline btn-sm">Copy JSON</button>
        </div>
        <textarea id="term-output" rows="16" class="form-control" style="font-family:monospace;font-size:12px;background:#0F172A;color:#E2E8F0;"></textarea>
      </div>`;

    document.getElementById("term-dump-btn").addEventListener("click", () => {
      document.getElementById("term-output").value = JSON.stringify({
        festival: state.festival,
        teams: state.teams,
        categories: state.categories,
        items: state.items,
        leaderboard: state.leaderboard,
      }, null, 2);
    });
    document.getElementById("term-copy-btn").addEventListener("click", () => {
      navigator.clipboard?.writeText(document.getElementById("term-output").value);
      notify("Copied JSON to clipboard.");
    });
  }

  function renderActiveTab() {
    const host = document.getElementById("admin-tab-content");
    if (!host) return;
    if (state.tab === "overview") return renderOverview(host);
    if (state.tab === "festival") return renderFestival(host);
    if (state.tab === "programs") return renderPrograms(host);
    if (state.tab === "teams") return renderTeams(host);
    if (state.tab === "schedules") return renderSchedules(host);
    if (state.tab === "candidates") return renderCandidates(host);
    if (state.tab === "judges") return renderJudges(host);
    if (state.tab === "results") return renderResults(host);
    if (state.tab === "media") return renderMediaAndUsers(host);
    if (state.tab === "reports") return renderReports(host);
    if (state.tab === "terminal") return renderTerminal(host);
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const redirectParam = new URLSearchParams(window.location.search).get("redirect") || "";
    const auth = await AlifAPI.getCurrentAuth();
    const roleKey = auth?.profile?.role_key || auth?.profile?.role || "";

    if (!auth.profile || !AlifAPI.isStageOpsRole(roleKey)) {
      const signInLink = document.getElementById("admin-signin-link");
      if (signInLink && /^[a-z0-9_-]+\.html$/i.test(redirectParam)) {
        signInLink.href = "login.html?redirect=" + encodeURIComponent(redirectParam);
      }
      document.getElementById("admin-auth-gate").classList.remove("hidden");
      return;
    }

    state.profile = auth.profile;
    state.fullAdmin = AlifAPI.isAdminRole(roleKey);

    if (state.fullAdmin && typeof AlifAPI.syncAdminSessionStorage === "function") {
      AlifAPI.syncAdminSessionStorage(auth.session, auth.profile);
    }

    if ((redirectParam === "editor.html" || redirectParam === "editor" || redirectParam === "/editor") && state.fullAdmin) {
      window.location.replace("/editor");
      return;
    }

    const editorBtn = document.getElementById("admin-editor-btn");
    if (editorBtn) {
      editorBtn.setAttribute("href", "/editor");
      editorBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        window.location.href = "/editor";
      });
    }

    document.getElementById("admin-user-badge").textContent = `${auth.profile.full_name} • ${roleKey.replace("_", " ")}`;
    document.getElementById("admin-tab-strip").classList.remove("hidden");
    document.getElementById("admin-workspace").classList.remove("hidden");

    document.getElementById("admin-signout-btn").addEventListener("click", async () => {
      await AlifAPI.signOut();
      window.location.replace("login.html");
    });

    await refreshCoreData();
    renderTabs();
    renderActiveTab();
  });
})();
