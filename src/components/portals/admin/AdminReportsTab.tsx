import React, { useMemo, useState } from "react";
import { View, Text, ScrollView, Pressable } from "react-native";
import { useQuery } from "@tanstack/react-query";
import {
  getAdminCandidates,
  getAdminEntries,
  getAdminResultEntries,
  getAdminResults,
  getAdminSchedules,
  getScoringCriteria,
} from "@/lib/api/adminApi";
import {
  getCategories,
  getItems,
  getLeaderboard,
  getStages,
  getTeams,
} from "@/lib/api/publicApi";
import { CandidateChestCardsPrint } from "@/components/admin/CandidateChestCardsPrint";
import {
  ActionButton,
  ChipSelect,
  SectionCard,
  downloadCsv,
  triggerWebPrint,
} from "@/components/admin/AdminPrimitives";

type ReportId =
  | "program_participants"
  | "team_items"
  | "participant_slips"
  | "team_results"
  | "master_schedule"
  | "venue_schedule"
  | "team_schedule"
  | "blank_schedule"
  | "team_attendance"
  | "chance_sheet"
  | "blind_judge_sheet"
  | "team_standings"
  | "qr_chest_cards";

const REPORT_DEFS: Array<{ id: ReportId; label: string; desc: string }> = [
  { id: "program_participants", label: "1. Program Participant List", desc: "Participants per competition item with chest # & code letter" },
  { id: "team_items", label: "2. Team Item List", desc: "Registered competition items & entry counts per team" },
  { id: "participant_slips", label: "3. Participant Slips", desc: "Individual slip per candidate listing all registered items" },
  { id: "team_results", label: "4. Team Program Results", desc: "Won positions, grades, marks & points per team" },
  { id: "master_schedule", label: "5. Master Schedule", desc: "Chronological timetable across all days & venues" },
  { id: "venue_schedule", label: "6. Venue-wise Schedule", desc: "Timetable grouped by stage/venue" },
  { id: "team_schedule", label: "7. Team-wise Schedule", desc: "Scheduled items filtered by team participation" },
  { id: "blank_schedule", label: "8. Blank Schedule", desc: "Printable empty schedule grid for stage clerks" },
  { id: "team_attendance", label: "9. Team Attendance Sheet", desc: "Team roster with signature & check-in columns" },
  { id: "chance_sheet", label: "10. Chance Sheet", desc: "Stage announcer / green-room call sheet per program" },
  { id: "blind_judge_sheet", label: "11. Blind Judge Sheet", desc: "Code letters & scoring criteria evaluation sheet (no names/teams)" },
  { id: "team_standings", label: "12. Team Standings", desc: "Championship leaderboard with medal tally & points" },
  { id: "qr_chest_cards", label: "13. QR Chest Cards (A4 4-up)", desc: "Printable candidate chest cards with QuickChart QR codes" },
];

