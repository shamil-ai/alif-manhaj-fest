import React, { useMemo, useState } from "react";
import { View, Text, Platform } from "react-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { batchUpsertCandidates } from "@/lib/api/adminApi";
import { Category, Team } from "@/types/database";
import { ActionButton, ChipSelect, FieldInput } from "./AdminPrimitives";

function parseDelimitedText(raw: string): string[][] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];
  const delim = lines[0].includes("\t") ? "\t" : ",";
  return lines.map((line) => {
    const cells: string[] = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delim && !inQuotes) {
        cells.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    cells.push(cur.trim());
    return cells;
  });
}

export function CandidateCsvImporter({
  festivalId,
  teams,
  categories,
  onDone,
  onError,
}: {
  festivalId: string;
  teams: Team[];
  categories: Category[];
  onDone: (msg: string) => void;
  onError: (err: string) => void;
}) {
  const queryClient = useQueryClient();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [rawText, setRawText] = useState(
    "chest_number,full_name,team,category,phone\n401,Sayyid Sahal,AL-QALAM,Junior,\n402,Ahmad Rashid,AL-BAYAN,Senior,"
  );
  const [defaultTeamId, setDefaultTeamId] = useState(teams[0]?.id ?? "");
  const [defaultCatId, setDefaultCatId] = useState(categories[0]?.id ?? "");

  // Column indices
  const [colChest, setColChest] = useState("0");
  const [colName, setColName] = useState("1");
  const [colTeam, setColTeam] = useState("2");
  const [colCategory, setColCategory] = useState("3");
  const [colPhone, setColPhone] = useState("4");

  const parsedRows = useMemo(() => parseDelimitedText(rawText), [rawText]);
  const headers = parsedRows[0] ?? [];
  const dataRows = parsedRows.slice(1);

  const teamLookup = useMemo(() => {
    const map = new Map<string, string>();
    teams.forEach((t) => {
      map.set(t.name.trim().toLowerCase(), t.id);
      map.set(t.code.trim().toLowerCase(), t.id);
    });
    return map;
  }, [teams]);

  const catLookup = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => {
      map.set(c.name.trim().toLowerCase(), c.id);
      map.set(c.code.trim().toLowerCase(), c.id);
    });
    return map;
  }, [categories]);

  const previewItems = useMemo(() => {
    const cIdx = Number(colChest);
    const nIdx = Number(colName);
    const tIdx = Number(colTeam);
    const catIdx = Number(colCategory);
    const pIdx = Number(colPhone);

    return dataRows.map((cells, idx) => {
      const chest = String(cells[cIdx] ?? "").replace(/^#/, "").trim();
      const name = String(cells[nIdx] ?? "").trim();
      const rawTeam = String(cells[tIdx] ?? "").trim().toLowerCase();
      const rawCat = String(cells[catIdx] ?? "").trim().toLowerCase();
      const phone = String(cells[pIdx] ?? "").trim() || null;

      const resolvedTeamId =
        (rawTeam && teamLookup.get(rawTeam)) || defaultTeamId || teams[0]?.id || "";
      const resolvedCatId =
        (rawCat && catLookup.get(rawCat)) || defaultCatId || categories[0]?.id || "";

      const valid = Boolean(chest && name && resolvedTeamId && resolvedCatId);
      return {
        rowNum: idx + 2,
        chest_number: chest,
        full_name: name,
        team_id: resolvedTeamId,
        category_id: resolvedCatId,
        phone,
        valid,
      };
    });
  }, [
    dataRows,
    colChest,
    colName,
    colTeam,
    colCategory,
    colPhone,
    teamLookup,
    catLookup,
    defaultTeamId,
    defaultCatId,
    teams,
    categories,
  ]);

  const importMut = useMutation({
    mutationFn: () => {
      const validRows = previewItems.filter((r) => r.valid);
      if (validRows.length === 0) {
        throw new Error("No valid rows found to import.");
      }
      return batchUpsertCandidates(festivalId, validRows);
    },
    onSuccess: (inserted) => {
      queryClient.invalidateQueries({ queryKey: ["admin-candidates"] });
      queryClient.invalidateQueries({ queryKey: ["public-candidates"] });
      queryClient.invalidateQueries({ queryKey: ["public-participants"] });
      onDone(`Imported / updated ${inserted.length} candidate(s) successfully.`);
    },
    onError: (e: Error) => onError(e.message),
  });

  const handleFileUpload = (file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setRawText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  return (
    <View className="rounded-2xl border border-[#0038FF]/20 bg-[#F8FAFC] p-4 gap-4">
      <View className="flex-row flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-2.5">
        <Text className="text-xs font-extrabold uppercase tracking-wider text-[#0038FF]">
          Bulk CSV / Excel Importer — Step {step} of 3
        </Text>
        <View className="flex-row gap-1.5">
          {([1, 2, 3] as const).map((s) => (
            <ActionButton
              key={s}
              small
              variant={step === s ? "secondary" : "outline"}
              label={`Step ${s}`}
              onPress={() => setStep(s)}
            />
          ))}
        </View>
      </View>

      {step === 1 && (
        <View className="gap-3">
          {Platform.OS === "web" && (
            <View className="rounded-xl border border-dashed border-[#00A878]/35 bg-white p-3">
              <Text className="text-xs font-bold text-[#334155] mb-1.5">
                Upload .CSV / .TSV file (or paste rows copied directly from Excel below):
              </Text>
              <input
                type="file"
                accept=".csv,.tsv,.txt"
                onChange={(e) => handleFileUpload(e.target.files?.[0] ?? null)}
              />
            </View>
          )}
          <View className="flex-row flex-wrap gap-3">
            {teams.length > 0 && (
              <ChipSelect
                label="Default Team (Fallback)"
                value={defaultTeamId || teams[0].id}
                onChange={setDefaultTeamId}
                options={teams.map((t) => ({ value: t.id, label: t.name }))}
              />
            )}
            {categories.length > 0 && (
              <ChipSelect
                label="Default Category (Fallback)"
                value={defaultCatId || categories[0].id}
                onChange={setDefaultCatId}
                options={categories.map((c) => ({ value: c.id, label: c.name }))}
              />
            )}
          </View>
          <FieldInput
            label="CSV / TSV Data"
            value={rawText}
            onChangeText={setRawText}
            multiline
          />
          <View className="self-start">
            <ActionButton
              variant="secondary"
              label="Next: Map Columns →"
              onPress={() => setStep(2)}
            />
          </View>
        </View>
      )}

      {step === 2 && (
        <View className="gap-3">
          <Text className="text-xs text-[#475569]">
            Detected headers: {headers.map((h, i) => `[${i}] ${h}`).join("  •  ")}
          </Text>
          <View className="flex-row flex-wrap gap-3">
            <FieldInput label="Chest # Col Index" value={colChest} onChangeText={setColChest} keyboardType="numeric" />
            <FieldInput label="Full Name Col Index" value={colName} onChangeText={setColName} keyboardType="numeric" />
            <FieldInput label="Team Col Index" value={colTeam} onChangeText={setColTeam} keyboardType="numeric" />
            <FieldInput label="Category Col Index" value={colCategory} onChangeText={setColCategory} keyboardType="numeric" />
            <FieldInput label="Phone Col Index" value={colPhone} onChangeText={setColPhone} keyboardType="numeric" />
          </View>
          <View className="flex-row gap-2">
            <ActionButton variant="outline" label="← Back" onPress={() => setStep(1)} />
            <ActionButton variant="secondary" label="Next: Preview & Validate →" onPress={() => setStep(3)} />
          </View>
        </View>
      )}

      {step === 3 && (
        <View className="gap-3">
          <Text className="text-xs font-bold text-[#0F172A]">
            Valid rows ready to upsert:{" "}
            {previewItems.filter((r) => r.valid).length} / {previewItems.length}
          </Text>
          <View className="gap-1.5 max-h-56 overflow-y-auto">
            {previewItems.slice(0, 25).map((r) => (
              <View
                key={r.rowNum}
                className={`flex-row items-center justify-between rounded-xl px-3 py-2 border ${
                  r.valid
                    ? "border-slate-200/80 bg-white"
                    : "border-[#E6007E]/30 bg-[#E6007E]/10"
                }`}
              >
                <Text className="text-xs text-[#0F172A]">
                  Row {r.rowNum}: #{r.chest_number || "?"} • {r.full_name || "Missing Name"}
                </Text>
                <Text
                  className={`text-[10px] font-extrabold ${
                    r.valid ? "text-[#00A878]" : "text-[#E6007E]"
                  }`}
                >
                  {r.valid ? "VALID" : "INVALID"}
                </Text>
              </View>
            ))}
          </View>
          <View className="flex-row gap-2">
            <ActionButton variant="outline" label="← Back" onPress={() => setStep(2)} />
            <ActionButton
              label={`Batch Upsert (${previewItems.filter((r) => r.valid).length})`}
              onPress={() => importMut.mutate()}
              loading={importMut.isPending}
            />
          </View>
        </View>
      )}
    </View>
  );
}
