import React, { useMemo, useState } from "react";
import { View, Text, Image, Platform } from "react-native";
import { Candidate, Category, Team } from "@/types/database";
import { ActionButton, ChipSelect, triggerWebPrint } from "./AdminPrimitives";

export function CandidateChestCardsPrint({
  candidates,
  teams,
  categories,
  onClose,
}: {
  candidates: Candidate[];
  teams: Team[];
  categories: Category[];
  onClose: () => void;
}) {
  const [layout, setLayout] = useState<"a4_4up" | "a3_20up">("a4_4up");
  const [teamFilter, setTeamFilter] = useState("all");
  const [catFilter, setCatFilter] = useState("all");

  const teamMap = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const catMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const filtered = useMemo(
    () =>
      candidates.filter((c) => {
        if (teamFilter !== "all" && c.team_id !== teamFilter) return false;
        if (catFilter !== "all" && c.category_id !== catFilter) return false;
        return true;
      }),
    [candidates, teamFilter, catFilter]
  );

  const perPage = layout === "a4_4up" ? 4 : 20;
  const origin =
    Platform.OS === "web" && typeof window !== "undefined"
      ? window.location.origin
      : "https://alif2k26.vercel.app";

  return (
    <View className="rounded-3xl border border-[#0038FF]/20 bg-white/95 p-5 gap-4 print-surface shadow-lg">
      <View className="flex-row flex-wrap items-center justify-between gap-3 print:hidden">
        <View>
          <Text className="text-base font-black text-[#0F172A]">
            Printable QR Chest Cards ({filtered.length})
          </Text>
          <Text className="text-xs text-[#475569]">
            Clean black-on-white A4 4-up or A3 20-up layout via @media print
          </Text>
        </View>
        <View className="flex-row gap-2">
          <ActionButton
            small
            variant="secondary"
            label="Print Chest Cards"
            onPress={triggerWebPrint}
          />
          <ActionButton small variant="outline" label="Close" onPress={onClose} />
        </View>
      </View>

      <View className="gap-3 print:hidden">
        <ChipSelect
          label="Sheet Format"
          value={layout}
          onChange={setLayout}
          options={[
            { value: "a4_4up", label: "A4 • 4-up (2×2)" },
            { value: "a3_20up", label: "A3 • 20-up (4×5)" },
          ]}
        />
        <View className="flex-row flex-wrap gap-3">
          <ChipSelect
            label="Filter Team"
            value={teamFilter}
            onChange={setTeamFilter}
            options={[
              { value: "all", label: "All Teams" },
              ...teams.map((t) => ({ value: t.id, label: t.name })),
            ]}
          />
          <ChipSelect
            label="Filter Category"
            value={catFilter}
            onChange={setCatFilter}
            options={[
              { value: "all", label: "All Categories" },
              ...categories.map((c) => ({ value: c.id, label: c.name })),
            ]}
          />
        </View>
      </View>

      {/* Print Grid */}
      <View
        className={`grid gap-3 ${
          layout === "a4_4up" ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-2 sm:grid-cols-4"
        }`}
      >
        {filtered.map((c, idx) => {
          const team = teamMap.get(c.team_id);
          const cat = catMap.get(c.category_id);
          const qrPayload = encodeURIComponent(
            `${origin}/candidate-search?chest=${c.chest_number}`
          );
          const qrUrl = `https://quickchart.io/qr?size=160&text=${qrPayload}`;
          const isPageEnd = (idx + 1) % perPage === 0 && idx + 1 < filtered.length;

          return (
            <View
              key={c.id}
              className={`rounded-2xl border-2 border-slate-700 bg-white p-4 break-inside-avoid ${
                isPageEnd ? "page-break-after" : ""
              }`}
            >
              <View className="flex-row items-center justify-between border-b border-slate-300 pb-2 mb-2.5">
                <View>
                  <Text className="text-[10px] font-extrabold uppercase tracking-widest text-slate-600">
                    ALIF 2K26 • MANHAJ ART FIESTA
                  </Text>
                  <Text className="text-xs font-extrabold text-black">
                    OFFICIAL CHEST CARD
                  </Text>
                </View>
                <View className="rounded-lg bg-[#0038FF] print:bg-black px-2.5 py-1">
                  <Text className="text-sm font-extrabold text-white tabular-nums">
                    #{c.chest_number}
                  </Text>
                </View>
              </View>

              <View className="flex-row items-center justify-between gap-3">
                <View className="flex-1">
                  <Text
                    className={`font-extrabold text-black ${
                      layout === "a4_4up" ? "text-base" : "text-xs"
                    }`}
                  >
                    {c.full_name}
                  </Text>
                  <Text className="mt-1 text-[11px] font-bold text-slate-700">
                    TEAM: {team?.name ?? "—"} ({team?.code ?? "—"})
                  </Text>
                  <Text className="text-[11px] font-semibold text-slate-600">
                    CATEGORY: {cat?.name ?? "—"}
                  </Text>
                </View>
                <Image
                  source={{ uri: qrUrl }}
                  style={{
                    width: layout === "a4_4up" ? 86 : 56,
                    height: layout === "a4_4up" ? 86 : 56,
                  }}
                  resizeMode="contain"
                />
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}
