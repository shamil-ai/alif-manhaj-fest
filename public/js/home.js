/**
 * ============================================================================
 * ALIF 2K26 — Home Page Logic (Pure ES6)
 * ============================================================================
 */

(function () {
  "use strict";

  const PODIUM_ACCENTS = ["#FFD100", "#0038FF", "#E6007E"];
  const CAT_COLORS = ["#0038FF", "#E6007E", "#00A878", "#FF5500", "#FFD100", "#0D9488"];

  const state = {
    festival: null,
    teams: [],
    leaderboard: [],
    categories: [],
    items: [],
    schedules: [],
    stages: [],
    results: [],
    gallery: [],
    notifications: [],
    participants: [],
    stats: null,
    // UI state
    scoreTab: "standings",
    progMode: "schedule",
    progQuery: "",
    progDay: "all",
    progCat: "all",
    resQuery: "",
    resCat: "all",
    findQuery: "",
  };

  function startCountdown(targetIso) {
    const cdDays = document.getElementById("cd-days");
    const cdHours = document.getElementById("cd-hours");
    const cdMins = document.getElementById("cd-mins");
    const cdSecs = document.getElementById("cd-secs");
    const container = document.getElementById("hero-countdown");
    if (!container) return;

    function tick() {
      const diff = Math.max(0, Date.parse(targetIso) - Date.now());
      if (diff <= 0) {
        container.innerHTML = `
          <div style="display:inline-flex;align-items:center;gap:10px;padding:10px 22px;border-radius:20px;background:rgba(255,255,255,0.95);border:1.5px solid rgba(0,168,120,0.35);box-shadow:0 10px 24px rgba(0,168,120,0.14);">
            <span class="live-dot"></span>
            <span style="font-size:13px;font-weight:900;text-transform:uppercase;letter-spacing:0.08em;color:#00A878;">Festival Live Now</span>
          </div>`;
        return;
      }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff / 3600000) % 24);
      const m = Math.floor((diff / 60000) % 60);
      const s = Math.floor((diff / 1000) % 60);
      if (cdDays) cdDays.textContent = String(d).padStart(2, "0");
      if (cdHours) cdHours.textContent = String(h).padStart(2, "0");
      if (cdMins) cdMins.textContent = String(m).padStart(2, "0");
      if (cdSecs) cdSecs.textContent = String(s).padStart(2, "0");
    }

    tick();
    setInterval(tick, 1000);
  }

  function renderStats() {
    const s = state.stats;
    const elP = document.getElementById("stat-programs");
    const elT = document.getElementById("stat-teams");
    const elA = document.getElementById("stat-artists");
    const elD = document.getElementById("stat-days");
    if (elP) elP.textContent = `${Math.max(state.items.length, s?.itemsCount || 0) || 70}+`;
    if (elT) elT.textContent = `${Math.max(state.teams.length, s?.teamsCount || 0) || 4}+`;
    if (elA) elA.textContent = `${Math.max(state.participants.length, s?.candidatesCount || 0) || 120}+`;
    if (elD && state.festival?.start_at && state.festival?.end_at) {
      const days = Math.max(1, Math.round((Date.parse(state.festival.end_at) - Date.parse(state.festival.start_at)) / 86400000) + 1);
      elD.textContent = String(days);
    }
  }

  function renderScoreboard() {
    const esc = AlifAPI.escapeHtml;
    const lbMap = new Map(state.leaderboard.map((l) => [l.team_id, l]));
    const activeTeams = state.teams.length
      ? state.teams
          .map((t) => {
            const l = lbMap.get(t.id);
            return {
              id: t.id,
              name: t.name,
              code: t.code,
              color: t.color_hex || "#0038FF",
              totalPoints: l ? Number(l.total_points) : 0,
              firstCount: l ? Number(l.first_count) : 0,
              secondCount: l ? Number(l.second_count) : 0,
              thirdCount: l ? Number(l.third_count) : 0,
            };
          })
          .sort((a, b) => b.totalPoints - a.totalPoints)
      : state.leaderboard.map((l) => ({
          id: l.team_id,
          name: l.team_name,
          code: l.team_code,
          color: l.color_hex || "#0038FF",
          totalPoints: Number(l.total_points || 0),
          firstCount: Number(l.first_count || 0),
          secondCount: Number(l.second_count || 0),
          thirdCount: Number(l.third_count || 0),
        }));

    const maxPoints = Math.max(1, ...activeTeams.map((t) => t.totalPoints));
    const podiumEl = document.getElementById("home-podium-grid");
    const othersEl = document.getElementById("home-other-teams");

    if (podiumEl) {
      if (!activeTeams.length) {
        podiumEl.innerHTML = `<div style="grid-column:1/-1;padding:24px;text-align:center;color:#64748B;font-size:13px;">Team standings will appear once results are published.</div>`;
      } else {
        podiumEl.innerHTML = activeTeams
          .slice(0, 3)
          .map((team, idx) => {
            const accent = PODIUM_ACCENTS[idx % PODIUM_ACCENTS.length];
            const badgeFg = idx === 0 ? "#0038FF" : "#FFFFFF";
            const pct = Math.max(8, Math.round((team.totalPoints / maxPoints) * 100));
            return `
              <a href="leaderboard.html" class="fest-squircle-card" style="padding:20px;display:block;">
                <div style="height:6px;border-radius:999px;background:${accent};margin-bottom:14px;"></div>
                <div style="display:flex;align-items:center;gap:12px;">
                  <div style="width:36px;height:36px;border-radius:12px;background:${accent};color:${badgeFg};display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:900;">#${idx + 1}</div>
                  <div style="min-width:0;flex:1;">
                    <div style="font-size:17px;font-weight:800;color:#0F172A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(team.name)}</div>
                    <div style="font-size:11px;font-weight:700;color:#64748B;">${esc(team.code)} • ${team.firstCount}G • ${team.secondCount}S • ${team.thirdCount}B</div>
                  </div>
                </div>
                <div style="margin-top:16px;display:flex;align-items:baseline;justify-content:space-between;">
                  <span class="tabular-nums" style="font-size:32px;font-weight:900;color:#0F172A;">${team.totalPoints}</span>
                  <span style="font-size:11px;font-weight:800;text-transform:uppercase;color:${idx === 0 ? "#FF5500" : accent};">Points</span>
                </div>
                <div style="margin-top:10px;height:8px;border-radius:999px;background:#F1F5F9;overflow:hidden;">
                  <div style="height:100%;width:${pct}%;border-radius:999px;background:${accent};"></div>
                </div>
              </a>`;
          })
          .join("");
      }
    }

    if (othersEl) {
      othersEl.innerHTML = activeTeams
        .slice(3)
        .map(
          (team, idx) => `
          <a href="leaderboard.html" class="fest-squircle-card" style="display:flex;align-items:center;justify-content:space-between;padding:12px 18px;border-radius:18px;">
            <div style="display:flex;align-items:center;gap:12px;min-width:0;">
              <span class="tabular-nums" style="font-size:12px;font-weight:900;color:#475569;">#${idx + 4}</span>
              <span style="width:11px;height:11px;border-radius:99px;background:${team.color};flex-shrink:0;"></span>
              <span style="font-size:14px;font-weight:800;color:#0F172A;">${esc(team.name)}</span>
            </div>
            <span class="badge-pill tabular-nums" style="background:rgba(0,56,255,0.1);color:#0038FF;">${team.totalPoints} pts</span>
          </a>`
        )
        .join("");
    }

    // Category Toppers view
    const toppersEl = document.getElementById("home-toppers-grid");
    if (toppersEl) {
      const byCat = new Map();
      state.results.forEach((r) => {
        if (!r.candidate_id) return;
        const key = r.category_id || r.category_name;
        if (!byCat.has(key)) byCat.set(key, { name: r.category_name, cands: new Map() });
        const grp = byCat.get(key);
        if (!grp.cands.has(r.candidate_id)) {
          grp.cands.set(r.candidate_id, {
            name: r.candidate_name,
            chest: r.chest_number || "—",
            team: r.team_name,
            code: r.team_code,
            pts: 0,
          });
        }
        grp.cands.get(r.candidate_id).pts += Number(r.points_awarded || 0);
      });
      const groups = Array.from(byCat.values()).map((g) => ({
        name: g.name,
        toppers: Array.from(g.cands.values()).sort((a, b) => b.pts - a.pts).slice(0, 3),
      }));

      if (!groups.length) {
        toppersEl.innerHTML = `<div style="grid-column:1/-1;padding:24px;text-align:center;color:#64748B;font-size:13px;">Category toppers will appear here as individual results are published.</div>`;
      } else {
        toppersEl.innerHTML = groups
          .map(
            (g) => `
            <div class="fest-squircle-card" style="padding:18px;">
              <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #F1F5F9;padding-bottom:8px;margin-bottom:10px;">
                <span style="font-size:13px;font-weight:900;text-transform:uppercase;color:#0038FF;">${esc(g.name)}</span>
                <span class="badge-pill" style="background:rgba(255,209,0,0.25);color:#FF5500;">Top ${g.toppers.length}</span>
              </div>
              <div style="display:flex;flex-direction:column;gap:8px;">
                ${g.toppers
                  .map(
                    (t, idx) => `
                    <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;border-radius:14px;background:#F8FAFC;border:1px solid #F1F5F9;">
                      <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                        <span style="width:28px;height:28px;border-radius:9px;background:${PODIUM_ACCENTS[idx % 3]};color:${idx === 0 ? "#0038FF" : "#fff"};display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:900;">#${idx + 1}</span>
                        <div style="min-width:0;">
                          <div style="font-size:13px;font-weight:800;color:#0F172A;">${esc(t.name)}</div>
                          <div style="font-size:11px;color:#64748B;">#${esc(t.chest)} • ${esc(t.team)} (${esc(t.code)})</div>
                        </div>
                      </div>
                      <span class="badge-pill tabular-nums" style="background:rgba(0,168,120,0.12);color:#00A878;">${t.pts} pts</span>
                    </div>`
                  )
                  .join("")}
              </div>
            </div>`
          )
          .join("");
      }
    }
  }

  function renderProgramsOrSchedule() {
    const esc = AlifAPI.escapeHtml;
    const pillsEl = document.getElementById("home-prog-pills");
    const gridEl = document.getElementById("home-prog-grid");
    if (!pillsEl || !gridEl) return;

    const q = state.progQuery.trim().toLowerCase();
    const catColorMap = new Map();
    const catNameMap = new Map();
    state.categories.forEach((c, idx) => {
      catColorMap.set(c.id, CAT_COLORS[idx % CAT_COLORS.length]);
      catNameMap.set(c.id, c.name);
    });

    if (state.progMode === "schedule") {
      const days = Array.from(new Set(state.schedules.map((s) => s.day_label).filter(Boolean)));
      pillsEl.innerHTML = [
        `<button type="button" class="filter-pill ${state.progDay === "all" ? "is-active" : ""}" data-day="all">All Days</button>`,
        ...days.map((d) => `<button type="button" class="filter-pill ${state.progDay === d ? "is-active" : ""}" data-day="${esc(d)}">${esc(d)}</button>`),
      ].join("");

      pillsEl.querySelectorAll("[data-day]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.progDay = btn.getAttribute("data-day");
          renderProgramsOrSchedule();
        });
      });

      const list = state.schedules
        .filter((s) => {
          if (state.progDay !== "all" && s.day_label !== state.progDay) return false;
          if (q && !`${s.item_name} ${s.category_name} ${s.stage_name} ${s.day_label}`.toLowerCase().includes(q)) return false;
          return true;
        })
        .slice(0, 9);

      if (!list.length) {
        gridEl.innerHTML = `<div style="grid-column:1/-1;padding:24px;text-align:center;color:#64748B;font-size:13px;">No scheduled stage slots match your current filter.</div>`;
        return;
      }

      gridEl.innerHTML = list
        .map((ev) => {
          const catCol = catColorMap.get(ev.category_id) || "#0038FF";
          const stCol = ev.status === "live" ? "#00A878" : ev.status === "completed" ? "#0038FF" : "#FF5500";
          const stLbl = ev.status === "live" ? "ONGOING" : ev.status === "completed" ? "COMPLETED" : "UPCOMING";
          return `
            <div class="fest-squircle-card" style="padding:18px;border-left:5px solid ${catCol};display:flex;flex-direction:column;gap:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <span class="badge-pill" style="background:${catCol}18;color:${catCol === "#FFD100" ? "#B45309" : catCol};">${esc(ev.category_name)}</span>
                <span class="badge-pill" style="background:${stCol}18;color:${stCol};">${stLbl}</span>
              </div>
              <div style="font-size:16.5px;font-weight:800;color:#0F172A;">${esc(ev.item_name)}</div>
              <div style="margin-top:auto;padding-top:8px;border-top:1px solid #F1F5F9;display:flex;justify-content:space-between;font-size:12px;">
                <span style="color:#475569;font-weight:600;">${esc(AlifAPI.formatTimeRange(ev.start_time, ev.end_time))}</span>
                <span style="color:#0038FF;font-weight:800;">${esc(ev.stage_name)}</span>
              </div>
            </div>`;
        })
        .join("");
    } else {
      pillsEl.innerHTML = [
        `<button type="button" class="filter-pill ${state.progCat === "all" ? "is-active-pink" : ""}" data-cat="all">All Categories</button>`,
        ...state.categories.map((c) => `<button type="button" class="filter-pill ${state.progCat === c.id ? "is-active-pink" : ""}" data-cat="${esc(c.id)}">${esc(c.name)}</button>`),
      ].join("");

      pillsEl.querySelectorAll("[data-cat]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.progCat = btn.getAttribute("data-cat");
          renderProgramsOrSchedule();
        });
      });

      const list = state.items
        .filter((it) => {
          if (state.progCat !== "all" && it.category_id !== state.progCat) return false;
          if (q && !`${it.name} ${it.name_ar || ""} ${it.code}`.toLowerCase().includes(q)) return false;
          return true;
        })
        .slice(0, 9);

      if (!list.length) {
        gridEl.innerHTML = `<div style="grid-column:1/-1;padding:24px;text-align:center;color:#64748B;font-size:13px;">No programs match your filter.</div>`;
        return;
      }

      gridEl.innerHTML = list
        .map((it) => {
          const catCol = catColorMap.get(it.category_id) || "#0038FF";
          const catName = catNameMap.get(it.category_id) || "General";
          const isStage = it.item_type === "stage";
          return `
            <div class="fest-squircle-card" style="padding:18px;border-left:5px solid ${catCol};display:flex;flex-direction:column;gap:8px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <span class="badge-pill" style="background:${catCol}18;color:${catCol === "#FFD100" ? "#B45309" : catCol};">${esc(catName)} • ${esc(it.code)}</span>
                <span class="badge-pill" style="background:${isStage ? "rgba(0,56,255,0.1)" : "rgba(0,168,120,0.12)"};color:${isStage ? "#0038FF" : "#00A878"};">${isStage ? "STAGE" : "OFF-STAGE"}</span>
              </div>
              <div style="font-size:16.5px;font-weight:800;color:#0F172A;">${esc(it.name)}</div>
              ${it.name_ar ? `<div class="font-ar" style="font-size:14px;color:#FF5500;">${esc(it.name_ar)}</div>` : ""}
              <div style="margin-top:auto;padding-top:8px;border-top:1px solid #F1F5F9;font-size:12px;color:#475569;font-weight:600;">
                ${it.is_group ? `Group Event (Max ${it.max_participants})` : "Individual Event"}
              </div>
            </div>`;
        })
        .join("");
    }
  }

  function renderResultsSection() {
    const esc = AlifAPI.escapeHtml;
    const tickerEl = document.getElementById("home-results-ticker");
    const pillsEl = document.getElementById("home-res-cat-pills");
    const gridEl = document.getElementById("home-results-grid");

    if (tickerEl) {
      const topWinners = state.results.filter((r) => r.position === 1).slice(0, 10);
      const tokens = topWinners.length
        ? topWinners.map((w) => `<span>🏆 <strong>${esc(w.item_name)}</strong>: ${esc(w.candidate_name)} (${esc(w.team_code)})</span>`)
        : [`<span>Welcome to Alif 2K26 — Live results stream automatically as they are published.</span>`];
      tickerEl.innerHTML = [...tokens, ...tokens].join("");
    }

    if (pillsEl) {
      pillsEl.innerHTML = [
        `<button type="button" class="filter-pill ${state.resCat === "all" ? "is-active" : ""}" data-rcat="all">All Categories</button>`,
        ...state.categories.map((c) => `<button type="button" class="filter-pill ${state.resCat === c.id ? "is-active" : ""}" data-rcat="${esc(c.id)}">${esc(c.name)}</button>`),
      ].join("");

      pillsEl.querySelectorAll("[data-rcat]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.resCat = btn.getAttribute("data-rcat");
          renderResultsSection();
        });
      });
    }

    if (!gridEl) return;
    const itemCodeMap = new Map(state.items.map((i) => [i.id, i.code]));
    const q = state.resQuery.trim().toLowerCase();
    const map = new Map();

    state.results.forEach((row) => {
      if (state.resCat !== "all" && row.category_id !== state.resCat) return;
      if (!map.has(row.result_id)) {
        map.set(row.result_id, {
          result_id: row.result_id,
          item_id: row.item_id,
          item_name: row.item_name,
          item_code: itemCodeMap.get(row.item_id) || "",
          category_id: row.category_id,
          category_name: row.category_name,
          winners: [],
        });
      }
      map.get(row.result_id).winners.push(row);
    });

    const cards = Array.from(map.values())
      .map((c) => ({ ...c, winners: c.winners.sort((a, b) => (a.position ?? 99) - (b.position ?? 99)) }))
      .filter((card) => {
        if (!q) return true;
        const hay = `${card.item_name} ${card.item_code} ${card.category_name} ${card.winners.map((w) => `${w.candidate_name} ${w.chest_number || ""} ${w.team_name}`).join(" ")}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 6);

    gridEl.innerHTML = "";
    if (!cards.length) {
      gridEl.innerHTML = `<div style="grid-column:1/-1;padding:24px;text-align:center;color:#64748B;font-size:13px;">No published results match your selection yet.</div>`;
      return;
    }

    cards.forEach((card) => gridEl.appendChild(AlifPosterStudio.buildResultSplitCardEl(card)));
    AlifPosterStudio.hydrateLivePosterThumbnails(gridEl);
  }

  function renderDownloadsAndGallery() {
    const esc = AlifAPI.escapeHtml;
    const dlGrid = document.getElementById("home-downloads-grid");
    const catMap = new Map(state.categories.map((c) => [c.id, c.name]));

    if (dlGrid) {
      const brochures = state.gallery.filter((g) => (g.day_label || "").trim().toLowerCase() === "downloads");
      dlGrid.innerHTML = `
        <button type="button" id="dl-programs-csv" class="fest-squircle-card" style="display:flex;align-items:center;gap:14px;padding:16px;text-align:left;cursor:pointer;">
          <div style="width:46px;height:46px;border-radius:15px;background:#0038FF;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;flex-shrink:0;">CSV</div>
          <div style="min-width:0;flex:1;">
            <div style="font-size:14.5px;font-weight:800;color:#0F172A;">Programs Directory</div>
            <div style="font-size:12px;color:#64748B;">${state.items.length} Events</div>
          </div>
          <span style="color:#0038FF;font-weight:900;">↓</span>
        </button>

        <button type="button" id="dl-schedule-csv" class="fest-squircle-card" style="display:flex;align-items:center;gap:14px;padding:16px;text-align:left;cursor:pointer;">
          <div style="width:46px;height:46px;border-radius:15px;background:#00A878;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;flex-shrink:0;">CSV</div>
          <div style="min-width:0;flex:1;">
            <div style="font-size:14.5px;font-weight:800;color:#0F172A;">Master Schedule Sheet</div>
            <div style="font-size:12px;color:#64748B;">${state.schedules.length} Stage Slots</div>
          </div>
          <span style="color:#00A878;font-weight:900;">↓</span>
        </button>

        <button type="button" id="dl-standings-csv" class="fest-squircle-card" style="display:flex;align-items:center;gap:14px;padding:16px;text-align:left;cursor:pointer;">
          <div style="width:46px;height:46px;border-radius:15px;background:#FF5500;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;flex-shrink:0;">CSV</div>
          <div style="min-width:0;flex:1;">
            <div style="font-size:14.5px;font-weight:800;color:#0F172A;">Team Standings Tally</div>
            <div style="font-size:12px;color:#64748B;">${state.leaderboard.length} Houses</div>
          </div>
          <span style="color:#FF5500;font-weight:900;">↓</span>
        </button>
        ${brochures
          .map(
            (f) => `
            <a href="${esc(f.public_url)}" target="_blank" rel="noopener" class="fest-squircle-card" style="display:flex;align-items:center;gap:14px;padding:16px;">
              <div style="width:46px;height:46px;border-radius:15px;background:#E6007E;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;flex-shrink:0;">DOC</div>
              <div style="min-width:0;flex:1;">
                <div style="font-size:14.5px;font-weight:800;color:#0F172A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(f.title)}</div>
                <div style="font-size:12px;color:#64748B;">Official Upload</div>
              </div>
              <span style="color:#E6007E;font-weight:900;">↗</span>
            </a>`
          )
          .join("")}
      `;

      document.getElementById("dl-programs-csv")?.addEventListener("click", () => {
        AlifAPI.downloadCsvFile(
          "alif-2k26-programs-list.csv",
          ["Code", "Program Name", "Category", "Type", "Format", "Max Participants"],
          state.items.map((it) => [it.code, it.name, catMap.get(it.category_id) || "General", it.item_type, it.is_group ? "Group" : "Individual", it.max_participants])
        );
      });
      document.getElementById("dl-schedule-csv")?.addEventListener("click", () => {
        AlifAPI.downloadCsvFile(
          "alif-2k26-master-schedule.csv",
          ["Day", "Start", "End", "Stage", "Program", "Category", "Status"],
          state.schedules.map((sc) => [sc.day_label, sc.start_time, sc.end_time, sc.stage_name, sc.item_name, sc.category_name, sc.status])
        );
      });
      document.getElementById("dl-standings-csv")?.addEventListener("click", () => {
        AlifAPI.downloadCsvFile(
          "alif-2k26-team-standings.csv",
          ["Rank", "Team", "Code", "1st", "2nd", "3rd", "Points"],
          state.leaderboard.map((t, i) => [i + 1, t.team_name, t.team_code, t.first_count, t.second_count, t.third_count, t.total_points])
        );
      });
    }

    // Announcements
    const annWrap = document.getElementById("home-announcements-wrap");
    const annGrid = document.getElementById("home-announcements-grid");
    if (annWrap && annGrid && state.notifications.length) {
      annWrap.classList.remove("hidden");
      annGrid.innerHTML = state.notifications
        .slice(0, 4)
        .map((n) => {
          const urgent = n.priority === "urgent";
          const link = AlifAPI.extractFirstUrl(n.body);
          return `
            <div style="border-radius:20px;padding:16px;background:#fff;border:1px solid ${urgent ? "rgba(230,0,126,0.35)" : "rgba(15,23,42,0.1)"};">
              <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;margin-bottom:6px;">
                <strong style="font-size:14px;color:#0F172A;">${esc(n.title)}</strong>
                <span class="badge-pill" style="background:${urgent ? "rgba(230,0,126,0.12)" : "rgba(0,168,120,0.12)"};color:${urgent ? "#E6007E" : "#00A878"};">${esc(n.priority)}</span>
              </div>
              <p style="margin:0;font-size:12.5px;color:#475569;">${esc(n.body)}</p>
              ${link ? `<a href="${esc(link)}" target="_blank" rel="noopener" class="btn btn-soft btn-sm" style="margin-top:8px;">Open Link ↗</a>` : ""}
            </div>`;
        })
        .join("");
    }

    // Gallery
    const galGrid = document.getElementById("home-gallery-grid");
    if (galGrid) {
      const photos = state.gallery.filter((g) => (g.day_label || "").trim().toLowerCase() !== "downloads").slice(0, 6);
      if (photos.length) {
        galGrid.innerHTML = photos
          .map(
            (p) => `
            <a href="gallery.html" class="fest-squircle-card" style="overflow:hidden;display:block;">
              <div style="aspect-ratio:16/10;background:#F1F5F9;overflow:hidden;">
                <img src="${esc(p.thumbnail_url || p.public_url)}" alt="${esc(p.title)}" loading="lazy" style="width:100%;height:100%;object-fit:cover;"/>
              </div>
              <div style="padding:14px;">
                ${p.day_label ? `<div style="font-size:10px;font-weight:800;text-transform:uppercase;color:#E6007E;">• ${esc(p.day_label)}</div>` : ""}
                <div style="font-size:14px;font-weight:800;color:#0F172A;margin-top:2px;">${esc(p.title)}</div>
              </div>
            </a>`
          )
          .join("");
      } else {
        const placeholders = [
          { title: "Main Stage Oratory & Burda", tag: "Stage Highlights", img: "assets/gallery-placeholder-1.webp" },
          { title: "Arabic Calligraphy & Literary Arts", tag: "Off-Stage Craft", img: "assets/gallery-placeholder-2.webp" },
          { title: "Grand Finale & House Championship", tag: "Campus Moments", img: "assets/brand/og-banner.png" },
        ];
        galGrid.innerHTML = placeholders
          .map(
            (c) => `
            <a href="gallery.html" class="fest-squircle-card" style="overflow:hidden;display:block;">
              <div style="aspect-ratio:16/10;background:#0F172A;overflow:hidden;position:relative;">
                <img src="${c.img}" alt="${c.title}" loading="lazy" style="width:100%;height:100%;object-fit:cover;opacity:0.92;"/>
                <span class="badge-pill" style="position:absolute;bottom:10px;left:10px;background:rgba(255,255,255,0.92);color:#0038FF;">${c.tag}</span>
              </div>
              <div style="padding:14px;font-size:14px;font-weight:800;color:#0F172A;">${c.title}</div>
            </a>`
          )
          .join("");
      }
    }
  }

  function renderMarqueeHousesAndFindMe() {
    const esc = AlifAPI.escapeHtml;
    const blueTrack = document.getElementById("marquee-blue-track");
    const yellowTrack = document.getElementById("marquee-yellow-track");
    const teamTokens = state.teams.map((t, i) => ({ label: t.name.toUpperCase(), color: t.color_hex || "#FFD100", idx: i }));

    if (blueTrack) {
      const base = [{ label: "ALIF 2K26", color: "#FFD100", idx: 0 }, { label: "MANHAJ ART FIESTA", color: "#FFFFFF", idx: 1 }, ...teamTokens];
      blueTrack.innerHTML = [...base, ...base]
        .map((t) => `<span class="marquee-token" style="color:#fff;">${esc(t.label)} ${AlifLayout.teamGeometricMarkSvg(t.idx, t.color, 15)}</span>`)
        .join("");
    }
    if (yellowTrack) {
      const base = [{ label: "ELOQUENCE & ART", color: "#0038FF", idx: 2 }, { label: "NEDIYIRUPPU CAMPUS", color: "#E6007E", idx: 3 }, ...teamTokens];
      yellowTrack.innerHTML = [...base, ...base]
        .map((t) => `<span class="marquee-token" style="color:#0F172A;">${esc(t.label)} ${AlifLayout.teamGeometricMarkSvg(t.idx, t.color, 15)}</span>`)
        .join("");
    }

    const housesGrid = document.getElementById("home-houses-grid");
    if (housesGrid) {
      housesGrid.innerHTML = state.teams
        .map(
          (t, i) => `
          <div class="fest-squircle-card" style="padding:16px;background:#F8FAFC;border-left:4px solid ${t.color_hex || "#0038FF"};">
            <div style="font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.16em;color:${t.color_hex || "#0038FF"};">${esc(t.code || `TEAM ${i + 1}`)}</div>
            <div style="font-size:14.5px;font-weight:800;color:#0F172A;margin-top:4px;text-transform:uppercase;">${esc(t.name)}</div>
          </div>`
        )
        .join("");
    }

    renderFindMeResults();
  }

  async function openCandidateModal(cand) {
    const esc = AlifAPI.escapeHtml;
    const modal = document.getElementById("cand-profile-modal");
    document.getElementById("cand-modal-meta").textContent = `CHEST #${cand.chest_number} • ${cand.category_name}`;
    document.getElementById("cand-modal-name").textContent = cand.full_name;
    document.getElementById("cand-modal-team").textContent = `${cand.team_name} (${cand.team_code})`;
    const body = document.getElementById("cand-modal-body");
    body.innerHTML = `<div style="font-size:12.5px;color:#64748B;">Loading registered events &amp; awards...</div>`;
    modal.classList.add("is-open");

    try {
      const detail = await AlifAPI.getCandidateProfile(cand.slug);
      if (!detail) {
        body.innerHTML = `<div style="font-size:12.5px;color:#64748B;">No additional details found.</div>`;
        return;
      }
      const entriesHtml = detail.entries.length
        ? detail.entries
            .map(
              (e) => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:14px;background:#F8FAFC;border:1px solid #F1F5F9;">
                <span style="font-size:12.5px;font-weight:700;color:#0F172A;">${esc(e.item_name)}</span>
                <span style="font-size:11px;font-weight:800;color:#00A878;">${e.stage_name ? esc(e.stage_name) + " • " : ""}${esc(e.checkin_status)}</span>
              </div>`
            )
            .join("")
        : `<div style="font-size:12px;color:#64748B;">No program entries registered yet.</div>`;

      const awardsHtml = detail.results.length
        ? `<div style="margin-top:8px;padding-top:10px;border-top:1px solid #F1F5F9;">
             <div style="font-size:11px;font-weight:800;text-transform:uppercase;color:#FF5500;margin-bottom:6px;">Published Awards</div>
             <div style="display:flex;flex-direction:column;gap:6px;">
               ${detail.results
                 .map(
                   (r) => `
                   <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:14px;background:rgba(0,168,120,0.08);border:1px solid rgba(0,168,120,0.25);">
                     <span style="font-size:12.5px;font-weight:700;color:#0F172A;">${esc(r.item_name)}</span>
                     <span style="font-size:12px;font-weight:800;color:#00A878;">#${r.position || "-"} • +${r.points_awarded} pts</span>
                   </div>`
                 )
                 .join("")}
             </div>
           </div>`
        : "";

      body.innerHTML = `
        <div>
          <div style="font-size:11px;font-weight:800;text-transform:uppercase;color:#0038FF;margin-bottom:6px;">Registered Events</div>
          <div style="display:flex;flex-direction:column;gap:6px;">${entriesHtml}</div>
        </div>
        ${awardsHtml}
      `;
    } catch {
      body.innerHTML = `<div style="font-size:12.5px;color:#E11D48;">Could not load candidate details.</div>`;
    }
  }

  function renderFindMeResults(matchesOverride) {
    const esc = AlifAPI.escapeHtml;
    const container = document.getElementById("home-find-results");
    if (!container) return;
    const list = (matchesOverride || state.participants).slice(0, 6);
    if (!list.length) {
      container.innerHTML = `<div style="grid-column:1/-1;font-size:12.5px;color:#64748B;">No matching candidates found.</div>`;
      return;
    }
    container.innerHTML = "";
    list.forEach((c) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "fest-squircle-card";
      btn.style.cssText = "display:flex;align-items:center;justify-content:space-between;padding:12px;text-align:left;cursor:pointer;background:#F8FAFC;";
      btn.innerHTML = `
        <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
          <span class="tabular-nums" style="width:40px;height:40px;border-radius:12px;background:${c.team_color || "#00A878"};color:#fff;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:900;flex-shrink:0;">#${esc(c.chest_number)}</span>
          <div style="min-width:0;">
            <div style="font-size:13.5px;font-weight:800;color:#0F172A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(c.full_name)}</div>
            <div style="font-size:11px;color:#64748B;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(c.team_name)} • ${esc(c.category_name)}</div>
          </div>
        </div>
        <span style="width:28px;height:28px;border-radius:99px;background:rgba(0,56,255,0.1);color:#0038FF;display:flex;align-items:center;justify-content:center;font-weight:900;">+</span>
      `;
      btn.addEventListener("click", () => openCandidateModal(c));
      container.appendChild(btn);
    });
  }

  async function loadAllHomeData() {
    try {
      const [festival, teams, leaderboard, categories, items, schedules, stages, results, gallery, notifications, participants, stats] =
        await Promise.all([
          AlifAPI.getActiveFestival().catch(() => null),
          AlifAPI.getTeams().catch(() => []),
          AlifAPI.getLeaderboard().catch(() => []),
          AlifAPI.getCategories().catch(() => []),
          AlifAPI.getItems().catch(() => []),
          AlifAPI.getSchedule().catch(() => []),
          AlifAPI.getStages().catch(() => []),
          AlifAPI.getResults().catch(() => []),
          AlifAPI.getGallery({ limit: 12 }).catch(() => []),
          AlifAPI.getPublicNotifications().catch(() => []),
          AlifAPI.getPublicParticipants().catch(() => []),
          AlifAPI.getPublicHomeStats().catch(() => null),
        ]);

      state.festival = festival;
      state.teams = teams;
      state.leaderboard = leaderboard;
      state.categories = categories;
      state.items = items;
      state.schedules = schedules;
      state.stages = stages;
      state.results = results;
      state.gallery = gallery;
      state.notifications = notifications;
      state.participants = participants;
      state.stats = stats;

      if (festival?.tagline) {
        const tagEl = document.getElementById("hero-tagline");
        if (tagEl) tagEl.textContent = festival.tagline;
      }

      renderStats();
      renderScoreboard();
      renderProgramsOrSchedule();
      renderResultsSection();
      renderDownloadsAndGallery();
      renderMarqueeHousesAndFindMe();
    } catch (err) {
      console.error("[Alif Home] Failed loading data:", err);
    }
  }

  document.addEventListener("DOMContentLoaded", async () => {
    startCountdown(AlifConfig.festival.startDateIso);

    // Tabs & Inputs
    const tabStandings = document.getElementById("tab-standings");
    const tabToppers = document.getElementById("tab-toppers");
    const viewStandings = document.getElementById("scoreboard-standings-view");
    const viewToppers = document.getElementById("scoreboard-toppers-view");

    tabStandings?.addEventListener("click", () => {
      tabStandings.classList.add("is-active");
      tabToppers.classList.remove("is-active");
      viewStandings.classList.remove("hidden");
      viewToppers.classList.add("hidden");
    });
    tabToppers?.addEventListener("click", () => {
      tabToppers.classList.add("is-active");
      tabStandings.classList.remove("is-active");
      viewToppers.classList.remove("hidden");
      viewStandings.classList.add("hidden");
    });

    const modeSched = document.getElementById("mode-schedule-btn");
    const modeProg = document.getElementById("mode-programs-btn");
    modeSched?.addEventListener("click", () => {
      state.progMode = "schedule";
      modeSched.classList.add("is-active-pink");
      modeProg.classList.remove("is-active-pink");
      renderProgramsOrSchedule();
    });
    modeProg?.addEventListener("click", () => {
      state.progMode = "programs";
      modeProg.classList.add("is-active-pink");
      modeSched.classList.remove("is-active-pink");
      renderProgramsOrSchedule();
    });

    document.getElementById("home-prog-search")?.addEventListener("input", (e) => {
      state.progQuery = e.target.value;
      renderProgramsOrSchedule();
    });

    document.getElementById("home-res-search")?.addEventListener("input", (e) => {
      state.resQuery = e.target.value;
      renderResultsSection();
    });

    let findTimer = null;
    document.getElementById("home-find-input")?.addEventListener("input", (e) => {
      const q = e.target.value.trim();
      clearTimeout(findTimer);
      if (!q) {
        renderFindMeResults();
        return;
      }
      findTimer = setTimeout(async () => {
        try {
          const matches = await AlifAPI.searchCandidates(q);
          renderFindMeResults(matches);
        } catch {
          renderFindMeResults();
        }
      }, 220);
    });

    document.getElementById("home-refresh-btn")?.addEventListener("click", async () => {
      await loadAllHomeData();
      AlifLayout.showToast("Synced latest festival data", "success");
    });

    document.getElementById("cand-modal-close")?.addEventListener("click", () => {
      document.getElementById("cand-profile-modal").classList.remove("is-open");
    });
    document.getElementById("cand-profile-modal")?.addEventListener("click", (e) => {
      if (e.target.id === "cand-profile-modal") e.target.classList.remove("is-open");
    });

    await loadAllHomeData();
    AlifLayout.renderPublishedSiteCustomizations("home");

    // Update countdown target if active festival in DB has custom start_at
    if (state.festival?.start_at) {
      startCountdown(state.festival.start_at);
    }

    // Live Supabase Realtime sync
    AlifAPI.subscribeRealtime("home-public-rt", ["results", "result_entries", "schedules", "gallery", "notifications"], () => {
      loadAllHomeData();
    });
  });
})();