export function AdminReportsTab() {
  const [reportId, setReportId] = useState<ReportId>("program_participants");
  const [filterItemId, setFilterItemId] = useState("all");
  const [filterTeamId, setFilterTeamId] = useState("all");
  const [filterStageId, setFilterStageId] = useState("all");

  const { data: items = [] } = useQuery({ queryKey: ["public-items"], queryFn: () => getItems() });
  const { data: categories = [] } = useQuery({ queryKey: ["public-categories"], queryFn: getCategories });
  const { data: teams = [] } = useQuery({ queryKey: ["public-teams"], queryFn: getTeams });
  const { data: stages = [] } = useQuery({ queryKey: ["public-stages"], queryFn: getStages });
  const { data: candidates = [] } = useQuery({ queryKey: ["admin-candidates"], queryFn: getAdminCandidates });
  const { data: entries = [] } = useQuery({ queryKey: ["admin-entries-all"], queryFn: () => getAdminEntries() });
  const { data: schedules = [] } = useQuery({ queryKey: ["admin-schedules"], queryFn: getAdminSchedules });
  const { data: results = [] } = useQuery({ queryKey: ["admin-results"], queryFn: getAdminResults });
  const { data: resultEntries = [] } = useQuery({ queryKey: ["admin-result-entries"], queryFn: () => getAdminResultEntries() });
  const { data: allCriteria = [] } = useQuery({ queryKey: ["admin-criteria-all"], queryFn: () => getScoringCriteria() });
  const { data: leaderboard = [] } = useQuery({ queryKey: ["public-leaderboard"], queryFn: getLeaderboard });

  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const teamMap = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const stageMap = useMemo(() => new Map(stages.map((s) => [s.id, s])), [stages]);
  const candMap = useMemo(() => new Map(candidates.map((c) => [c.id, c])), [candidates]);
  const resultMap = useMemo(() => new Map(results.map((r) => [r.id, r])), [results]);

  const activeDef = REPORT_DEFS.find((r) => r.id === reportId)!;

  const tableData = useMemo((): {
    headers: string[];
    rows: Array<Array<string | number>>;
  } => {
    switch (reportId) {
      case "program_participants": {
        const list = entries.filter((e) => filterItemId === "all" || e.item_id === filterItemId);
        return {
          headers: ["Item Code", "Program Item", "Category", "Chest #", "Participant / Group", "Team", "Code Letter", "Status"],
          rows: list.map((e) => {
            const it = itemMap.get(e.item_id);
            const c = e.candidate_id ? candMap.get(e.candidate_id) : null;
            const t = teamMap.get(e.team_id);
            return [
              it?.code ?? "—",
              it?.name ?? e.item_id,
              catMap.get(it?.category_id ?? "")?.name ?? "—",
              c?.chest_number ?? "GRP",
              c?.full_name ?? e.group_name ?? "Group Entry",
              t?.name ?? "—",
              e.code_letter ?? "—",
              e.checkin_status,
            ];
          }),
        };
      }
      case "team_items": {
        const list = entries.filter((e) => filterTeamId === "all" || e.team_id === filterTeamId);
        const grouped = new Map<string, { team: string; item: string; cat: string; type: string; count: number }>();
        list.forEach((e) => {
          const k = `${e.team_id}::${e.item_id}`;
          const it = itemMap.get(e.item_id);
          const t = teamMap.get(e.team_id);
          const cur = grouped.get(k);
          if (cur) cur.count += 1;
          else {
            grouped.set(k, {
              team: t?.name ?? "—",
              item: `${it?.code ?? ""} ${it?.name ?? e.item_id}`,
              cat: catMap.get(it?.category_id ?? "")?.name ?? "—",
              type: it?.item_type ?? "—",
              count: 1,
            });
          }
        });
        return {
          headers: ["Team", "Program Item", "Category", "Type", "Entries"],
          rows: Array.from(grouped.values()).map((g) => [g.team, g.item, g.cat, g.type, g.count]),
        };
      }
      case "participant_slips": {
        const list = candidates.filter((c) => filterTeamId === "all" || c.team_id === filterTeamId);
        return {
          headers: ["Chest #", "Candidate Name", "Team", "Category", "Registered Items"],
          rows: list.map((c) => {
            const cEntries = entries.filter((e) => e.candidate_id === c.id);
            const itemNames = cEntries
              .map((e) => itemMap.get(e.item_id)?.name ?? e.item_id)
              .join("; ");
            return [
              `#${c.chest_number}`,
              c.full_name,
              teamMap.get(c.team_id)?.name ?? "—",
              catMap.get(c.category_id)?.name ?? "—",
              itemNames || "No items registered",
            ];
          }),
        };
      }
      case "team_results": {
        const list = resultEntries.filter((re) => filterTeamId === "all" || re.team_id === filterTeamId);
        return {
          headers: ["Team", "Item", "Category", "Pos", "Winner", "Grade", "Marks", "Points", "Status"],
          rows: list.map((re) => {
            const res = resultMap.get(re.result_id);
            const it = res ? itemMap.get(res.item_id) : null;
            const c = re.candidate_id ? candMap.get(re.candidate_id) : null;
            return [
              teamMap.get(re.team_id)?.name ?? "—",
              it?.name ?? "—",
              catMap.get(it?.category_id ?? "")?.name ?? "—",
              re.position ?? "—",
              c ? `#${c.chest_number} ${c.full_name}` : "Group Entry",
              re.grade ?? "—",
              re.total_marks ?? "—",
              re.points_awarded,
              res?.is_published ? "Published" : "Draft",
            ];
          }),
        };
      }
      case "master_schedule": {
        return {
          headers: ["Day", "Start Time", "End Time", "Stage", "Program Item", "Category", "Status"],
          rows: schedules.map((sc) => {
            const it = itemMap.get(sc.item_id);
            return [
              sc.day_label,
              new Date(sc.start_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              new Date(sc.end_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              stageMap.get(sc.stage_id)?.name ?? "—",
              it?.name ?? sc.item_id,
              catMap.get(it?.category_id ?? "")?.name ?? "—",
              sc.status.toUpperCase(),
            ];
          }),
        };
      }
      case "venue_schedule": {
        const list = schedules
          .filter((sc) => filterStageId === "all" || sc.stage_id === filterStageId)
          .sort((a, b) => (stageMap.get(a.stage_id)?.name ?? "").localeCompare(stageMap.get(b.stage_id)?.name ?? ""));
        return {
          headers: ["Stage / Venue", "Day", "Time", "Program Item", "Category", "Status"],
          rows: list.map((sc) => {
            const it = itemMap.get(sc.item_id);
            return [
              stageMap.get(sc.stage_id)?.name ?? "—",
              sc.day_label,
              new Date(sc.start_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              it?.name ?? sc.item_id,
              catMap.get(it?.category_id ?? "")?.name ?? "—",
              sc.status.toUpperCase(),
            ];
          }),
        };
      }
      case "team_schedule": {
        const targetTeamId = filterTeamId === "all" ? null : filterTeamId;
        const teamItemIds = new Set(
          entries.filter((e) => !targetTeamId || e.team_id === targetTeamId).map((e) => e.item_id)
        );
        const list = schedules.filter((sc) => teamItemIds.has(sc.item_id));
        return {
          headers: ["Team", "Day", "Time", "Stage", "Program Item", "Participants"],
          rows: list.map((sc) => {
            const it = itemMap.get(sc.item_id);
            const parts = entries
              .filter((e) => e.item_id === sc.item_id && (!targetTeamId || e.team_id === targetTeamId))
              .map((e) => (e.candidate_id ? `#${candMap.get(e.candidate_id)?.chest_number ?? ""} ${candMap.get(e.candidate_id)?.full_name ?? ""}` : e.group_name || "Group"))
              .join(", ");
            return [
              targetTeamId ? teamMap.get(targetTeamId)?.name ?? "—" : "All Teams",
              sc.day_label,
              new Date(sc.start_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              stageMap.get(sc.stage_id)?.name ?? "—",
              it?.name ?? sc.item_id,
              parts,
            ];
          }),
        };
      }
      case "blank_schedule": {
        return {
          headers: ["Slot #", "Day", "Time Slot", "Stage / Venue", "Program Item (Fill In)", "Coordinator Sign"],
          rows: Array.from({ length: 12 }).map((_, i) => [
            `Slot ${i + 1}`,
            "Day ___",
            "___ : ___  to  ___ : ___",
            stages[i % Math.max(1, stages.length)]?.name ?? "Stage ___",
            "",
            "",
          ]),
        };
      }
      case "team_attendance": {
        const list = candidates.filter((c) => filterTeamId === "all" || c.team_id === filterTeamId);
        return {
          headers: ["Chest #", "Candidate Name", "Team", "Category", "Day 1", "Day 2", "Signature"],
          rows: list.map((c) => [
            `#${c.chest_number}`,
            c.full_name,
            teamMap.get(c.team_id)?.name ?? "—",
            catMap.get(c.category_id)?.name ?? "—",
            "[  ]",
            "[  ]",
            "",
          ]),
        };
      }
      case "chance_sheet": {
        const list = entries.filter((e) => filterItemId === "all" || e.item_id === filterItemId);
        return {
          headers: ["Order", "Code Letter", "Chest #", "Participant", "Team", "Program", "Check-In", "Performed"],
          rows: list.map((e, i) => {
            const c = e.candidate_id ? candMap.get(e.candidate_id) : null;
            return [
              i + 1,
              e.code_letter ?? "—",
              c?.chest_number ?? "GRP",
              c?.full_name ?? e.group_name ?? "Group Entry",
              teamMap.get(e.team_id)?.code ?? "—",
              itemMap.get(e.item_id)?.name ?? "—",
              e.checkin_status,
              "[  ]",
            ];
          }),
        };
      }
      case "blind_judge_sheet": {
        const targetItemId = filterItemId === "all" ? items[0]?.id ?? "" : filterItemId;
        const itemCriteria = allCriteria.filter((c) => c.item_id === targetItemId);
        const critHeaders =
          itemCriteria.length > 0
            ? itemCriteria.map((c) => `${c.label} (/${c.max_marks})`)
            : ["Presentation (/40)", "Content & Accuracy (/40)", "Overall Impact (/20)"];
        const list = entries
          .filter((e) => !targetItemId || e.item_id === targetItemId)
          .sort((a, b) => (a.code_letter ?? "ZZ").localeCompare(b.code_letter ?? "ZZ"));
        return {
          headers: ["Sl #", "Code Letter", "Program", ...critHeaders, "Total", "Remarks"],
          rows: list.map((e, idx) => [
            idx + 1,
            e.code_letter ?? `CODE-${idx + 1}`,
            itemMap.get(e.item_id)?.name ?? "—",
            ...critHeaders.map(() => ""),
            "",
            "",
          ]),
        };
      }
      case "team_standings": {
        return {
          headers: ["Rank", "Team Name", "Code", "1st Places", "2nd Places", "3rd Places", "Total Points"],
          rows: leaderboard.map((row, idx) => [
            `#${idx + 1}`,
            row.team_name,
            row.team_code,
            row.first_count,
            row.second_count,
            row.third_count,
            row.total_points,
          ]),
        };
      }
      case "qr_chest_cards": {
        return {
          headers: ["Chest #", "Candidate Name", "Team", "Category"],
          rows: candidates.map((c) => [
            `#${c.chest_number}`,
            c.full_name,
            teamMap.get(c.team_id)?.name ?? "—",
            catMap.get(c.category_id)?.name ?? "—",
          ]),
        };
      }
    }
  }, [
    reportId,
    filterItemId,
    filterTeamId,
    filterStageId,
    entries,
    candidates,
    schedules,
    resultEntries,
    stages,
    teams,
    items,
    allCriteria,
    leaderboard,
    itemMap,
    catMap,
    teamMap,
    stageMap,
    candMap,
    resultMap,
  ]);

  return (
    <View className="gap-5">
      <SectionCard
        hideOnPrint
        title="Reports & Printouts (13 Official Reports)"
        subtitle="Generate instant CSV downloads or clean black-on-white @media print PDF sheets"
        right={
          <View className="flex-row flex-wrap gap-2">
            <ActionButton
              small
              variant="secondary"
              label="Download CSV"
              onPress={() =>
                downloadCsv(
                  `alif-2k26-${reportId}.csv`,
                  tableData.headers,
                  tableData.rows
                )
              }
            />
            <ActionButton
              small
              variant="amber"
              label="Print / Save PDF"
              onPress={triggerWebPrint}
            />
          </View>
        }
      >
        <View className="flex-row flex-wrap gap-2 mb-4">
          {REPORT_DEFS.map((r) => {
            const active = reportId === r.id;
            return (
              <Pressable
                key={r.id}
                onPress={() => setReportId(r.id)}
                className={`rounded-full px-3.5 py-1.5 border ${
                  active
                    ? "bg-[#0038FF] border-[#0038FF]"
                    : "bg-[#F8FAFC] border-slate-200/80"
                }`}
              >
                <Text
                  className={`text-xs font-extrabold ${
                    active ? "text-white" : "text-[#334155]"
                  }`}
                >
                  {r.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View className="gap-3">
          {(reportId === "program_participants" ||
            reportId === "chance_sheet" ||
            reportId === "blind_judge_sheet") &&
            items.length > 0 && (
              <ChipSelect
                label="Filter Program Item"
                value={filterItemId}
                onChange={setFilterItemId}
                options={[
                  { value: "all", label: reportId === "blind_judge_sheet" ? `Default (${items[0]?.name ?? "First Item"})` : "All Programs" },
                  ...items.map((i) => ({ value: i.id, label: `${i.code} ${i.name}` })),
                ]}
              />
            )}
          {(reportId === "team_items" ||
            reportId === "participant_slips" ||
            reportId === "team_results" ||
            reportId === "team_schedule" ||
            reportId === "team_attendance") &&
            teams.length > 0 && (
              <ChipSelect
                label="Filter Team"
                value={filterTeamId}
                onChange={setFilterTeamId}
                options={[
                  { value: "all", label: "All Teams" },
                  ...teams.map((t) => ({ value: t.id, label: t.name })),
                ]}
              />
            )}
          {reportId === "venue_schedule" && stages.length > 0 && (
            <ChipSelect
              label="Filter Venue / Stage"
              value={filterStageId}
              onChange={setFilterStageId}
              options={[
                { value: "all", label: "All Stages" },
                ...stages.map((s) => ({ value: s.id, label: s.name })),
              ]}
            />
          )}
        </View>
      </SectionCard>

      {reportId === "qr_chest_cards" ? (
        <CandidateChestCardsPrint
          candidates={candidates}
          teams={teams}
          categories={categories}
          onClose={() => setReportId("program_participants")}
        />
      ) : (
        <View className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 gap-4 print-surface">
          <View className="border-b-2 border-black pb-3 flex-row items-center justify-between">
            <View>
              <Text className="text-[11px] font-extrabold uppercase tracking-widest text-slate-700">
                ALIF 2K26 — MANHAJ ART FIESTA • OFFICIAL REPORT
              </Text>
              <Text className="text-lg font-extrabold text-black mt-0.5">
                {activeDef.label}
              </Text>
              <Text className="text-xs text-slate-600">{activeDef.desc}</Text>
            </View>
            <Text className="text-xs font-bold text-slate-700 tabular-nums">
              Rows: {tableData.rows.length}
            </Text>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator>
            <View className="min-w-[680px] w-full border border-black">
              <View className="flex-row bg-slate-200 border-b border-black">
                {tableData.headers.map((h) => (
                  <Text
                    key={h}
                    className="flex-1 min-w-[95px] p-2 text-[11px] font-extrabold text-black border-r border-black"
                  >
                    {h}
                  </Text>
                ))}
              </View>
              {tableData.rows.length === 0 ? (
                <View className="p-4">
                  <Text className="text-xs text-slate-600">
                    No records match this report filter.
                  </Text>
                </View>
              ) : (
                tableData.rows.map((row, rIdx) => (
                  <View
                    key={rIdx}
                    className="flex-row border-b border-slate-400 break-inside-avoid"
                  >
                    {row.map((cell, cIdx) => (
                      <Text
                        key={cIdx}
                        className="flex-1 min-w-[95px] p-2 text-[11px] font-medium text-black border-r border-slate-400"
                      >
                        {String(cell ?? "")}
                      </Text>
                    ))}
                  </View>
                ))
              )}
            </View>
          </ScrollView>
        </View>
      )}
    </View>
  );
}
